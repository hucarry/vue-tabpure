import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import {
  cacheRemoteIcon,
  clearRemoteIconMemoryCache,
  evictRemoteIconCache,
  getCachedRemoteIcon,
  getCachedRemoteIconSync,
  isCacheableRemoteIconUrl,
  remoteIconCachePrefix,
} from '../utils/remoteIconCache'
import { isAppStorageKey, isBackupIncludedKey } from '../utils/storageCatalog'
import WebsiteIcon from '../components/itab/WebsiteIcon.vue'

describe('remoteIconCache', () => {
  beforeEach(() => {
    clearRemoteIconMemoryCache()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('identifies cacheable remote icon URLs and excludes them from backup', () => {
    expect(isCacheableRemoteIconUrl('https://example.com/favicon.png')).toBe(true)
    expect(isCacheableRemoteIconUrl('http://example.com/favicon.ico')).toBe(true)
    expect(isCacheableRemoteIconUrl('./baidu.svg')).toBe(false)
    expect(isCacheableRemoteIconUrl('data:image/png;base64,AAAA')).toBe(false)
    expect(isCacheableRemoteIconUrl('itab-icon-image:1')).toBe(false)

    const key = remoteIconCachePrefix + 'https://example.com/favicon.png'
    expect(isAppStorageKey(key)).toBe(true)
    expect(isBackupIncludedKey(key)).toBe(false)
  })

  it('fetches, caches in IndexedDB, deduplicates, and evicts remote icons', async () => {
    const url = 'https://cache-hit.example/favicon.png'
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(new Uint8Array([137, 80, 78, 71]), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const [first, second] = await Promise.all([cacheRemoteIcon(url), cacheRemoteIcon(url)])
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(first).toMatch(/^data:image\/png;base64,/)
    expect(second).toBe(first)
    expect(getCachedRemoteIconSync(url)).toBe(first)

    clearRemoteIconMemoryCache()
    expect(getCachedRemoteIconSync(url)).toBeUndefined()

    const fromIdb = await getCachedRemoteIcon(url)
    expect(fromIdb).toBe(first)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await evictRemoteIconCache(url)
    expect(getCachedRemoteIconSync(url)).toBeUndefined()
    expect(await getCachedRemoteIcon(url)).toBeUndefined()
  })

  it('rejects non-image responses and oversized payloads', async () => {
    const htmlUrl = 'https://not-image.example/favicon.ico'
    const bigUrl = 'https://oversized.example/favicon.png'
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const target = String(input)
      if (target === htmlUrl) {
        return Promise.resolve(
          new Response('<html>404</html>', {
            status: 200,
            headers: { 'content-type': 'text/html' },
          }),
        )
      }
      return Promise.resolve(
        new Response(new Uint8Array(257 * 1024), {
          status: 200,
          headers: { 'content-type': 'image/png' },
        }),
      )
    })
    vi.stubGlobal('fetch', fetchMock)

    expect(await cacheRemoteIcon(htmlUrl)).toBeUndefined()
    expect(await cacheRemoteIcon(bigUrl)).toBeUndefined()
  })

  it('uses cached data URL in WebsiteIcon on subsequent renders', async () => {
    const url = 'https://widget-icon.example/logo.png'
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3, 4]), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const firstMount = mount(WebsiteIcon, {
      props: { image: url, label: 'Example' },
    })
    await vi.waitFor(() => {
      expect(firstMount.find('img').exists()).toBe(true)
      expect(firstMount.find('img').attributes('src')).toBe(url)
    })
    await flushPromises()
    firstMount.unmount()

    clearRemoteIconMemoryCache()
    const secondMount = mount(WebsiteIcon, {
      props: { image: url, label: 'Example' },
    })
    await vi.waitFor(() => {
      expect(secondMount.find('img').exists()).toBe(true)
      expect(secondMount.find('img').attributes('src')).toMatch(/^data:image\/png;base64,/)
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
