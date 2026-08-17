import { createStore, entries, get, set, setMany } from 'idb-keyval'
import { isAppStorageKey } from './storageAdapter'

const DB_NAME = 'itab-widgets-db'
const STORE_NAME = 'widget-store'

let customStore: ReturnType<typeof createStore> | null = null

function getCustomStore() {
  if (!customStore && isWidgetIndexedDbSupported()) {
    customStore = createStore(DB_NAME, STORE_NAME)
  }
  return customStore
}

export function isWidgetIndexedDbSupported() {
  return typeof indexedDB !== 'undefined'
}

export async function getWidgetIndexedDbValue<T>(key: string) {
  const store = getCustomStore()
  if (!store) throw new Error('IndexedDB is not supported')
  return get<T>(key, store)
}

export async function setWidgetIndexedDbValue<T>(key: string, value: T) {
  const store = getCustomStore()
  if (!store) throw new Error('IndexedDB is not supported')
  await set(key, value, store)
}

export async function collectWidgetIndexedDbData() {
  const store = getCustomStore()
  if (!store) return {}

  const data = await entries<IDBValidKey, unknown>(store)
  return Object.fromEntries(
    data.filter(([key]) => typeof key === 'string' && isAppStorageKey(key)),
  ) as Record<string, unknown>
}

export async function restoreWidgetIndexedDbData(data: Record<string, unknown>) {
  const store = getCustomStore()
  if (!store) return

  const safeEntries = Object.entries(data).filter(([key]) => isAppStorageKey(key))
  if (safeEntries.length > 0) {
    await setMany(safeEntries, store)
  }
}
