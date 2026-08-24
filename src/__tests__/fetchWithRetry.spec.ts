import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fetchWithRetry } from '../utils/fetchWithRetry'

describe('fetchWithRetry Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('resolves immediately when fetch succeeds', async () => {
    const mockData = { status: 'ok', data: [1, 2, 3] }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockData,
      }),
    )

    const result = await fetchWithRetry('https://api.example.com/data')
    expect(result).toEqual(mockData)
    expect(global.fetch).toHaveBeenCalledTimes(1)
  })

  it('retries on failure and succeeds on subsequent try', async () => {
    const mockData = { success: true }
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
      })

    vi.stubGlobal('fetch', fetchMock)

    const result = await fetchWithRetry('https://api.example.com/retry', undefined, {
      retries: 2,
      retryDelay: 10,
    })

    expect(result).toEqual(mockData)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('returns fallback value when all retries are exhausted', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Connection failed'))
    vi.stubGlobal('fetch', fetchMock)

    const fallbackData = { fallback: true }
    const result = await fetchWithRetry('https://api.example.com/fail', undefined, {
      retries: 2,
      retryDelay: 10,
      fallback: fallbackData,
    })

    expect(result).toEqual(fallbackData)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })
})
