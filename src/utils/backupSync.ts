import { collectAppStorage, isAppStorageKey, setStorageItem } from './storageAdapter'
import { collectWidgetIndexedDbData, restoreWidgetIndexedDbData } from './widgetIndexedDb'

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
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    localStorage: collectAppStorage(),
    indexedDB: await collectWidgetIndexedDbData(),
  }
}

export async function restoreBackupData(payload: unknown) {
  const safePayload = parseBackupPayload(payload)

  Object.entries(safePayload.localStorage).forEach(([key, value]) => {
    setStorageItem(key, value)
  })
  await restoreWidgetIndexedDbData(safePayload.indexedDB)
}

export async function exportBackupFile() {
  const payload = await collectBackupData()
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `itab-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export async function importBackupFile(file: File) {
  const text = await file.text()
  await restoreBackupData(JSON.parse(text))
}
