import { createStore, delMany, entries, get, keys, set } from 'idb-keyval'
import { isAppStorageKey } from './storageAdapter'
import { isBackupIncludedKey } from './storageCatalog'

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

export async function removeWidgetIndexedDbValues(keys: string[]) {
  const store = getCustomStore()
  if (store && keys.length) await delMany(keys, store)
}

export async function collectWidgetIndexedDbData() {
  const store = getCustomStore()
  if (!store) return {}

  const data = await entries<IDBValidKey, unknown>(store)
  return Object.fromEntries(
    data.filter(([key]) => typeof key === 'string' && isBackupIncludedKey(key)),
  ) as Record<string, unknown>
}

export async function collectWidgetIndexedDbKeys() {
  if (
    !isWidgetIndexedDbSupported() ||
    typeof indexedDB.databases !== 'function' ||
    !(await indexedDB.databases()).some((database) => database.name === DB_NAME)
  )
    return []

  const store = getCustomStore()
  if (!store) return []

  const storedKeys = await keys<IDBValidKey>(store)
  return storedKeys.filter((key): key is string => typeof key === 'string' && isAppStorageKey(key))
}

export async function restoreWidgetIndexedDbData(data: Record<string, unknown>) {
  const safeEntries = Object.entries(data).filter(([key]) => isAppStorageKey(key))
  if (!isWidgetIndexedDbSupported() && !safeEntries.length) return

  const store = getCustomStore()
  if (!isWidgetIndexedDbSupported() || !store) {
    throw new Error('浏览器不支持 IndexedDB，无法恢复小组件数据')
  }
  await store(
    'readwrite',
    (objectStore) =>
      new Promise<void>((resolve, reject) => {
        const transaction = objectStore.transaction
        transaction.oncomplete = () => resolve()
        transaction.onabort = () =>
          reject(transaction.error ?? new Error('IndexedDB 恢复事务已中止'))
        transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB 恢复失败'))
        // Delete and insert in the same transaction, even for an empty snapshot.
        const keys = objectStore.getAllKeys()
        keys.onsuccess = () => {
          try {
            for (const key of keys.result) {
              if (
                typeof key === 'string' &&
                isAppStorageKey(key) &&
                !Object.prototype.hasOwnProperty.call(data, key)
              )
                objectStore.delete(key)
            }
            for (const [key, value] of safeEntries) objectStore.put(value, key)
          } catch (error) {
            transaction.abort()
            reject(error)
          }
        }
      }),
  )
}
