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

  const undoLayout = vi.fn(() => true)
  const redoLayout = vi.fn(() => true)
  const openQuickSearch = vi.fn()
  const openDesktopManager = vi.fn()
  const isDesktopManagerOpen = ref(false)
  const TestComponent = defineComponent({
    setup() {
      useGlobalShortcuts({
        itabStore: mockStore,
        isSettingsModalOpen: isSettingsOpen,
        isAddModalOpen: isAddOpen,
        closeContextMenu,
        undoLayout,
        redoLayout,
        openQuickSearch,
        openDesktopManager,
        isDesktopManagerOpen,
      })
      return () => null
    },
  })

  beforeEach(() => {
    vi.clearAllMocks()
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

  it('reserves layout shortcuts for editing and leaves typing and composition alone', () => {
    const wrapper = mount(TestComponent)
    const input = document.createElement('input')
    document.body.append(input)
    const press = (key: string, extra: KeyboardEventInit = {}, target: EventTarget = window) =>
      target.dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, key, ctrlKey: true, ...extra }),
      )
    try {
      press('z')
      mockStore.isEditingHomepage = true
      press('z', {}, input)
      press('k', { shiftKey: true }, input)
      press('z', { isComposing: true })
      expect(undoLayout).not.toHaveBeenCalled()
      expect(openQuickSearch).not.toHaveBeenCalled()
      press('z')
      press('y')
      press('Z', { shiftKey: true })
      expect(undoLayout).toHaveBeenCalledTimes(1)
      expect(redoLayout).toHaveBeenCalledTimes(2)
      press('K', { ctrlKey: false, metaKey: true, shiftKey: true })
      expect(openQuickSearch).toHaveBeenCalledTimes(1)
      isSettingsOpen.value = true
      press('k', { shiftKey: true })
      expect(openQuickSearch).toHaveBeenCalledTimes(1)
    } finally {
      input.remove()
      wrapper.unmount()
    }
  })

  it('opens help outside inputs, respects locked layouts, and closes help before leaving edit mode', () => {
    const wrapper = mount(TestComponent)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '?' }))
    expect(openDesktopManager).toHaveBeenCalledTimes(1)
    mockStore.isEditingHomepage = true
    mockStore.layoutLocked = true
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true }))
    expect(undoLayout).not.toHaveBeenCalled()
    isDesktopManagerOpen.value = true
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(isDesktopManagerOpen.value).toBe(false)
    expect(mockStore.isEditingHomepage).toBe(true)
    wrapper.unmount()
  })
})
