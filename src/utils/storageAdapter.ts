export type StorageFallback<T> = T | (() => T)

type ChromeStorageArea = {
  get(keys?: string | string[] | Record<string, unknown> | null): Promise<Record<string, unknown>>
  set(items: Record<string, string>): Promise<void>
}

type ChromeApi = {
  storage?: {
    local?: ChromeStorageArea
  }
}

function resolveFallback<T>(fallback: StorageFallback<T>): T {
  return typeof fallback === 'function' ? (fallback as () => T)() : fallback
}

function getChromeStorageLocal() {
  const chromeApi = (globalThis as { chrome?: ChromeApi }).chrome
  return chromeApi?.storage?.local ?? null
}

export function getStorageItem(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function setStorageItem(key: string, value: string): boolean {
  let didSaveLocal = false
  try {
    localStorage.setItem(key, value)
    didSaveLocal = true
  } catch {
    didSaveLocal = false
  }

  const extensionStorage = getChromeStorageLocal()
  if (extensionStorage && key.startsWith('itab-')) {
    void extensionStorage.set({ [key]: value }).catch(() => undefined)
  }

  return didSaveLocal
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
  return setStorageItem(key, JSON.stringify(value))
}

export function collectStorageByPrefix(prefix: string) {
  const data: Record<string, string> = {}

  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index)
      if (!key || !key.startsWith(prefix)) {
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

export async function hydrateStorageFromExtension(prefix = 'itab-') {
  const extensionStorage = getChromeStorageLocal()
  if (!extensionStorage) {
    return
  }

  try {
    const data = await extensionStorage.get(null)
    Object.entries(data).forEach(([key, value]) => {
      if (!key.startsWith(prefix) || typeof value !== 'string') {
        return
      }

      try {
        localStorage.setItem(key, value)
      } catch {
        // Keep startup resilient if localStorage is unavailable.
      }
    })
  } catch {
    // Extension storage is an enhancement; localStorage remains the fallback.
  }
}
