import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SearchBarPanel from '../components/itab/SearchBarPanel.vue'
import { useItabStore } from '../stores/itab'

function mountPanel() {
  return mount(SearchBarPanel)
}

describe('SearchBarPanel', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('updates search settings for toggles and sliders', async () => {
    const store = useItabStore()
    store.settings.showSearch = true
    store.settings.searchHeight = 48
    store.settings.searchRadius = 25
    store.settings.searchOpacity = 0.7
    store.settings.searchHistory = false
    store.settings.autoTranslate = false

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

    expect(store.settings.showSearch).toBe(false)
    expect(store.settings.searchHistory).toBe(true)
    expect(store.settings.autoTranslate).toBe(true)
    expect(store.settings.searchHeight).toBe(64)
    expect(store.settings.searchRadius).toBe(12)
    expect(store.settings.searchOpacity).toBe(0.35)
  })

  it('resets search settings when the reset row is clicked', async () => {
    const store = useItabStore()
    store.settings.showSearch = false
    store.settings.searchHeight = 72
    store.settings.searchSuggestion = false

    const wrapper = mountPanel()

    const buttons = wrapper.findAll('button[type="button"]')
    await buttons[buttons.length - 1]!.trigger('click')

    expect(store.settings.showSearch).toBe(true)
    expect(store.settings.searchHeight).toBe(48)
    expect(store.settings.searchSuggestion).toBe(true)
  })

  it('toggles search suggestions from the panel action', async () => {
    const store = useItabStore()
    store.settings.searchSuggestion = false
    const wrapper = mountPanel()

    await wrapper.find('button.bg-blue-500').trigger('click')

    expect(store.settings.searchSuggestion).toBe(true)
  })
})
