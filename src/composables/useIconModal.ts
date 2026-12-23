import { computed, shallowRef } from 'vue'
import { tabDisplayNames } from '../constants/itab'
import type { AppLink, TabId } from '../types/itab'

export type AddIconModalTab = 'widget' | 'nav' | 'custom'

export type LinkPayload = {
  label: string
  url?: string
  iconText?: string
  symbol?: string
  image?: string
  imageBgColor?: string
  imageFit?: AppLink['imageFit']
}

interface IconModalStore {
  activeTab: TabId
  sidebarNavItems: Array<{ id: TabId; label: string }>
  addLinkToTab(tabId: TabId, link: LinkPayload): void
  updateLinkInTab(tabId: TabId, linkId: string, updatedFields: LinkPayload): void
}

export function useIconModal(store: IconModalStore) {
  const isAddModalOpen = shallowRef(false)
  const editingLink = shallowRef<AppLink | null>(null)
  const initialModalTab = shallowRef<AddIconModalTab>('widget')

  const activeTabChineseName = computed(() => {
    const matched = store.sidebarNavItems.find((item) => item.id === store.activeTab)
    return matched ? matched.label : tabDisplayNames[store.activeTab] || store.activeTab
  })

  function openAddModal(tab: AddIconModalTab = 'widget') {
    if (typeof window !== 'undefined' && window.innerWidth <= 720) return
    editingLink.value = null
    initialModalTab.value = tab
    isAddModalOpen.value = true
  }

  function openEditModal(link: AppLink) {
    editingLink.value = link
    isAddModalOpen.value = true
  }

  function closeModal() {
    isAddModalOpen.value = false
    editingLink.value = null
  }

  function handleAddLink(payload: LinkPayload, keepOpen = false) {
    store.addLinkToTab(store.activeTab, payload)
    if (!keepOpen) closeModal()
  }

  function handleUpdateLink(payload: LinkPayload & { id: string }) {
    store.updateLinkInTab(store.activeTab, payload.id, payload)
    closeModal()
  }

  return {
    isAddModalOpen,
    activeTabChineseName,
    editingLink,
    initialModalTab,
    openAddModal,
    openEditModal,
    closeModal,
    handleAddLink,
    handleUpdateLink,
  }
}
