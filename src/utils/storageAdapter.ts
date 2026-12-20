import { shallowReactive } from 'vue'
import { isAppStorageKey, isBackupIncludedKey, isExtensionMirrorEnabled } from './storageCatalog'
export { appStoragePrefixes, isAppStorageKey } from './storageCatalog'

// Only the latest unsaved snapshot per key is retried. Backup restores handle their own errors.
const pendingWrites = shallowReactive(new Map<string, string | (() => void)>())
export function clearPending(key: string) {
  pendingWrites.delete(key)
}
export function hasPendingWrite(key: string) {
  return pendingWrites.has(key)
}
export function hasUnsavedChanges() {
  return pendingWrites.size > 0
}
export function deferWrite(key: string, retry: () => void) {
  pendingWrites.set(key, retry)
}
export function retrySaving() {
  for (const [key, value] of [...pendingWrites])
    typeof value === 'function' ? value() : setStorageItem(key, value, true)
}

export type StorageFallback<T> = T | (() => T)

export const schemaVersionPrefix = 'itab-schema-version:'

export function getSchemaVersionKey(storageKey: string) {
  return schemaVersionPrefix + storageKey
}

type ChromeStorageArea = {
  remove(keys: string[]): Promise<void>
  getKeys?(): Promise<string[]>
  get(keys?: string | string[] | Record<string, unknown> | null): Promise<Record<string, unknown>>
  set(items: Record<string, unknown>): Promise<void>
}

type ChromeApi = {
  storage?: {
    local?: ChromeStorageArea
  }
}

function resolveFallback<T>(fallback: StorageFallback<T>): T {
  return typeof fallback === 'function' ? (fallback as () => T)() : fallback
}

export function getChromeStorageLocal() {
  const chromeApi = (globalThis as { chrome?: ChromeApi }).chrome
  return chromeApi?.storage?.local ?? null
}

export function getSyncMetaKey(key: string) {
  return `itab-sync-meta:${key}`
}

function readLocalUpdatedAt(key: string) {
  try {
    const raw = localStorage.getItem(getSyncMetaKey(key))
    if (!raw) {
      return null
    }
    const parsed = JSON.parse(raw) as { updatedAt?: unknown }
    return typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
      ? parsed.updatedAt
      : null
  } catch {
    return null
  }
}

function writeLocalUpdatedAt(key: string, updatedAt: number) {
  try {
    localStorage.setItem(getSyncMetaKey(key), JSON.stringify({ updatedAt }))
  } catch {
    // Metadata only improves merge quality; storage writes still work without it.
  }
}

function readRemoteUpdatedAt(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }
  const updatedAt = (value as { updatedAt?: unknown }).updatedAt
  return typeof updatedAt === 'number' && Number.isFinite(updatedAt) ? updatedAt : null
}

export function getStorageItem(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

// Raw primitives preserve native exceptions and skip sync metadata and mirroring.
export function getRawLocalStorageItem(key: string) {
  return localStorage.getItem(key)
}

export function setRawLocalStorageItem(key: string, value: string) {
  localStorage.setItem(key, value)
}

export function removeRawLocalStorageItem(key: string) {
  localStorage.removeItem(key)
}

export function getRawLocalStorageKeys() {
  const keys: string[] = []
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index)
    if (key !== null) keys.push(key)
  }
  return keys
}

export async function estimateBrowserStorage() {
  return navigator.storage?.estimate?.().catch(() => undefined)
}

export function setStorageItem(key: string, value: string, retryable = false): boolean {
  const updatedAt = Date.now()

  try {
    if (key === 'itab-links-by-tab') localStorage.removeItem('tabpure:inline-icons:v1')
    localStorage.setItem(key, value)
    if (isAppStorageKey(key)) {
      writeLocalUpdatedAt(key, updatedAt)
    }
    pendingWrites.delete(key)
  } catch {
    if (retryable) pendingWrites.set(key, value)
    return false
  }

  mirrorStoredValue(key)
  return true
}

