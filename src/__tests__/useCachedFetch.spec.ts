import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchWithCache, useCachedFetch } from '../composables/useCachedFetch'

describe('useCachedFetch', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('fetches fresh data and stores in cache', async () => {
    const mockFetcher = vi.fn().mockResolvedValue({ message: 'hello' })
    const result = await fetchWithCache('test-key', mockFetcher, 1000)

    expect(result).toEqual({ message: 'hello' })
    expect(mockFetcher).toHaveBeenCalledTimes(1)

    // Second call within TTL should return cached value without calling fetcher again
    const cachedResult = await fetchWithCache('test-key', mockFetcher, 1000)
    expect(cachedResult).toEqual({ message: 'hello' })
    expect(mockFetcher).toHaveBeenCalledTimes(1)
  })

  it('deduplicates concurrent in-flight requests', async () => {
    let callCount = 0
    const mockFetcher = vi.fn(async () => {
      callCount++
      await new Promise((resolve) => setTimeout(resolve, 50))
      return { count: callCount }
    })

    const [res1, res2] = await Promise.all([
      fetchWithCache('concurrent-key', mockFetcher, 5000),
      fetchWithCache('concurrent-key', mockFetcher, 5000),
    ])

    expect(res1).toEqual({ count: 1 })
    expect(res2).toEqual({ count: 1 })
    expect(mockFetcher).toHaveBeenCalledTimes(1)
  })

  it('falls back to stale cache on network failure', async () => {
    // Prime the cache
    const successfulFetcher = vi.fn().mockResolvedValue({ status: 'ok' })
    await fetchWithCache('stale-key', successfulFetcher, 10) // 10ms TTL

    await new Promise((resolve) => setTimeout(resolve, 20))

    // Now fail
    const failingFetcher = vi.fn().mockRejectedValue(new Error('Network error'))
    const result = await fetchWithCache('stale-key', failingFetcher, 10)

    expect(result).toEqual({ status: 'ok' })
  })

  it('initializes useCachedFetch state properly', async () => {
    const mockFetcher = vi.fn().mockResolvedValue('dynamic content')
    const { data, execute } = useCachedFetch({
      key: 'state-key',
      initialData: 'initial content',
      fetcher: mockFetcher,
      immediate: false,
    })

    expect(data.value).toBe('initial content')
    await execute()
    expect(data.value).toBe('dynamic content')
  })
})
