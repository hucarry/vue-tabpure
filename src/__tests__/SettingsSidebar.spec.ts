import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import SettingsSidebar from '../components/itab/SettingsSidebar.vue'

describe('SettingsSidebar', () => {
  it('renders settings entries and marks the active tab', () => {
    const wrapper = mount(SettingsSidebar, {
      props: {
        activeTab: 'searchBar',
      },
    })

    expect(wrapper.text()).toContain('搜索栏')
    expect(wrapper.text()).toContain('备份与恢复')
    expect(wrapper.find('.sidebar-item.active').text()).toContain('搜索栏')
  })

  it('emits select when a settings tab is clicked', async () => {
    const wrapper = mount(SettingsSidebar, {
      props: {
        activeTab: 'openMethod',
      },
    })

    await wrapper
      .findAll('.sidebar-item')
      .find((item) => item.text().includes('备份与恢复'))
      ?.trigger('click')

    expect(wrapper.emitted('select')).toEqual([['backup']])
  })

  it('emits select when the user profile entry is clicked', async () => {
    const wrapper = mount(SettingsSidebar, {
      props: {
        activeTab: 'openMethod',
      },
    })

    await wrapper.find('.user-profile-header').trigger('click')

    expect(wrapper.emitted('select')).toEqual([['user']])
  })
})