const mirrorFailures = shallowReactive(new Set<string>())
const inFlight = new Map<string, Promise<void>>()
export function hasMirrorFailures() {
  return mirrorFailures.size > 0
}
export function retryMirrors() {
  for (const key of [...mirrorFailures]) {
    if (key === restoreMirrorKey) void reconcileRestoreMirror()
    else mirrorStoredValue(key)
  }
}

// Re-read after the previous write settles, including on retries from a stale tab.
export function mirrorStoredValue(key: string) {
  const area = getChromeStorageLocal()
  const fallbackActive = getStorageItem(`itab-widget-local:${key}`) === 'true'
  if (!area || !isExtensionMirrorEnabled(key, fallbackActive)) return
  async function send() {
    try {
      const value = localStorage.getItem(key)
      if (value !== null)
        await area!.set({
          [key]: value,
          [getSyncMetaKey(key)]: { updatedAt: readLocalUpdatedAt(key) ?? Date.now() },
        })
      mirrorFailures.delete(key)
    } catch {
      mirrorFailures.add(key)
    }
  }
  const previous = inFlight.get(key)
  const task = previous ? previous.then(send) : send()
  inFlight.set(key, task)
  void task.then(() => {
    if (inFlight.get(key) === task) inFlight.delete(key)
  })
  return task
}

export function getJsonStorage<T>(key: string, fallback: StorageFallback<T>): T {
  const raw = getStorageItem(key)
  if (!raw) {
    return resolveFallback(fallback)
  }

  try {
    return JSON.parse(raw) as T
  } catch {
    return resolveFallback(fallback)
  }
}

export function setJsonStorage(key: string, value: unknown): boolean {
  return setStorageItem(key, JSON.stringify(value), true)
}

export function collectStorageByPrefix(prefix: string) {
  const data: Record<string, string> = {}

  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index)
      if (!key || !key.startsWith(prefix)) {
        continue
      }
      if (key.startsWith('itab-sync-meta:') || key.startsWith(schemaVersionPrefix)) {
        continue
      }

      const value = getStorageItem(key)
      if (value !== null) {
        data[key] = value
      }
    }
  } catch {
    return data
  }

  return data
}

export function collectAppStorage(includeSchemaVersions = false, includeAllAppKeys = false) {
  const data: Record<string, string> = {}

  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index)
    if (
      !key ||
      !(includeAllAppKeys
        ? isAppStorageKey(key)
        : isBackupIncludedKey(key, includeSchemaVersions)) ||
      key.startsWith('itab-sync-meta:') ||
      (!includeSchemaVersions && key.startsWith(schemaVersionPrefix))
    )
      continue
    const value = localStorage.getItem(key)
    if (value !== null) data[key] = value
  }
  return data
}

// Fetch small revision records first. A missing timestamp or local key always
// needs the full value. Older browsers keep the full hydration path.
async function readExtensionChanges(area: ChromeStorageArea) {
  if (!area.getKeys) return area.get(null)
  const storedKeys = await area.getKeys()
  const mirroredFallbacks = new Set(
    storedKeys
      .filter((key) => key.startsWith('itab-widget-local:'))
      .map((key) => key.slice('itab-widget-local:'.length)),
  )
  const keys = storedKeys.filter((key) => {
    if (!isAppStorageKey(key) || key.startsWith('itab-sync-meta:')) return false
    const localFallback = getStorageItem(`itab-widget-local:${key}`) === 'true'
    return isExtensionMirrorEnabled(key, localFallback || mirroredFallbacks.has(key))
  })
  if (!keys.length) return {}
  const revisions = await area.get(keys.map(getSyncMetaKey))
  const changed = keys.filter((key) => {
    const remote = readRemoteUpdatedAt(revisions[getSyncMetaKey(key)])
    return remote === null || remote !== readLocalUpdatedAt(key) || getStorageItem(key) === null
  })
  return changed.length ? area.get(changed.flatMap((key) => [key, getSyncMetaKey(key)])) : {}
}

