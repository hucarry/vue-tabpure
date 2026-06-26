import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import OpenMethodPanel from '../components/itab/OpenMethodPanel.vue'

describe('OpenMethodPanel', () => {
  it('emits model updates when toggles change', async () => {
    const wrapper = mount(OpenMethodPanel, {
      props: {
        newTabSearch: false,
        newTabIcon: true,
      },
    })

    const inputs = wrapper.findAll('input[type="checkbox"]')
    expect(inputs).toHaveLength(2)

    const [searchToggle, iconToggle] = inputs
    await searchToggle!.setValue(true)
    await iconToggle!.setValue(false)

    expect(wrapper.emitted('update:newTabSearch')).toEqual([[true]])
    expect(wrapper.emitted('update:newTabIcon')).toEqual([[false]])
  })
})
