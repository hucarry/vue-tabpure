import {
  getWidgetIndexedDbValue,
  isWidgetIndexedDbSupported,
  removeWidgetIndexedDbValues,
  setWidgetIndexedDbValue,
} from './widgetIndexedDb'

export const remoteIconCachePrefix = 'itab-icon-cache:'

const MAX_MEMORY_CACHE_ENTRIES = 200
const MAX_ICON_BYTES = 256 * 1024
const CACHE_SOFT_TTL_MS = 7 * 24 * 60 * 60 * 1000
const FETCH_TIMEOUT_MS = 5000

interface CachedRemoteIconRecord {
  dataUrl: string
  cachedAt: number
}

const memoryCache = new Map<string, string>()
const inFlightFetches = new Map<string, Promise<string | undefined>>()

export function isCacheableRemoteIconUrl(url?: string): url is string {
  return typeof url === 'string' && /^https?:\/\//i.test(url)
}

function getCacheKey(url: string) {
  return remoteIconCachePrefix + url
}

function setMemoryCache(url: string, dataUrl: string) {
  if (memoryCache.has(url)) memoryCache.delete(url)
  memoryCache.set(url, dataUrl)
  if (memoryCache.size > MAX_MEMORY_CACHE_ENTRIES) {
    const oldest = memoryCache.keys().next().value
    if (oldest !== undefined) memoryCache.delete(oldest)
  }
}

function isValidCachedRecord(value: unknown): value is CachedRemoteIconRecord {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as CachedRemoteIconRecord).dataUrl === 'string' &&
    (value as CachedRemoteIconRecord).dataUrl.startsWith('data:image/') &&
    typeof (value as CachedRemoteIconRecord).cachedAt === 'number'
  )
}

async function blobToDataUrl(blob: Blob, mimeType: string) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return `data:${mimeType};base64,${btoa(binary)}`
}

function resolveImageMimeType(blob: Blob, url: string) {
  if (blob.type.startsWith('image/')) return blob.type
  // Some servers serve .ico/.svg/.png with empty or octet-stream content-type.
  if (blob.type === '' || blob.type === 'application/octet-stream') {
    const cleanUrl = url.split(/[?#]/)[0]?.toLowerCase() ?? ''
    if (cleanUrl.endsWith('.svg')) return 'image/svg+xml'
    if (cleanUrl.endsWith('.png')) return 'image/png'
    if (cleanUrl.endsWith('.webp')) return 'image/webp'
    if (cleanUrl.endsWith('.jpg') || cleanUrl.endsWith('.jpeg')) return 'image/jpeg'
    return 'image/x-icon'
  }
  return null
}

/** Synchronously reads a previously cached remote icon from memory. */
export function getCachedRemoteIconSync(url: string): string | undefined {
  return memoryCache.get(url)
}

/** Fetches a remote icon URL and persists it in IndexedDB for offline/instant reuse. */
export function cacheRemoteIcon(url: string): Promise<string | undefined> {
  if (!isCacheableRemoteIconUrl(url) || !isWidgetIndexedDbSupported()) {
    return Promise.resolve(undefined)
  }

  const existing = inFlightFetches.get(url)
  if (existing) return existing

  const task = (async () => {
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    try {
      const response = await fetch(url, {
        mode: 'cors',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      })
      if (!response.ok) return undefined

      const rawBlob = await response.blob()
      if (rawBlob.size === 0 || rawBlob.size > MAX_ICON_BYTES) return undefined

      const mimeType = resolveImageMimeType(rawBlob, url)
      if (!mimeType) return undefined

      const dataUrl = await blobToDataUrl(rawBlob, mimeType)
      if (!dataUrl.startsWith('data:image/')) return undefined

      setMemoryCache(url, dataUrl)
      await setWidgetIndexedDbValue<CachedRemoteIconRecord>(getCacheKey(url), {
        dataUrl,
        cachedAt: Date.now(),
      }).catch(() => undefined)
      return dataUrl
    } catch {
      // Silently ignore CORS/network failures; <img> still falls back to browser HTTP cache.
      return undefined
    } finally {
      window.clearTimeout(timeoutId)
      inFlightFetches.delete(url)
    }
  })()

  inFlightFetches.set(url, task)
  return task
}

/** Reads a cached remote icon from memory or IndexedDB, refreshing stale entries in the background. */
export async function getCachedRemoteIcon(url: string): Promise<string | undefined> {
  if (!isCacheableRemoteIconUrl(url)) return undefined

  const mem = memoryCache.get(url)
  if (mem) return mem

  if (!isWidgetIndexedDbSupported()) return undefined

  try {
    const record = await getWidgetIndexedDbValue<unknown>(getCacheKey(url))
    if (!isValidCachedRecord(record)) return undefined

    setMemoryCache(url, record.dataUrl)
    if (Date.now() - record.cachedAt > CACHE_SOFT_TTL_MS) {
      void cacheRemoteIcon(url)
    }
    return record.dataUrl
  } catch {
    return undefined
  }
}

/** Removes a broken or stale remote icon entry from memory and IndexedDB. */
export async function evictRemoteIconCache(url: string): Promise<void> {
  memoryCache.delete(url)
  if (!isCacheableRemoteIconUrl(url) || !isWidgetIndexedDbSupported()) return
  await removeWidgetIndexedDbValues([getCacheKey(url)]).catch(() => undefined)
}

export function clearRemoteIconMemoryCache() {
  memoryCache.clear()
}
