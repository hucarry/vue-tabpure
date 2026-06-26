import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SidebarSettingsPanel from '../components/itab/SidebarSettingsPanel.vue'
import { useItabStore } from '../stores/itab'

describe('SidebarSettingsPanel', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('updates sidebar settings', async () => {
    const store = useItabStore()
    store.settings.sidebarPosition = 'left'
    store.settings.sidebarAutoHide = false
    store.settings.sidebarRememberGroup = false
    store.settings.sidebarScrollGroup = true
    store.settings.sidebarOpacity = 0.13
    store.settings.sidebarWidth = 42

    const wrapper = mount(SidebarSettingsPanel)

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

    expect(store.settings.sidebarPosition).toBe('right')
    expect(store.settings.sidebarAutoHide).toBe(true)
    expect(store.settings.sidebarRememberGroup).toBe(true)
    expect(store.settings.sidebarScrollGroup).toBe(false)
    expect(store.settings.sidebarOpacity).toBe(0.4)
    expect(store.settings.sidebarWidth).toBe(56)
  })
})
