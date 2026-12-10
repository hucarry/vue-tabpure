import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import {
  isCssWallpaper,
  isWallpaperFavorite,
  parseBingImages,
  toggleWallpaperFavorite,
} from '../widgets/wallpaper/composables/useWallpaperLibrary'
import { solidWallpapers, type WallpaperItem } from '../widgets/wallpaper/types'
import { useItabStore } from '../stores/itab'
import { useWallpaper } from '../composables/useWallpaper'
import WallpaperWidget from '../widgets/wallpaper/WallpaperWidget.vue'
import { widgetDefinitionsById } from '../widgets/registry'

describe('wallpaperLibrary', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('registers component:wallpaper in widget registry', () => {
    const def = widgetDefinitionsById['component:wallpaper']
    expect(def).toBeDefined()
    expect(def?.title).toBe('壁纸库')
    expect(def?.defaultSize).toBe('2x2')
  })

  it('detects CSS gradients and solid colors accurately', () => {
    expect(isCssWallpaper('linear-gradient(135deg, #0f172a, #0d9488)')).toBe(true)
    expect(isCssWallpaper('#18181b')).toBe(true)
    expect(isCssWallpaper('https://images.unsplash.com/photo-1.jpg')).toBe(false)
  })

  it('toggles wallpaper favorites without duplicates', () => {
    const item: WallpaperItem = solidWallpapers[0]!
    const added = toggleWallpaperFavorite([], item)
    expect(added).toHaveLength(1)
    expect(isWallpaperFavorite(added, item.url)).toBe(true)

    const removed = toggleWallpaperFavorite(added, item)
    expect(removed).toHaveLength(0)
    expect(isWallpaperFavorite(removed, item.url)).toBe(false)
  })

  it('parses Bing HPImageArchive response into WallpaperItem[]', () => {
    const parsed = parseBingImages({
      images: [
        {
          url: '/th?id=OHR.Test_ZH-CN123_1920x1080.jpg',
          urlbase: '/th?id=OHR.Test_ZH-CN123',
          title: '测试必应壁纸',
          copyright: '测试摄影师',
          copyrightlink: 'https://cn.bing.com/test',
        },
      ],
    })

    expect(parsed).toHaveLength(1)
    expect(parsed[0]).toMatchObject({
      title: '测试必应壁纸',
      url: 'https://cn.bing.com/th?id=OHR.Test_ZH-CN123_1920x1080.jpg',
      thumbUrl: 'https://cn.bing.com/th?id=OHR.Test_ZH-CN123_400x240.jpg',
      downloadUrl: 'https://cn.bing.com/th?id=OHR.Test_ZH-CN123_UHD.jpg',
      source: 'bing',
    })
  })

  it('supports switching and favoriting homepage wallpaper from WallpaperWidget', async () => {
    const store = useItabStore()
    const initialUrl = store.settings.wallpaperUrl

    const wrapper = mount(WallpaperWidget, {
      props: {
        layoutSize: '2x2',
      },
      global: {
        stubs: {
          Teleport: true,
        },
      },
    })
    await flushPromises()

    await wrapper.find('.wp-tile-switch-btn').trigger('click')
    expect(store.settings.wallpaperUrl).not.toBe(initialUrl)

    await wrapper.find('.wp-tile-fav-btn').trigger('click')
    await flushPromises()
    expect(wrapper.find('.wp-tile-fav-btn').classes()).toContain('is-favorited')

    wrapper.unmount()
  })

  it('opens compact floating settings modal from sidebar and returns to library', async () => {
    const wrapper = mount(WallpaperWidget, {
      props: {
        layoutSize: '2x2',
      },
      global: {
        stubs: {
          Teleport: true,
        },
      },
    })
    await flushPromises()

    const shell = wrapper.find('.widget-shell')
    await shell.trigger('pointerdown')
    await shell.trigger('pointerup')
    await flushPromises()
    expect(wrapper.find('.wp-library-shell').exists()).toBe(true)

    await wrapper.find('.wp-settings-btn').trigger('click')
    await flushPromises()
    expect(wrapper.find('.wp-library-shell').exists()).toBe(false)
    expect(wrapper.find('.wp-mini-panel').exists()).toBe(true)

    await wrapper.find('.wp-mini-back-btn').trigger('click')
    await flushPromises()
    expect(wrapper.find('.wp-mini-panel').exists()).toBe(false)
    expect(wrapper.find('.wp-library-shell').exists()).toBe(true)

    wrapper.unmount()
  })

  it('applies solid gradient wallpaper in useWallpaper without url() wrapper', () => {
    const store = useItabStore()
    const { wallpaperBackgroundStyle } = useWallpaper(store)
    const gradient = 'linear-gradient(135deg, #0f172a 0%, #0d9488 100%)'

    store.settings.wallpaperUrl = gradient
    expect(wallpaperBackgroundStyle.value.backgroundImage).toBe(gradient)

    store.settings.wallpaperUrl = '#18181b'
    expect(wallpaperBackgroundStyle.value.background).toBe('#18181b')
    expect(wallpaperBackgroundStyle.value.backgroundImage).toBe('none')
  })
})
