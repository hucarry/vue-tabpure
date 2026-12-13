import { flushWidgetWrites } from '../composables/useWidgetStorage'
import { iconImagePrefix } from './iconImages'
import { linksStorageKey } from './linkStorage'
import { packBackupContainer, unpackBackupContainer } from './backupCrypto'
import {
  collectAppStorage,
  hasUnsavedChanges,
  isAppStorageKey,
  setStorageItem,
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
    localStorageData[key] = storedValue
  })

  const indexedDBData = value.version === 2 ? value.indexedDB : {}
  if (!isPlainRecord(indexedDBData)) {
    throw new Error('备份数据格式不正确')
  }
  if (Object.keys(indexedDBData).some((key) => !isAppStorageKey(key))) {
    throw new Error('备份数据格式不正确')
  }

  return {
    version: 2,
    exportedAt: typeof value.exportedAt === 'string' ? value.exportedAt : '',
    localStorage: localStorageData,
    indexedDB: indexedDBData,
  }
}

export async function collectBackupData(): Promise<ItabBackupPayload> {
  await flushWidgetWrites()
  if (hasUnsavedChanges()) throw new Error('有更改尚未保存，请先重试保存再备份')
  const localStorage = collectAppStorage()
  const indexedDB = await collectWidgetIndexedDbData()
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
  await flushWidgetWrites()

  let restoredEntries = 0
  try {
    for (const [key, value] of Object.entries(safePayload.localStorage)) {
      if (!setStorageItem(key, value)) {
        throw new Error(`无法写入本地存储：${key}，请检查存储空间或浏览器权限`)
      }
      restoredEntries += 1
    }
    await restoreWidgetIndexedDbData(safePayload.indexedDB)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    const progress = restoredEntries > 0 ? '部分数据已写入，请排除问题后重新恢复。' : ''
    throw new Error(`备份恢复未完成。${progress}${reason}`)
  }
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
