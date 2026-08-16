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

  it('uses icons declared in HTML after the root favicon fails', async () => {
    const { loadedUrls, originalImage } = mockImageLoader((url) =>
      url === 'https://example.com/assets/apple-touch-icon.png' ? 'load' : 'error',
    )

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        text: async () => `
          <html>
            <head>
              <title>Example Site</title>
              <link rel="icon" sizes="32x32" href="/favicon-32.png">
              <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png">
            </head>
          </html>
        `,
      })),
    )

    const result = await resolveWebsiteIcon('https://example.com/page')

    expect(loadedUrls).toContain('https://example.com/favicon.ico')
    expect(result.iconUrl).toBe('https://example.com/assets/apple-touch-icon.png')
    expect(result.displayName).toBe('Example Site')

    vi.stubGlobal('Image', originalImage)
  })

  it('uses manifest icons before provider fallbacks', async () => {
    const { loadedUrls, originalImage } = mockImageLoader((url) =>
      url === 'https://app.example/icons/512.png' ? 'load' : 'error',
    )

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string | URL | Request) => {
        const target = String(url)

        if (target === 'https://app.example/') {
          return {
            ok: true,
            text: async () => `
              <html>
                <head>
                  <meta property="og:site_name" content="Manifest App">
                  <link rel="manifest" href="/site.webmanifest">
                </head>
              </html>
            `,
          }
        }

        return {
          ok: true,
          text: async () =>
            JSON.stringify({
              icons: [
                { src: '/icons/192.png', sizes: '192x192' },
                { src: '/icons/512.png', sizes: '512x512' },
              ],
            }),
        }
      }),
    )

    const result = await resolveWebsiteIcon('app.example')

    expect(loadedUrls).toContain('https://app.example/favicon.ico')
    expect(result.iconUrl).toBe('https://app.example/icons/512.png')
    expect(result.displayName).toBe('Manifest App')

    vi.stubGlobal('Image', originalImage)
  })

  it('uses FavIconSnap before DuckDuckGo and Google provider fallbacks', async () => {
    const favIconSnapUrl =
      'https://faviconsnap.com/api/favicon?url=https%3A%2F%2Fprovider.example%2F&size=128'
    const { loadedUrls, originalImage } = mockImageLoader((url) =>
      url === favIconSnapUrl ? 'load' : 'error',
    )
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        text: async () => '<html><head><title>Provider Example</title></head></html>',
      })),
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
    vi.stubGlobal(
      'fetch',
      vi.fn((_, init?: RequestInit) => {
        return new Promise((_, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
        })
      }),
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
