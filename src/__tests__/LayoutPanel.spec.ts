import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import LayoutPanel from '../components/itab/LayoutPanel.vue'

describe('LayoutPanel', () => {
  it('emits layout mode and quote visibility updates', async () => {
    const wrapper = mount(LayoutPanel, {
      props: {
        layoutMode: 'widget',
        showQuote: true,
      },
    })

    await wrapper.findAll('button')[1]!.trigger('click')
    await wrapper.find('input[type="checkbox"]').setValue(false)

    expect(wrapper.emitted('update:layoutMode')).toEqual([['simple']])
    expect(wrapper.emitted('update:showQuote')).toEqual([[false]])
  })
})
