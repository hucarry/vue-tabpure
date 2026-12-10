import { afterEach, describe, expect, it, vi } from 'vitest'
import { normalizeWebsiteUrl, resolveWebsiteIcon } from '../utils/iconResolver'

function mockImageLoader(handler: (url: string) => 'load' | 'error') {
  const originalImage = window.Image
  const loadedUrls: string[] = []

  vi.stubGlobal(
    'Image',
    class {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      private currentSrc = ''

      get src() {
        return this.currentSrc
      }

      set src(value: string) {
        this.currentSrc = value
        if (!value) return
        loadedUrls.push(value)
        window.setTimeout(() => {
          if (handler(value) === 'load') {
            this.onload?.()
          } else {
            this.onerror?.()
          }
        }, 0)
      }
    },
  )

  return { loadedUrls, originalImage }
}

describe('iconResolver', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('normalizes domains into https URLs', () => {
    expect(normalizeWebsiteUrl('www.speedtest.cn').href).toBe('https://www.speedtest.cn/')
    expect(normalizeWebsiteUrl('github').href).toBe('https://github.com/')
    expect(normalizeWebsiteUrl('baidu').href).toBe('https://baidu.com/')
    expect(normalizeWebsiteUrl('知乎').href).toBe('https://zhihu.com/')
  })

  it('loads the root favicon.ico before trying fallback providers', async () => {
    const { loadedUrls, originalImage } = mockImageLoader(() => 'load')

    const result = await resolveWebsiteIcon('www.speedtest.cn')

    expect(loadedUrls[0]).toBe('https://www.speedtest.cn/favicon.ico')
    expect(result.iconUrl).toBe('https://www.speedtest.cn/favicon.ico')
    expect(result.displayName).toBe('Speedtest')

    vi.stubGlobal('Image', originalImage)
  })

  it('shares concurrent icon resolutions for the same normalized URL', async () => {
    const { loadedUrls, originalImage } = mockImageLoader(() => 'load')

    const [first, second] = await Promise.all([
      resolveWebsiteIcon('cache.example'),
      resolveWebsiteIcon('https://cache.example/'),
    ])

    expect(first).toEqual(second)
    expect(loadedUrls).toEqual(['https://cache.example/favicon.ico'])

    vi.stubGlobal('Image', originalImage)
  })

  it('uses FavIconSnap before DuckDuckGo and Google provider fallbacks', async () => {
    const favIconSnapUrl =
      'https://faviconsnap.com/api/favicon?url=https%3A%2F%2Fprovider.example%2F&size=128'
    const { loadedUrls, originalImage } = mockImageLoader((url) =>
      url === favIconSnapUrl ? 'load' : 'error',
    )
    const result = await resolveWebsiteIcon('provider.example')

    expect(loadedUrls).toContain(favIconSnapUrl)
    expect(loadedUrls).not.toContain('https://icons.duckduckgo.com/ip3/provider.example.ico')
    expect(loadedUrls).not.toContain(
      'https://www.google.com/s2/favicons?sz=128&domain=provider.example',
    )
    expect(result.iconUrl).toBe(favIconSnapUrl)

    vi.stubGlobal('Image', originalImage)
  })

  it('uses curated site icon, displayName and brand backgroundColor when matched', async () => {
    const { originalImage } = mockImageLoader(() => 'load')

    const result = await resolveWebsiteIcon('https://github.com/openai')

    expect(result.displayName).toBe('GitHub')
    expect(result.backgroundColor).toBe('#181717')
    expect(result.iconUrl).toBe('https://cdn.simpleicons.org/github/ffffff')

    vi.stubGlobal('Image', originalImage)
  })

  it('returns no icon when all candidates time out', async () => {
    vi.useFakeTimers()
    const originalImage = window.Image
    vi.stubGlobal(
      'Image',
      class {
        onload: (() => void) | null = null
        onerror: (() => void) | null = null
        src = ''
      },
    )
    const resultPromise = resolveWebsiteIcon('www.bilibili.com')
    await vi.runAllTimersAsync()
    const result = await resultPromise

    expect(result.iconUrl).toBeUndefined()
    expect(result.displayName).toBe('Bilibili')
    expect(result.fallbackText).toBe('B')

    vi.stubGlobal('Image', originalImage)
  })
})
