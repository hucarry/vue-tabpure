import { savePoint } from './backupPoints'
import { groupOf, mergeSelection, type BackupGroup } from './backupGroups'
import { loadLayoutRecoveryPoints } from './layoutRecovery'
import { nextTick } from 'vue'
import { drainWrites, exclusive, restoreKey } from './storageCoordinator'
import { createUniqueId } from './id'
import { flushWidgetWrites } from '../composables/useWidgetStorage'
import { iconImagePrefix } from './iconImages'
import { linksStorageKey } from './linkStorage'
import { packBackupContainer, inspectContainer } from './backupCrypto'
import {
  collectAppStorage,
  hasUnsavedChanges,
  isAppStorageKey,
  getSyncMetaKey,
  schemaVersionPrefix,
  getChromeStorageLocal,
  reconcileRestoreMirror,
  restoreMirrorKey,
} from './storageAdapter'
import { collectWidgetIndexedDbData, restoreWidgetIndexedDbData } from './widgetIndexedDb'

const WEBDAV_CONFIG_STORAGE_KEY = 'itab-webdav-config'

export interface ItabBackupPayload {
  version: 2 | 3
  schemaVersion?: number
  appVersion?: string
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
    (value.version !== 1 && value.version !== 2 && value.version !== 3) ||
    (value.version === 3 && value.schemaVersion !== 3) ||
    !isPlainRecord(value.localStorage)
  ) {
    throw new Error('备份数据格式不正确')
  }

  const localStorageData: Record<string, string> = {}
  Object.entries(value.localStorage).forEach(([key, storedValue]) => {
    if (!isAppStorageKey(key) || typeof storedValue !== 'string') {
      throw new Error('备份数据格式不正确')
    }
    if (
      key.startsWith('itab-sync-meta:') ||
      key.startsWith(schemaVersionPrefix) ||
      key === WEBDAV_CONFIG_STORAGE_KEY
    )
      return
    localStorageData[key] = storedValue
  })

  const indexedDBData = value.version !== 1 ? value.indexedDB : {}
  if (!isPlainRecord(indexedDBData)) {
    throw new Error('备份数据格式不正确')
  }
  if (
    Object.keys(indexedDBData).some(
      (key) => !isAppStorageKey(key) || key === WEBDAV_CONFIG_STORAGE_KEY,
    )
  ) {
    throw new Error('备份数据格式不正确')
  }

  if (!Object.keys(localStorageData).length && !Object.keys(indexedDBData).length)
    throw new Error('备份中没有可恢复的数据')
  validateDesktop(localStorageData, indexedDBData)
  // Migrate legacy geometry and storage routing before preview and group selection.
  if (value.version !== 3) {
    if (
      localStorageData['itab-layouts-by-tab'] &&
      !localStorageData['itab-layouts-by-tab-responsive']
    )
      localStorageData['itab-layouts-by-tab-responsive'] = '{}'
    for (const key of Object.keys(localStorageData)) {
      if (/^itab-notes(?:-|$)/.test(key) && indexedDBData[key] === undefined)
        localStorageData[`itab-widget-local:${key}`] = 'true'
    }
  }
  return {
    version: value.version === 3 ? 3 : 2,
    ...(value.version === 3
      ? {
          schemaVersion: 3,
          appVersion: typeof value.appVersion === 'string' ? value.appVersion : '',
        }
      : {}),
    exportedAt: typeof value.exportedAt === 'string' ? value.exportedAt : '',
    localStorage: localStorageData,
    indexedDB: indexedDBData,
  }
}

