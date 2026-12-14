import { nextTick } from 'vue'
import { drainWrites, exclusive, restoreKey } from './storageCoordinator'
import { createUniqueId } from './id'
import { flushWidgetWrites } from '../composables/useWidgetStorage'
import { iconImagePrefix } from './iconImages'
import { linksStorageKey } from './linkStorage'
import { packBackupContainer, unpackBackupContainer } from './backupCrypto'
import {
  collectAppStorage,
  hasUnsavedChanges,
  isAppStorageKey,
  getSyncMetaKey,
  mirrorStoredValue,
} from './storageAdapter'
import { collectWidgetIndexedDbData, restoreWidgetIndexedDbData } from './widgetIndexedDb'

const WEBDAV_CONFIG_STORAGE_KEY = 'itab-webdav-config'

export interface ItabBackupPayload {
  version: 2
  exportedAt: string
  localStorage: Record<string, string>
  indexedDB: Record<string, unknown>
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

export function parseBackupPayload(value: unknown): ItabBackupPayload {
  if (
    !isPlainRecord(value) ||
    (value.version !== 1 && value.version !== 2) ||
    !isPlainRecord(value.localStorage)
  ) {
    throw new Error('备份数据格式不正确')
  }

  const localStorageData: Record<string, string> = {}
  Object.entries(value.localStorage).forEach(([key, storedValue]) => {
    if (!isAppStorageKey(key) || typeof storedValue !== 'string') {
      throw new Error('备份数据格式不正确')
    }
    if (key.startsWith('itab-sync-meta:') || key === WEBDAV_CONFIG_STORAGE_KEY) return
    localStorageData[key] = storedValue
  })

  const indexedDBData = value.version === 2 ? value.indexedDB : {}
  if (!isPlainRecord(indexedDBData)) {
    throw new Error('备份数据格式不正确')
  }
  if (Object.keys(indexedDBData).some((key) => !isAppStorageKey(key))) {
    throw new Error('备份数据格式不正确')
  }

  validateDesktop(localStorageData, indexedDBData)
  return {
    version: 2,
    exportedAt: typeof value.exportedAt === 'string' ? value.exportedAt : '',
    localStorage: localStorageData,
    indexedDB: indexedDBData,
  }
}

function validateDesktop(local: Record<string, string>, db: Record<string, unknown>) {
  function invalid(): never {
    throw new Error('备份数据格式不正确')
  }
  for (const [key, raw] of Object.entries(local)) {
    if (!/^itab-(notes|todo-list|cutdown-items)(?:-|$)/.test(key)) continue
    try {
      if (!Array.isArray(JSON.parse(raw))) invalid()
    } catch {
      invalid()
    }
  }
  for (const [key, value] of Object.entries(db)) {
    if (/^itab-notes(?:-|$)/.test(key) && !Array.isArray(value)) invalid()
  }
  function checkLink(link: unknown, child = false) {
    if (
      !isPlainRecord(link) ||
      typeof link.id !== 'string' ||
      typeof link.label !== 'string' ||
      typeof link.className !== 'string'
    )
      invalid()
    if (typeof link.image === 'string' && link.image.startsWith(iconImagePrefix)) {
      const image = db[link.image]
      if (typeof image !== 'string' || !image.startsWith('data:image/'))
        throw new Error('备份缺少引用的图标图片')
    }
    if (link.children !== undefined) {
      if (child || !Array.isArray(link.children)) invalid()
      for (const item of link.children) checkLink(item, true)
    }
  }
  for (const key of [
    'itab-settings',
    linksStorageKey,
    'itab-widgets-by-tab',
    'itab-layouts-by-tab',
    'itab-layouts-by-tab-responsive',
    'itab-sidebar-nav-items',
  ]) {
    const raw = local[key]
    if (raw === undefined) continue
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      invalid()
    }
    if (key === 'itab-sidebar-nav-items') {
      if (
        !Array.isArray(parsed) ||
        parsed.some(
          (item) =>
            typeof item?.id !== 'string' ||
            typeof item?.label !== 'string' ||
            typeof item?.icon !== 'string',
        )
      )
        invalid()
      continue
    }
    if (!isPlainRecord(parsed)) invalid()
    if (key === 'itab-settings') continue
    for (const list of Object.values(parsed)) {
      if (key === 'itab-layouts-by-tab-responsive') {
        if (!isPlainRecord(list) || Object.values(list).some((v) => !Array.isArray(v))) invalid()
        continue
      }
      if (!Array.isArray(list)) invalid()
      if (key === linksStorageKey) list.forEach((item) => checkLink(item))
      if (key === 'itab-widgets-by-tab' && list.some((id) => typeof id !== 'string')) invalid()
    }
  }
}

