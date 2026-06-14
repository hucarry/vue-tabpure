import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import App from '../App.vue'

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders the iTab new-tab dashboard', async () => {
    const wrapper = mount(App, {
      global: {
        plugins: [createPinia()],
      },
    })
    await vi.dynamicImportSettled()
    await flushPromises()

    expect(wrapper.text()).toContain('备忘录')
    expect(wrapper.text()).toContain('Bilibili')
    expect(wrapper.find('input[type="search"]').attributes('placeholder')).toBe('输入搜索内容')
  })

  it('hides the wallpaper switch by default', async () => {
    const wrapper = mount(App, {
      global: {
        plugins: [createPinia()],
      },
    })
    await vi.dynamicImportSettled()
    await flushPromises()

    expect(wrapper.find('.wallpaper-switch-btn').exists()).toBe(false)
  })

  it('shows the wallpaper switch when enabled in settings', async () => {
    localStorage.setItem('itab-settings', JSON.stringify({ showWallpaperSwitch: true }))

    const wrapper = mount(App, {
      global: {
        plugins: [createPinia()],
      },
    })
    await vi.dynamicImportSettled()
    await flushPromises()

    expect(wrapper.find('.wallpaper-switch-btn').exists()).toBe(true)
  })
})
