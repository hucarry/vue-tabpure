import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import App from '../App.vue'

describe('App layout controls', () => {
  it('lets the note widget use the same 1x1 layout as app icons', async () => {
    const wrapper = mount(App, {
      global: {
        plugins: [createPinia()],
      },
    })

    await wrapper.find('.note-widget').trigger('contextmenu')
    await wrapper
      .findAll('.layout-size-button')
      .find((button) => button.text() === '1x1')!
      .trigger('click')

    expect(wrapper.find('.note-widget-1x1').exists()).toBe(true)
    expect(wrapper.find('.note-row-date').exists()).toBe(false)
  })
})