async function flushEdits() {
  await nextTick()
  await flushWidgetWrites()
  await drainWrites()
}
export async function collectBackupData(): Promise<ItabBackupPayload> {
  await flushEdits()
  return exclusive(collectSnapshot)
}
async function collectSnapshot(): Promise<ItabBackupPayload> {
  if (hasUnsavedChanges()) throw new Error('有更改尚未保存，请先重试保存再备份')
  const localStorage = collectAppStorage()
  delete localStorage[WEBDAV_CONFIG_STORAGE_KEY]
  const indexedDB = await collectWidgetIndexedDbData()
  validateDesktop(localStorage, indexedDB)
  // Replaced or deleted images must not travel with local or WebDAV backups.
  const links = localStorage[linksStorageKey] ?? ''
  for (const key of Object.keys(indexedDB)) {
    if (key.startsWith(iconImagePrefix) && !links.includes(JSON.stringify(key)))
      delete indexedDB[key]
  }
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    localStorage,
    indexedDB,
  }
}

export async function restoreBackupData(payload: unknown) {
  const safePayload = parseBackupPayload(payload)
  await flushEdits()
  await exclusive(async () => {
    if (hasUnsavedChanges()) throw new Error('有更改尚未保存，请先重试保存再恢复')
    const local = safePayload.localStorage
    const db = safePayload.indexedDB
    // Legacy local-only notes must win over existing DB rows and pagehide drafts.
    const notes = new Set(
      [...Object.keys(local), ...Object.keys(db)].filter((k) => /^itab-notes(?:-|$)/.test(k)),
    )
    for (const key of notes) {
      const flag = `itab-widget-local:${key}`
      if (local[key] !== undefined && db[key] === undefined) local[flag] = 'true'
      if (db[key] !== undefined && (local[key] === undefined || local[flag] !== 'true'))
        local[flag] = 'false'
    }
    if (local['itab-layouts-by-tab'] && !local['itab-layouts-by-tab-responsive']) {
      local['itab-layouts-by-tab-responsive'] = '{}'
    }
    const entries = Object.entries(local)
    const undo = new Map<string, string | null>()
    let current = entries[0]?.[0] ?? '备份标记'
    function write(key: string, value: string | null) {
      const previous = localStorage.getItem(key)
      if (value === previous) return
      if (value === null) localStorage.removeItem(key)
      else localStorage.setItem(key, value)
      undo.set(key, previous)
      if (localStorage.getItem(key) !== value) throw new Error('写入校验失败')
    }
    try {
      // Change the generation first so no other store observes staged data.
      write(restoreKey, createUniqueId('restore'))
      if (local[linksStorageKey] !== undefined) write('tabpure:inline-icons:v1', null)
      for (const [key, value] of entries) {
        current = key
        write(key, value)
        write(getSyncMetaKey(key), JSON.stringify({ updatedAt: Date.now() }))
      }
      for (const key of new Set([...Object.keys(db), ...notes]))
        write(`tabpure:pending:${key}`, null)
      current = ''
      // All DB puts share one transaction. No fallible local writes after commit.
      await restoreWidgetIndexedDbData(safePayload.indexedDB)
    } catch (error) {
      const failed: string[] = []
      for (const [key, value] of [...undo].reverse()) {
        try {
          if (value === null) localStorage.removeItem(key)
          else localStorage.setItem(key, value)
        } catch {
          failed.push(key)
        }
      }
      const reason = current
        ? `无法写入本地存储：${current}`
        : error instanceof Error
          ? error.message
          : String(error)
      const recovery = failed.length
        ? `回滚失败：${failed.join('、')}`
        : undo.size
          ? '已回滚本次更改。'
          : ''
      throw new Error(`备份恢复未完成。${reason}。${recovery}`)
    }
    await Promise.all(entries.map(([key]) => mirrorStoredValue(key)))
  })
}

export async function exportBackupFile(passphrase = '') {
  const payload = await collectBackupData()
  const sanitizedLocalStorage = { ...payload.localStorage }
  delete sanitizedLocalStorage[WEBDAV_CONFIG_STORAGE_KEY]
  const safePayload = {
    ...payload,
    localStorage: sanitizedLocalStorage,
  }
  const packed = await packBackupContainer(safePayload, passphrase)
  const blob = new Blob([packed as BlobPart], { type: 'application/octet-stream' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `itablink-backup-${new Date().toISOString().slice(0, 10)}.itablink`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export async function importBackupFile(file: File, passphrase = '') {
  const buffer = await file.arrayBuffer()
  const parsed = await unpackBackupContainer(buffer, passphrase)
  await restoreBackupData(parsed)
}
