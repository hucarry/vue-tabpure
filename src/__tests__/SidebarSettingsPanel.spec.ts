import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import SidebarSettingsPanel from '../components/itab/SidebarSettingsPanel.vue'

describe('SidebarSettingsPanel', () => {
  it('emits sidebar setting updates', async () => {
    const wrapper = mount(SidebarSettingsPanel, {
      props: {
        sidebarPosition: 'left',
        sidebarAutoHide: false,
        sidebarRememberGroup: false,
        sidebarScrollGroup: true,
        sidebarOpacity: 0.13,
        sidebarWidth: 42,
      },
    })

    await wrapper.findAll('button')[1]!.trigger('click')

    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    expect(checkboxes).toHaveLength(3)
    await checkboxes[0]!.setValue(true)
    await checkboxes[1]!.setValue(true)
    await checkboxes[2]!.setValue(false)

    const sliders = wrapper.findAll('input[type="range"]')
    expect(sliders).toHaveLength(2)
    await sliders[0]!.setValue(0.4)
    await sliders[1]!.setValue(56)

    expect(wrapper.emitted('update:sidebarPosition')).toEqual([['right']])
    expect(wrapper.emitted('update:sidebarAutoHide')).toEqual([[true]])
    expect(wrapper.emitted('update:sidebarRememberGroup')).toEqual([[true]])
    expect(wrapper.emitted('update:sidebarScrollGroup')).toEqual([[false]])
    expect(wrapper.emitted('update:sidebarOpacity')).toEqual([[0.4]])
    expect(wrapper.emitted('update:sidebarWidth')).toEqual([[56]])
  })
})
