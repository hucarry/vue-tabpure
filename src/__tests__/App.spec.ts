import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia } from 'pinia'

vi.mock('grid-layout-plus', () => ({
  GridLayout: {
    name: 'GridLayout',
    template: '<div class="office-layout"><slot /></div>',
  },
  GridItem: {
    name: 'GridItem',
    template: '<div class="office-grid-item"><slot /></div>',
  },
}))

import App from '../App.vue'

const mockSinaGoldResponse =
  'var hq_str_gds_AU9999="550.80,0,0.35%";var hq_str_gds_AUTD="549.50,0,0.28%";var hq_str_hf_XAU="2328.45,0,0,0,0,0,2331.95";'

describe('App', () => {
  let wrapper: VueWrapper | null = null

  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
        if (url.includes('hq.sinajs.cn')) {
          return Promise.resolve(new Response(mockSinaGoldResponse, { status: 200 }))
        }
        return Promise.resolve(new Response('{}', { status: 200 }))
      }),
    )
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    vi.unstubAllGlobals()
  })

  it('renders the TabPure new-tab dashboard', async () => {
    wrapper = mount(App, {
      global: {
        plugins: [createPinia()],
      },
    })
    await vi.dynamicImportSettled()
    await flushPromises()

    expect(wrapper.text()).toContain('万年历')
    expect(wrapper.text()).toContain('Bilibili')
    expect(wrapper.find('input[type="search"]').attributes('placeholder')).toBe('输入搜索内容')
  })

  it('shows the wallpaper switch by default', async () => {
    wrapper = mount(App, {
      global: {
        plugins: [createPinia()],
      },
    })
    await vi.dynamicImportSettled()
    await flushPromises()

    expect(wrapper.find('.wallpaper-switch-btn').exists()).toBe(true)
  })

  it('toggles simple mode from the first top action button', async () => {
    wrapper = mount(App, {
      global: {
        plugins: [createPinia()],
      },
    })
    await vi.dynamicImportSettled()
    await flushPromises()

    const simpleModeButton = wrapper.find('.status-button')
    expect(simpleModeButton.attributes('aria-pressed')).toBe('false')
    expect(wrapper.find('.tab-stage').exists()).toBe(true)

    await simpleModeButton.trigger('click')
    await flushPromises()

    expect(wrapper.find('.status-button').attributes('aria-pressed')).toBe('true')
    expect(wrapper.find('.tab-stage').exists()).toBe(false)
  })

  it('hides the wallpaper switch when disabled in migrated settings', async () => {
    localStorage.setItem('itab-wallpaper-switch-default-enabled', '1')
    localStorage.setItem('itab-settings', JSON.stringify({ showWallpaperSwitch: false }))

    wrapper = mount(App, {
      global: {
        plugins: [createPinia()],
      },
    })
    await vi.dynamicImportSettled()
    await flushPromises()

    expect(wrapper.find('.wallpaper-switch-btn').exists()).toBe(false)
  })

  it('opens desktop context menu on canvas right-click while preserving input native menu', async () => {
    wrapper = mount(App, {
      global: {
        plugins: [createPinia()],
      },
    })
    await vi.dynamicImportSettled()
    await flushPromises()

    const searchInput = wrapper.find('input[type="search"]')
    const inputContextMenu = new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
    })
    searchInput.element.dispatchEvent(inputContextMenu)
    await flushPromises()
    expect(inputContextMenu.defaultPrevented).toBe(false)
    expect(wrapper.find('.itab-context-menu').exists()).toBe(false)

    const canvas = wrapper.find('main.main-canvas')
    const canvasContextMenu = new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: 120,
      clientY: 160,
    })
    canvas.element.dispatchEvent(canvasContextMenu)
    await flushPromises()

    expect(canvasContextMenu.defaultPrevented).toBe(true)
    expect(wrapper.text()).toContain('添加图标 / 组件')
    expect(wrapper.text()).toContain('切换在线壁纸')
    expect(wrapper.text()).toContain('打开设置')
  })
})
