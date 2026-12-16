import { websiteUrl } from '../data/websites'
import { computed, type ComputedRef, type Ref } from 'vue'
import type { DesktopLayout as Layout } from '../types/itab'
import type { AppLink, LayoutSize, TabId } from '../types/itab'
import { safeOpenUrl } from '../utils/url'

interface ContextMenuState {
  itemId: string
  x: number
  y: number
}

interface UseAppContextActionsOptions {
  activeTab: ComputedRef<TabId> | Ref<TabId>
  currentLayout: ComputedRef<Layout>
  contextMenu: Ref<ContextMenuState | null>
  isEditingHomepage: Ref<boolean>
  isSettingsModalOpen: Ref<boolean>
  getAppLink: (itemId: string) => AppLink | null
  getLayoutSize: (item: Layout[number]) => LayoutSize
  setItemSize: (tabId: TabId, itemId: string, size: LayoutSize) => void
  removeItem: (tabId: TabId, itemId: string) => void
  openEditModal: (link: AppLink) => void
  openAddModal: () => void
  openDesktopMenu: (event: MouseEvent) => void
  closeLayoutMenu: () => void
  switchOnlineWallpaper: () => void
  toggleSimpleMode: () => void
}

export function useAppContextActions(options: UseAppContextActionsOptions) {
  const activeLayoutSize = computed<LayoutSize>(() => {
    const item = options.currentLayout.value.find(
      (layoutItem) => layoutItem.i === options.contextMenu.value?.itemId,
    )
    return item ? options.getLayoutSize(item) : '1x1'
  })

  function handleSetLayoutSize(size: LayoutSize) {
    if (!options.contextMenu.value) return
    options.setItemSize(options.activeTab.value, options.contextMenu.value.itemId, size)
    options.closeLayoutMenu()
  }

  function handleOpenTab() {
    if (!options.contextMenu.value) return
    const link = options.getAppLink(options.contextMenu.value.itemId)
    if (link) {
      safeOpenUrl(websiteUrl(link), '_blank')
    }
    options.closeLayoutMenu()
  }

  function handleEditIcon() {
    if (!options.contextMenu.value) return
    const link = options.getAppLink(options.contextMenu.value.itemId)
    if (link) {
      options.openEditModal(link)
    }
    options.closeLayoutMenu()
  }

  function handleDeleteItem(itemId?: string) {
    const targetId = itemId || options.contextMenu.value?.itemId
    if (!targetId) return
    options.removeItem(options.activeTab.value, targetId)
    options.closeLayoutMenu()
  }

  function handleDesktopContextMenu(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) {
      return
    }
    event.preventDefault()
    options.openDesktopMenu(event)
  }

  function handleDesktopAddItem() {
    options.openAddModal()
    options.closeLayoutMenu()
  }

  function handleDesktopSwitchWallpaper() {
    options.switchOnlineWallpaper()
    options.closeLayoutMenu()
  }

  function handleDesktopToggleEdit() {
    options.isEditingHomepage.value = !options.isEditingHomepage.value
    options.closeLayoutMenu()
  }

  function handleDesktopToggleSimpleMode() {
    options.toggleSimpleMode()
    options.closeLayoutMenu()
  }

  function handleDesktopOpenSettings() {
    options.isSettingsModalOpen.value = true
    options.closeLayoutMenu()
  }

  return {
    activeLayoutSize,
    handleSetLayoutSize,
    handleOpenTab,
    handleEditIcon,
    handleDeleteItem,
    handleDesktopContextMenu,
    handleDesktopAddItem,
    handleDesktopSwitchWallpaper,
    handleDesktopToggleEdit,
    handleDesktopToggleSimpleMode,
    handleDesktopOpenSettings,
  }
}
