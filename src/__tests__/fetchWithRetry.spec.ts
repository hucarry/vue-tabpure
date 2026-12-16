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
      .mockRejectedValueOnce(new TypeError('Network error'))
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
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Connection failed'))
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

  it('does not retry client errors, but retries transient server errors', async () => {
    const clientError = vi
      .fn()
      .mockResolvedValue({ ok: false, status: 404, statusText: 'Not Found' })
    vi.stubGlobal('fetch', clientError)
    await expect(
      fetchWithRetry('https://api.example.com/missing', undefined, { retries: 3 }),
    ).rejects.toMatchObject({ status: 404 })
    expect(clientError).toHaveBeenCalledTimes(1)

    const serverError = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503, statusText: 'Unavailable' })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ready: true }) })
    vi.stubGlobal('fetch', serverError)
    await expect(
      fetchWithRetry('https://api.example.com/recover', undefined, { retries: 1, retryDelay: 1 }),
    ).resolves.toEqual({ ready: true })
    expect(serverError).toHaveBeenCalledTimes(2)
  })

  it('stops retrying when the caller aborts during backoff', async () => {
    const controller = new AbortController()
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('offline'))
    vi.stubGlobal('fetch', fetchMock)
    const request = fetchWithRetry(
      'https://api.example.com/offline',
      { signal: controller.signal },
      {
        retries: 3,
        retryDelay: 1000,
        fallback: { stale: true },
      },
    )
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    controller.abort()
    await expect(request).rejects.toMatchObject({ name: 'AbortError' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('enforces a request timeout and can return a fallback', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init.signal.addEventListener('abort', () => reject(init.signal.reason), { once: true })
          }),
      ),
    )
    await expect(
      fetchWithRetry('https://api.example.com/slow', undefined, {
        retries: 0,
        timeout: 5,
        fallback: { stale: true },
      }),
    ).resolves.toEqual({ stale: true })
  })
})
