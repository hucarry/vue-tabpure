import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import LayoutPanel from '../components/itab/LayoutPanel.vue'
import { useItabStore } from '../stores/itab'

describe('LayoutPanel', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('updates layout mode and quote visibility', async () => {
    const store = useItabStore()
    store.settings.layoutMode = 'widget'
    store.settings.showQuote = true

    const wrapper = mount(LayoutPanel)

    await wrapper.findAll('button')[1]!.trigger('click')
    await wrapper.find('input[type="checkbox"]').setValue(false)

    expect(store.settings.layoutMode).toBe('simple')
    expect(store.settings.showQuote).toBe(false)
  })
})
