import { onMounted, onUnmounted } from 'vue'
import type { useItabStore } from '../stores/itab'

export interface GlobalShortcutsOptions {
  itabStore: ReturnType<typeof useItabStore>
  isSettingsModalOpen: { value: boolean }
  isAddModalOpen: { value: boolean }
  closeContextMenu?: () => void
}

export function useGlobalShortcuts(options: GlobalShortcutsOptions) {
  const { itabStore, isSettingsModalOpen, isAddModalOpen, closeContextMenu } = options

  function handleKeydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null
    const isInputActive =
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable)

    // 1. Esc: Close open modals, context menu, or exit editing
    if (event.key === 'Escape') {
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

    // 2. Alt + 1 ~ 8: Switch tabs
    if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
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
    const isCtrlOrCmdK = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'
    const isSlash = event.key === '/' && !isInputActive

    if (isCtrlOrCmdK || isSlash) {
      event.preventDefault()
      const searchInput = document.querySelector<HTMLInputElement>('.search-input')
      if (searchInput) {
        searchInput.focus()
        searchInput.select()
      }
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', handleKeydown)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeydown)
  })
}
