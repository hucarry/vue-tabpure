import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import App from '../App.vue'

describe('App', () => {
  it('renders the iTab new-tab dashboard', () => {
    const wrapper = mount(App)

    expect(wrapper.text()).toContain('备忘录')
    expect(wrapper.text()).toContain('iTab操作小技巧')
    expect(wrapper.text()).toContain('Bilibili')
    expect(wrapper.find('input[type="search"]').attributes('placeholder')).toBe('输入搜索内容')
  })
})
