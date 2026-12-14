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

  it('prefers high-resolution root icons before favicon.ico and fallback providers', async () => {
    const { loadedUrls, originalImage } = mockImageLoader(() => 'load')

    const result = await resolveWebsiteIcon('www.speedtest.cn')

    expect(loadedUrls[0]).toBe('https://www.speedtest.cn/favicon.svg')
    expect(result.iconUrl).toBe('https://www.speedtest.cn/favicon.svg')
    expect(result.displayName).toBe('Speedtest')

    vi.stubGlobal('Image', originalImage)
  })

  it('falls back to apple-touch-icon.png and favicon.ico before external providers', async () => {
    const { loadedUrls, originalImage } = mockImageLoader((url) =>
      url.endsWith('/favicon.ico') ? 'load' : 'error',
    )

    const result = await resolveWebsiteIcon('ico-only.example')

    expect(loadedUrls).toEqual([
      'https://ico-only.example/favicon.svg',
      'https://ico-only.example/apple-touch-icon.png',
      'https://ico-only.example/apple-touch-icon-precomposed.png',
      'https://ico-only.example/favicon.png',
      'https://ico-only.example/favicon.ico',
    ])
    expect(result.iconUrl).toBe('https://ico-only.example/favicon.ico')

    vi.stubGlobal('Image', originalImage)
  })

  it('shares concurrent icon resolutions for the same normalized URL', async () => {
    const { loadedUrls, originalImage } = mockImageLoader(() => 'load')

    const [first, second] = await Promise.all([
      resolveWebsiteIcon('cache.example'),
      resolveWebsiteIcon('https://cache.example/'),
    ])

    expect(first).toEqual(second)
    expect(loadedUrls).toEqual(['https://cache.example/favicon.svg'])

    vi.stubGlobal('Image', originalImage)
  })

  it('uses favicon.im before other external provider fallbacks', async () => {
    const faviconImUrl =
      'https://favicon.im/faviconim.example?larger=true&throw-error-on-404=true'
    const { loadedUrls, originalImage } = mockImageLoader((url) =>
      url === faviconImUrl ? 'load' : 'error',
    )
    const result = await resolveWebsiteIcon('faviconim.example')

    expect(loadedUrls).toContain(faviconImUrl)
    expect(loadedUrls).not.toContain('https://favicon.so/faviconim.example')
    expect(result.iconUrl).toBe(faviconImUrl)

    vi.stubGlobal('Image', originalImage)
  })

  it('uses favicon.so before FavIconSnap, DuckDuckGo and Google provider fallbacks', async () => {
    const faviconSoUrl = 'https://favicon.so/faviconso.example'
    const { loadedUrls, originalImage } = mockImageLoader((url) =>
      url === faviconSoUrl ? 'load' : 'error',
    )
    const result = await resolveWebsiteIcon('faviconso.example')

    expect(loadedUrls).toContain(faviconSoUrl)
    expect(loadedUrls).not.toContain(
      'https://faviconsnap.com/api/favicon?url=https%3A%2F%2Ffaviconso.example%2F&size=128',
    )
    expect(result.iconUrl).toBe(faviconSoUrl)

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

  it('uses contain-friendly transparent logo and brand background for bilibili', async () => {
    const { originalImage } = mockImageLoader(() => 'load')

    const result = await resolveWebsiteIcon('https://www.bilibili.com/')

    expect(result.displayName).toBe('哔哩哔哩')
    expect(result.backgroundColor).toBe('#fb7299')
    expect(result.iconUrl).toBe('https://cdn.simpleicons.org/bilibili/ffffff')
    expect(result.imageFit).toBeUndefined()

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
    const start = Date.now()
    const resultPromise = resolveWebsiteIcon('www.timeout-test.example')
    await vi.runAllTimersAsync()
    const result = await resultPromise
    expect(Date.now() - start).toBeLessThanOrEqual(4500)

    expect(result.iconUrl).toBeUndefined()
    expect(result.displayName).toBe('Timeout-test')
    expect(result.fallbackText).toBe('T')

    vi.stubGlobal('Image', originalImage)
  })
  it('keeps paths private, shares lookup by origin and retains each destination', async () => {
    const { loadedUrls, originalImage } = mockImageLoader((url) =>
      url.startsWith('https://faviconsnap.com') ? 'load' : 'error',
    )
    const [a, b] = await Promise.all(
      ['a', 'b'].map((path) =>
        resolveWebsiteIcon(`https://private-path.example/${path}?private=yes#section`),
      ),
    )
    expect(a!.normalizedUrl).toContain('/a?private=yes')
    expect(b!.normalizedUrl).toContain('/b?private=yes')
    expect(loadedUrls.filter((url) => url.includes('faviconsnap'))).toHaveLength(1)
    expect(loadedUrls.join(' ')).not.toContain('private=yes')
    expect(loadedUrls.join(' ')).not.toContain('section')
    vi.stubGlobal('Image', originalImage)
  })
})
