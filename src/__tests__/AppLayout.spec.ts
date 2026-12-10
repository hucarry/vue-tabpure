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

describe('App layout controls', () => {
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

  it('lets the note widget use the same 1x1 layout as app icons', async () => {
    localStorage.setItem(
      'itab-widgets-by-tab',
      JSON.stringify({ office: ['component:notes'] }),
    )
    wrapper = mount(App, {
      global: {
        plugins: [createPinia()],
      },
    })
    await vi.dynamicImportSettled()
    await flushPromises()

    await wrapper.find('.note-widget').trigger('contextmenu')
    await wrapper
      .findAll('.layout-size-button')
      .find((button) => button.text() === '1x1')!
      .trigger('click')

    expect(wrapper.find('.note-widget-1x1').exists()).toBe(true)
    expect(wrapper.find('.note-row-date').exists()).toBe(false)
  })
})
