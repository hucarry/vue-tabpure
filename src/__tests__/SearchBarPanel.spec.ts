import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import SearchBarPanel from '../components/itab/SearchBarPanel.vue'

function mountPanel() {
  return mount(SearchBarPanel, {
    props: {
      showSearch: true,
      searchHeight: 48,
      searchRadius: 25,
      searchOpacity: 0.7,
      searchHistory: false,
      autoTranslate: false,
    },
  })
}

describe('SearchBarPanel', () => {
  it('emits model updates for toggles and sliders', async () => {
    const wrapper = mountPanel()

    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    expect(checkboxes).toHaveLength(3)
    await checkboxes[0]!.setValue(false)
    await checkboxes[1]!.setValue(true)
    await checkboxes[2]!.setValue(true)

    const sliders = wrapper.findAll('input[type="range"]')
    expect(sliders).toHaveLength(3)
    await sliders[0]!.setValue(64)
    await sliders[1]!.setValue(12)
    await sliders[2]!.setValue(0.35)

    expect(wrapper.emitted('update:showSearch')).toEqual([[false]])
    expect(wrapper.emitted('update:searchHistory')).toEqual([[true]])
    expect(wrapper.emitted('update:autoTranslate')).toEqual([[true]])
    expect(wrapper.emitted('update:searchHeight')).toEqual([[64]])
    expect(wrapper.emitted('update:searchRadius')).toEqual([[12]])
    expect(wrapper.emitted('update:searchOpacity')).toEqual([[0.35]])
  })

  it('emits reset when the reset row is clicked', async () => {
    const wrapper = mountPanel()

    await wrapper.find('button[type="button"]').trigger('click')

    expect(wrapper.emitted('reset')).toEqual([[]])
  })
})
