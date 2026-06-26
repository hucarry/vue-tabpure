import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import OpenMethodPanel from '../components/itab/OpenMethodPanel.vue'
import { useItabStore } from '../stores/itab'

describe('OpenMethodPanel', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('updates tab opening settings when toggles change', async () => {
    const store = useItabStore()
    store.settings.newTabSearch = false
    store.settings.newTabIcon = true

    const wrapper = mount(OpenMethodPanel)

    const inputs = wrapper.findAll('input[type="checkbox"]')
    expect(inputs).toHaveLength(2)

    const [searchToggle, iconToggle] = inputs
    await searchToggle!.setValue(true)
    await iconToggle!.setValue(false)

    expect(store.settings.newTabSearch).toBe(true)
    expect(store.settings.newTabIcon).toBe(false)
  })
})
