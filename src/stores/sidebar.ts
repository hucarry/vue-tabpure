import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { NavItem, TabId } from '../types/itab'
import { navItems } from '../data/itab'

export const useSidebarStore = defineStore('itab-sidebar', () => {
  const sidebarNavStorageKey = 'itab-sidebar-nav-items'

  function loadSidebarNavItems(): NavItem[] {
    try {
      const raw = localStorage.getItem(sidebarNavStorageKey)
      if (!raw) {
        return navItems.map((item) => ({ ...item }))
      }

      const savedItems = JSON.parse(raw) as Partial<NavItem>[]
      const validItems = savedItems
        .filter((item): item is NavItem =>
          Boolean(
            item &&
            (navItems.some((defaultItem) => defaultItem.id === item.id) ||
              (typeof item.id === 'string' && item.id.startsWith('custom:'))) &&
            typeof item.icon === 'string' &&
            typeof item.label === 'string',
          ),
        )
        .map((item) => ({
          id: item.id,
          icon:
            item.icon.trim() ||
            navItems.find((defaultItem) => defaultItem.id === item.id)?.icon ||
            'apps',
          label:
            item.label.trim() ||
            navItems.find((defaultItem) => defaultItem.id === item.id)?.label ||
            item.id,
        }))

      return validItems.length > 0 ? validItems : navItems.map((item) => ({ ...item }))
    } catch {
      return navItems.map((item) => ({ ...item }))
    }
  }

  const sidebarNavItems = ref<NavItem[]>(loadSidebarNavItems())

  function saveSidebarNavItems() {
    localStorage.setItem(sidebarNavStorageKey, JSON.stringify(sidebarNavItems.value))
  }

  // 声明式自动持久化
  watch(
    sidebarNavItems,
    () => {
      saveSidebarNavItems()
    },
    { deep: true },
  )

  function updateSidebarNavItem(tabId: TabId, fields: { icon: string; label: string }) {
    sidebarNavItems.value = sidebarNavItems.value.map((item) =>
      item.id === tabId
        ? {
            ...item,
            icon: fields.icon.trim() || item.icon,
            label: fields.label.trim() || item.label,
          }
        : item,
    )
  }

  function deleteSidebarNavItem(tabId: TabId) {
    if (sidebarNavItems.value.length <= 1) {
      return
    }
    sidebarNavItems.value = sidebarNavItems.value.filter((item) => item.id !== tabId)
  }

  function addSidebarNavItem(tabId: TabId) {
    if (sidebarNavItems.value.some((item) => item.id === tabId)) {
      return
    }

    const defaultItem = navItems.find((item) => item.id === tabId)
    if (!defaultItem) {
      return
    }

    sidebarNavItems.value = [...sidebarNavItems.value, { ...defaultItem }]
    saveSidebarNavItems()
  }

  // 供给聚合层调用的基础添加
  function createSidebarNavItemRaw(tabId: TabId, icon: string, label: string) {
    sidebarNavItems.value = [...sidebarNavItems.value, { id: tabId, icon, label }]
    saveSidebarNavItems()
  }

  return {
    sidebarNavItems,
    updateSidebarNavItem,
    deleteSidebarNavItem,
    addSidebarNavItem,
    createSidebarNavItemRaw,
  }
})
