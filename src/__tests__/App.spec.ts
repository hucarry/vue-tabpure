import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import App from '../App.vue'

describe('App', () => {
  it('renders the iTab new-tab dashboard', () => {
    const wrapper = mount(App, {
      global: {
        plugins: [createPinia()],
      },
    })

    expect(wrapper.text()).toContain('备忘录')
    expect(wrapper.text()).toContain('Bilibili')
    expect(wrapper.find('input[type="search"]').attributes('placeholder')).toBe('输入搜索内容')
  })
})