// Do not hydrate stale values if a previous restore could not update the mirror.
export const restoreMirrorKey = 'tabpure:restore-mirror-pending'
export async function reconcileRestoreMirror(): Promise<boolean> {
  const area = getChromeStorageLocal()
  const marker = getStorageItem(restoreMirrorKey)
  if (!marker) return true
  if (!area) return false
  try {
    await Promise.all(inFlight.values())
    const remote = area.getKeys ? await area.getKeys() : Object.keys(await area.get(null))
    const local = collectAppStorage(true, true)
    const mirroredLocal = Object.fromEntries(
      Object.entries(local).filter(([key]) => {
        const fallbackActive = local[`itab-widget-local:${key}`] === 'true'
        return isExtensionMirrorEnabled(key, fallbackActive)
      }),
    )
    const stale = remote.filter((key) => {
      const base = key.startsWith('itab-sync-meta:') ? key.slice('itab-sync-meta:'.length) : key
      return isAppStorageKey(base) && !Object.prototype.hasOwnProperty.call(mirroredLocal, base)
    })
    if (stale.length) await area.remove(stale)
    const items: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(mirroredLocal)) {
      items[key] = value
      items[getSyncMetaKey(key)] = { updatedAt: readLocalUpdatedAt(key) ?? Date.now() }
    }
    if (Object.keys(items).length) await area.set(items)
    if (getStorageItem(restoreMirrorKey) === marker) {
      localStorage.removeItem(restoreMirrorKey)
      mirrorFailures.clear()
    }
    return true
  } catch {
    mirrorFailures.add(restoreMirrorKey)
    return false
  }
}

export async function hydrateStorageFromExtension() {
  if (getStorageItem(restoreMirrorKey)) return reconcileRestoreMirror()
  const extensionStorage = getChromeStorageLocal()
  if (!extensionStorage) {
    return
  }

  try {
    const data = await readExtensionChanges(extensionStorage).catch(() =>
      extensionStorage.get(null),
    )
    Object.entries(data).forEach(([key, value]) => {
      if (
        key === 'itab-webdav-config' ||
        !isAppStorageKey(key) ||
        key.startsWith('itab-sync-meta:') ||
        typeof value !== 'string'
      ) {
        return
      }
      const fallbackActive =
        getStorageItem(`itab-widget-local:${key}`) === 'true' ||
        data[`itab-widget-local:${key}`] === 'true'
      if (!isExtensionMirrorEnabled(key, fallbackActive)) return

      const remoteUpdatedAt = readRemoteUpdatedAt(data[getSyncMetaKey(key)])
      const localValue = getStorageItem(key)
      const localUpdatedAt = readLocalUpdatedAt(key)

      // A pre-sync local value has no reliable timestamp. Preserve it instead
      // of silently replacing user data with an unknown-age extension value.
      const shouldKeepLocal =
        localValue !== null &&
        (localUpdatedAt === null || remoteUpdatedAt === null || localUpdatedAt >= remoteUpdatedAt)

      if (shouldKeepLocal) {
        if (localUpdatedAt === remoteUpdatedAt && value === localValue) return
        const updatedAt = localUpdatedAt ?? Date.now()
        mirrorStoredValue(key)
        if (localUpdatedAt === null) {
          writeLocalUpdatedAt(key, updatedAt)
        }
        return
      }

      try {
        if (key === 'itab-links-by-tab') localStorage.removeItem('tabpure:inline-icons:v1')
        localStorage.setItem(key, value)
        if (remoteUpdatedAt !== null) {
          writeLocalUpdatedAt(key, remoteUpdatedAt)
        }
      } catch {
        // Keep startup resilient if localStorage is unavailable.
      }
    })
  } catch {
    // Extension storage is an enhancement; localStorage remains the fallback.
  }
}
