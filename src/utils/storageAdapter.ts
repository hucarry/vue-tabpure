export type StorageFallback<T> = T | (() => T)

function resolveFallback<T>(fallback: StorageFallback<T>): T {
  return typeof fallback === 'function' ? (fallback as () => T)() : fallback
}

export function getStorageItem(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function setStorageItem(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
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
