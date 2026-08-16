import { ref, type Ref } from 'vue'
import { getJsonStorage, setJsonStorage } from '../utils/storageAdapter'

interface CacheEntry<T> {
  data: T
  timestamp: number
}

const inFlightRequests = new Map<string, Promise<unknown>>()

/**
 * Fetch data with memory + localStorage caching, request deduplication, and TTL support.
 */
export async function fetchWithCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl = 5 * 60 * 1000,
): Promise<T> {
  const cacheKey = `itab-cache:${key}`
  const cached = getJsonStorage<CacheEntry<T> | null>(cacheKey, null)
  const now = Date.now()

  // Return fresh cache immediately
  if (cached && now - cached.timestamp < ttl) {
    return cached.data
  }

  // Deduplicate in-flight requests
  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey) as Promise<T>
  }

  const promise = (async () => {
    try {
      const data = await fetcher()
      setJsonStorage(cacheKey, { data, timestamp: Date.now() })
      return data
    } catch (error) {
      // If fetch fails but we have stale cache, gracefully return stale cache
      if (cached) {
        return cached.data
      }
      throw error
    } finally {
      inFlightRequests.delete(cacheKey)
    }
  })()

  inFlightRequests.set(cacheKey, promise)
  return promise
}

export interface UseCachedFetchOptions<T> {
  key: string
  fetcher: () => Promise<T>
  initialData: T
  ttl?: number
  immediate?: boolean
}

export interface UseCachedFetchReturn<T> {
  data: Ref<T>
  isLoading: Ref<boolean>
  error: Ref<Error | null>
  execute: () => Promise<T>
  refresh: () => Promise<T>
}

export function useCachedFetch<T>(options: UseCachedFetchOptions<T>): UseCachedFetchReturn<T> {
  const { key, fetcher, initialData, ttl = 5 * 60 * 1000, immediate = true } = options
  const cacheKey = `itab-cache:${key}`

  // Check if we already have cache to display instantly on mount
  const initialCache = getJsonStorage<CacheEntry<T> | null>(cacheKey, null)
  const data = ref<T>(initialCache?.data ?? initialData) as Ref<T>
  const isLoading = ref(false)
  const error = ref<Error | null>(null)

  async function execute(): Promise<T> {
    isLoading.value = true
    error.value = null
    try {
      const result = await fetchWithCache(key, fetcher, ttl)
      data.value = result
      return result
    } catch (err) {
      const parsedError = err instanceof Error ? err : new Error(String(err))
      error.value = parsedError
      throw parsedError
    } finally {
      isLoading.value = false
    }
  }

  async function refresh(): Promise<T> {
    // Force re-fetch by clearing existing cache key
    const current = getJsonStorage<CacheEntry<T> | null>(cacheKey, null)
    if (current) {
      setJsonStorage(cacheKey, { data: current.data, timestamp: 0 })
    }
    return execute()
  }

  if (immediate) {
    void execute().catch(() => undefined)
  }

  return {
    data,
    isLoading,
    error,
    execute,
    refresh,
  }
}
