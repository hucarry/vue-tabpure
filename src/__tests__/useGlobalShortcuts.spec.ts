import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import { useGlobalShortcuts } from '../composables/useGlobalShortcuts'
import type { TabId } from '../types/itab'

describe('useGlobalShortcuts', () => {
  let isSettingsOpen: { value: boolean }
  let isAddOpen: { value: boolean }
  let mockStore: any
  let closeContextMenu: any

  const TestComponent = defineComponent({
    setup() {
      useGlobalShortcuts({
        itabStore: mockStore,
        isSettingsModalOpen: isSettingsOpen,
        isAddModalOpen: isAddOpen,
        closeContextMenu,
      })
      return () => null
    },
  })

  beforeEach(() => {
    isSettingsOpen = ref(false)
    isAddOpen = ref(false)
    closeContextMenu = vi.fn()
    mockStore = {
      isEditingHomepage: false,
      activeTab: 'office' as TabId,
      sidebarNavItems: [
        { id: 'office', icon: 'work', label: '办公' },
        { id: 'search', icon: 'search', label: '搜索' },
        { id: 'favorite', icon: 'star', label: '收藏' },
      ],
    }
  })

  it('closes settings modal on Escape', () => {
    isSettingsOpen.value = true
    const wrapper = mount(TestComponent)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(isSettingsOpen.value).toBe(false)
    wrapper.unmount()
  })

  it('closes add modal on Escape', () => {
    isAddOpen.value = true
    const wrapper = mount(TestComponent)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(isAddOpen.value).toBe(false)
    wrapper.unmount()
  })

  it('switches tab on Alt + 2', () => {
    const wrapper = mount(TestComponent)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', altKey: true }))
    expect(mockStore.activeTab).toBe('search')
    wrapper.unmount()
  })
})