function validateDesktop(local: Record<string, string>, db: Record<string, unknown>) {
  function invalid(): never {
    throw new Error('备份数据格式不正确')
  }
  function checkItems(key: string, value: unknown) {
    if (!Array.isArray(value)) invalid()
    for (const item of value) {
      if (!isPlainRecord(item)) invalid()
      if (key.startsWith('itab-notes')) {
        if (typeof item.title !== 'string' && typeof item.content !== 'string') invalid()
        if (item.title !== undefined && typeof item.title !== 'string') invalid()
        if (item.content !== undefined && typeof item.content !== 'string') invalid()
      } else if (key.startsWith('itab-todo-list')) {
        if (typeof item.text !== 'string' || !item.text.trim()) invalid()
        if (item.completed !== undefined && typeof item.completed !== 'boolean') invalid()
      } else {
        if (
          typeof item.id !== 'string' ||
          typeof item.title !== 'string' ||
          typeof item.targetDate !== 'string'
        )
          invalid()
        const date = new Date(`${item.targetDate}T00:00:00Z`)
        if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== item.targetDate)
          invalid()
      }
    }
  }
  const listKey = /^itab-(notes|todo-list|cutdown-items)(?:-|$)/
  for (const [key, raw] of Object.entries(local)) {
    if (!listKey.test(key)) continue
    try {
      checkItems(key, JSON.parse(raw))
    } catch {
      invalid()
    }
  }
  for (const [key, value] of Object.entries(db)) {
    if (listKey.test(key)) checkItems(key, value)
  }
  function checkLayout(list: unknown) {
    if (!Array.isArray(list)) invalid()
    for (const item of list) {
      if (!isPlainRecord(item) || typeof item.i !== 'string') invalid()
      for (const field of ['x', 'y', 'w', 'h']) {
        const v = item[field]
        if (
          typeof v !== 'number' ||
          !Number.isFinite(v) ||
          v < (field === 'x' || field === 'y' ? 0 : 1)
        )
          invalid()
      }
    }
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
    'itab-widget-preferences',
    'itab-layout-free',
    'itab-layout-locked',
    'itab-layout-recovery-points',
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
    if (key === 'itab-widget-preferences') {
      if (
        !isPlainRecord(parsed) ||
        typeof parsed.experimentalEnabled !== 'boolean' ||
        !isPlainRecord(parsed.disabled) ||
        Object.entries(parsed.disabled).some(
          ([id, value]) => !/^component:[^#\s]+(?:#[^#\s]+)?$/.test(id) || value !== true,
        )
      )
        invalid()
      continue
    }
    if (key === 'itab-layout-locked' || key === 'itab-layout-free') {
      if (typeof parsed !== 'boolean') invalid()
      continue
    }
    if (key === 'itab-layout-recovery-points') {
      if (
        !Array.isArray(parsed) ||
        parsed.length > 20 ||
        loadLayoutRecoveryPoints(parsed).length !== parsed.length
      )
        invalid()
      continue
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
        if (!isPlainRecord(list)) invalid()
        Object.values(list).forEach(checkLayout)
        continue
      }
      if (!Array.isArray(list)) invalid()
      if (key === 'itab-layouts-by-tab') checkLayout(list)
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
  return exclusive(() => collectSnapshot())
}
async function collectSnapshot(
  options: { keepUnusedImages?: boolean; rawRecovery?: boolean } = {},
): Promise<ItabBackupPayload> {
  if (hasUnsavedChanges()) throw new Error('有更改尚未保存，请先重试保存再备份')
  const localStorage = collectAppStorage(options.rawRecovery === true)
  delete localStorage[WEBDAV_CONFIG_STORAGE_KEY]
  const indexedDB = await collectWidgetIndexedDbData()
  delete indexedDB[WEBDAV_CONFIG_STORAGE_KEY]
  // Only the restore rollback point may contain damaged source data. Normal
  // exports and manual points must still pass the complete backup validation.
  if (!options.rawRecovery) validateDesktop(localStorage, indexedDB)
  // Replaced or deleted images must not travel with local or WebDAV backups.
  const links = localStorage[linksStorageKey] ?? ''
  for (const key of Object.keys(indexedDB)) {
    if (
      !options.keepUnusedImages &&
      key.startsWith(iconImagePrefix) &&
      !links.includes(JSON.stringify(key))
    )
      delete indexedDB[key]
  }
  return {
    version: 3,
    schemaVersion: 3,
    appVersion: __APP_VERSION__,
    exportedAt: new Date().toISOString(),
    localStorage,
    indexedDB,
  }
}

export async function inspectBackup(input: ArrayBuffer | Uint8Array, passphrase = '') {
  const { data, encrypted, verified } = await inspectContainer(input, passphrase)
  const payload = parseBackupPayload(data)
  if (payload.version === 3 && !verified) throw new Error('新版备份缺少完整性摘要')
  return { payload, encrypted, verified, sourceVersion: (data as { version: number }).version }
}
export async function createLocalPoint() {
  await flushEdits()
  return exclusive(async () => savePoint(await collectSnapshot(), '手动保存'))
}
export async function restoreBackupData(
  payload: unknown,
  groups?: BackupGroup[],
): Promise<boolean> {
  const incoming = parseBackupPayload(payload)
  await flushEdits()
  return exclusive(async () => {
    if (hasUnsavedChanges()) throw new Error('有更改尚未保存，请先重试保存再恢复')
    // A valid backup must be able to repair an unreadable local record. Preserve
    // its exact source (including schema sidecars) before replacing any groups.
    const before = await collectSnapshot({ keepUnusedImages: true, rawRecovery: true })
    // Incoming data was fully validated above. Untouched groups may contain the
    // damaged records being diagnosed and must remain byte-for-byte unchanged.
    const safePayload = groups ? mergeSelection(before, incoming, groups) : incoming
    if (Object.keys(before.localStorage).length || Object.keys(before.indexedDB).length) {
      await savePoint(before, '恢复前自动保存')
    }
    const included = (key: string) => !groups || groups.includes(groupOf(key))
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
    const entries = Object.entries(local).filter(([key]) => included(key))
    const undo = new Map<string, string | null>()
    let current = entries[0]?.[0] ?? '备份标记'
    function write(key: string, value: string | null) {
      const previous = localStorage.getItem(key)
      if (value === previous) return
      if (value === null) localStorage.removeItem(key)
      else localStorage.setItem(key, value)
      if (!undo.has(key)) undo.set(key, previous)
      if (localStorage.getItem(key) !== value) throw new Error('写入校验失败')
    }
    try {
      // Change the generation first so no other store observes staged data.
      const generation = createUniqueId('restore')
      write(restoreKey, generation)
      if (getChromeStorageLocal()) write(restoreMirrorKey, generation)
      if (!groups || groups.includes('desktop')) write('tabpure:inline-icons:v1', null)
      for (const key of Object.keys(localStorage)) {
        if (!included(key.replace(/^(itab-sync-meta:|tabpure:pending:)/, ''))) continue
        if (key === WEBDAV_CONFIG_STORAGE_KEY || key === getSyncMetaKey(WEBDAV_CONFIG_STORAGE_KEY))
          continue
        if (
          (isAppStorageKey(key) && !Object.prototype.hasOwnProperty.call(local, key)) ||
          key.startsWith('tabpure:pending:')
        ) {
          current = key
          write(key, null)
        }
      }
      for (const [key, value] of entries) {
        current = key
        write(key, value)
        write(getSyncMetaKey(key), JSON.stringify({ updatedAt: Date.now() }))
      }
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
    return reconcileRestoreMirror()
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
  const { payload } = await inspectBackup(buffer, passphrase)
  return restoreBackupData(payload)
}
