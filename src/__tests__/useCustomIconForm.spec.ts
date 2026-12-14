import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { useCustomIconForm } from '../composables/useCustomIconForm'

async function waitForFileReader(isDone: () => boolean) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    if (isDone()) return
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()
  }
}

describe('useCustomIconForm', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('builds a text icon payload by default', () => {
    const form = useCustomIconForm()

    form.customName.value = 'Example'
    form.customUrl.value = 'example.com'
    form.selectedColor.value = '#ef4444'

    expect(form.buildPayload()).toEqual({
      label: 'Example',
      url: 'https://example.com',
      iconText: 'E',
      imageBgColor: '#ef4444',
      image: undefined,
    })
  })

  it('reads uploaded images and saves them as cover images', async () => {
    const form = useCustomIconForm()
    const file = new File(['tiny-image'], 'icon.png', { type: 'image/png' })

    form.customName.value = 'Upload'
    form.customUrl.value = 'https://upload.test'
    form.selectedColor.value = '#3b82f6'
    form.selectUploadedIcon(file)
    await waitForFileReader(() => Boolean(form.uploadedIconUrl.value))

    expect(form.uploadError.value).toBe('')
    expect(form.iconType.value).toBe('image')
    expect(form.uploadedIconUrl.value).toMatch(/^data:image\/png;base64,/)
    expect(form.buildPayload()).toMatchObject({
      label: 'Upload',
      url: 'https://upload.test',
      image: form.uploadedIconUrl.value,
      imageBgColor: '#3b82f6',
      imageFit: 'cover',
      iconText: undefined,
    })
  })

  it('rejects non-image uploads', () => {
    const form = useCustomIconForm()
    const file = new File(['plain text'], 'icon.txt', { type: 'text/plain' })

    form.selectUploadedIcon(file)

    expect(form.uploadError.value).toBe('请选择图片文件')
    expect(form.uploadedIconUrl.value).toBe('')
  })

  it('rejects oversized uploads', () => {
    const form = useCustomIconForm()
    const file = new File([new Uint8Array(1024 * 1024 + 1)], 'large.png', { type: 'image/png' })

    form.selectUploadedIcon(file)

    expect(form.uploadError.value).toBe('图片不能超过 1MB')
    expect(form.uploadedIconUrl.value).toBe('')
  })

  it('restores uploaded and official image types while editing', () => {
    const form = useCustomIconForm()
    const uploadedImage = 'data:image/png;base64,dGVzdA=='

    form.resetForEdit({
      id: 'custom_upload',
      label: 'Uploaded',
      url: 'https://upload.test',
      image: uploadedImage,
      imageBgColor: '#22c55e',
      className: 'icon-image',
    })

    expect(form.iconType.value).toBe('image')
    expect(form.uploadedIconUrl.value).toBe(uploadedImage)
    expect(form.officialIconUrl.value).toBe('')

    form.resetForEdit({
      id: 'custom_official',
      label: 'Official',
      url: 'https://official.test',
      image: 'https://icons.duckduckgo.com/ip3/official.test.ico',
      className: 'icon-image',
    })

    expect(form.iconType.value).toBe('official')
    expect(form.officialIconUrl.value).toBe('https://icons.duckduckgo.com/ip3/official.test.ico')
    expect(form.uploadedIconUrl.value).toBe('')
  })

  it('falls back to a text icon when favicon sources do not load', async () => {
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

    const form = useCustomIconForm()
    form.customUrl.value = 'www.bilibili.com'
    const fetchPromise = form.fetchIcon()

    await vi.runAllTimersAsync()
    await fetchPromise

    expect(form.isFetchingIcon.value).toBe(false)
    expect(form.iconType.value).toBe('text')
    expect(form.customName.value).toBe('Bilibili')
    expect(form.customIconText.value).toBe('B')
    expect(form.uploadError.value).toBe('无法获取网站图标，已使用文字图标')

    vi.stubGlobal('Image', originalImage)
  })

  it('uses transparent background and cover fit for non-curated site icons', async () => {
    const originalImage = window.Image
    const expectedUrl =
      'https://favicon.im/custom-site.example?larger=true&throw-error-on-404=true'
    vi.stubGlobal(
      'Image',
      class {
        onload: (() => void) | null = null
        onerror: (() => void) | null = null
        set src(value: string) {
          if (!value) return
          window.setTimeout(() => {
            if (value === expectedUrl) {
              this.onload?.()
            } else {
              this.onerror?.()
            }
          }, 0)
        }
      },
    )

    const form = useCustomIconForm()
    form.customUrl.value = 'https://custom-site.example'
    await form.fetchIcon()

    expect(form.iconType.value).toBe('official')
    expect(form.officialIconUrl.value).toBe(expectedUrl)
    expect(form.selectedColor.value).toBe('transparent')
    expect(form.officialIconFit.value).toBe('cover')
    expect(form.buildPayload()).toMatchObject({
      image: expectedUrl,
      imageBgColor: 'transparent',
      imageFit: 'cover',
    })

    vi.stubGlobal('Image', originalImage)
  })

  it('also resolves provider favicon alongside curated official icon', async () => {
    const originalImage = window.Image
    const expectedProviderUrl =
      'https://favicon.im/bilibili.com?larger=true&throw-error-on-404=true'
    vi.stubGlobal(
      'Image',
      class {
        onload: (() => void) | null = null
        onerror: (() => void) | null = null
        set src(value: string) {
          if (!value) return
          window.setTimeout(() => {
            if (
              value === 'https://cdn.simpleicons.org/bilibili/ffffff' ||
              value === expectedProviderUrl
            ) {
              this.onload?.()
            } else {
              this.onerror?.()
            }
          }, 0)
        }
      },
    )

    const form = useCustomIconForm()
    form.customUrl.value = 'https://bilibili.com/'
    await form.fetchIcon()

    expect(form.iconType.value).toBe('official')
    expect(form.officialIconUrl.value).toBe('https://cdn.simpleicons.org/bilibili/ffffff')
    expect(form.faviconServiceUrl.value).toBe(expectedProviderUrl)

    form.iconType.value = 'favicon'
    expect(form.buildPayload()).toMatchObject({
      image: expectedProviderUrl,
      imageBgColor: 'transparent',
      imageFit: 'cover',
    })

    vi.stubGlobal('Image', originalImage)
  })
})
