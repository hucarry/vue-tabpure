import { useEventListener } from '@vueuse/core'
import type { useItabStore } from '../stores/itab'

export interface GlobalShortcutsOptions {
  itabStore: ReturnType<typeof useItabStore>
  isSettingsModalOpen: { value: boolean }
  isAddModalOpen: { value: boolean }
  closeContextMenu?: () => void
  isQuickSearchOpen?: { value: boolean }
  openQuickSearch?: () => void
  isDesktopManagerOpen?: { value: boolean }
  openDesktopManager?: () => void
  undoLayout?: () => boolean
  redoLayout?: () => boolean
}

export function useGlobalShortcuts(options: GlobalShortcutsOptions) {
  const {
    itabStore,
    isSettingsModalOpen,
    isAddModalOpen,
    closeContextMenu,
    isQuickSearchOpen,
    openQuickSearch,
    isDesktopManagerOpen,
    openDesktopManager,
    undoLayout,
    redoLayout,
  } = options

  useEventListener(window, 'keydown', (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return
    const target = event.target as HTMLElement | null
    const isInputActive =
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)

    // 1. Esc: Close open modals, context menu, or exit editing
    if (event.key === 'Escape') {
      if (isDesktopManagerOpen?.value) {
        isDesktopManagerOpen.value = false
        return
      }
      if (isQuickSearchOpen?.value) {
        isQuickSearchOpen.value = false
        return
      }
      if (isSettingsModalOpen.value) {
        isSettingsModalOpen.value = false
        return
      }
      if (isAddModalOpen.value) {
        isAddModalOpen.value = false
        return
      }
      if (closeContextMenu) {
        closeContextMenu()
      }
      if (itabStore.isEditingHomepage) {
        itabStore.isEditingHomepage = false
      }
      return
    }

    if (
      isSettingsModalOpen.value ||
      isAddModalOpen.value ||
      isQuickSearchOpen?.value ||
      isDesktopManagerOpen?.value
    )
      return

    if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
    if (
      openDesktopManager &&
      !isInputActive &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      event.key === '?'
    ) {
      event.preventDefault()
      closeContextMenu?.()
      openDesktopManager()
      return
    }
    const command = event.ctrlKey || event.metaKey
    if (
      openQuickSearch &&
      command &&
      !event.altKey &&
      !isInputActive &&
      event.shiftKey &&
      event.key.toLowerCase() === 'k'
    ) {
      event.preventDefault()
      closeContextMenu?.()
      openQuickSearch()
      return
    }

    if (
      command &&
      !event.altKey &&
      !isInputActive &&
      itabStore.isEditingHomepage &&
      !itabStore.layoutLocked &&
      (event.key.toLowerCase() === 'z' || (!event.shiftKey && event.key.toLowerCase() === 'y'))
    ) {
      event.preventDefault()
      if (event.key.toLowerCase() === 'y' || event.shiftKey) redoLayout?.()
      else undoLayout?.()
      return
    }

    // 2. Alt + 1 ~ 8: Switch tabs
    if (!isInputActive && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      const num = parseInt(event.key, 10)
      if (num >= 1 && num <= 8) {
        const item = itabStore.sidebarNavItems[num - 1]
        if (item) {
          event.preventDefault()
          itabStore.activeTab = item.id
          return
        }
      }
    }

    // 3. Ctrl/Cmd + K or '/' when not typing: Focus search input
    const isCtrlOrCmdK =
      command && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k'
    const isSlash = event.key === '/' && !isInputActive

    if (isCtrlOrCmdK || isSlash) {
      event.preventDefault()
      const searchInput = document.querySelector<HTMLInputElement>('.search-input')
      if (searchInput) {
        searchInput.focus()
        searchInput.select()
      }
    }
  })
}
