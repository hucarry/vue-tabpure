import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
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

describe('App layout controls', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('lets the note widget use the same 1x1 layout as app icons', async () => {
    const wrapper = mount(App, {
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
