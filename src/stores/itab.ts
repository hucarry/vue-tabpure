import { defineStore, storeToRefs } from 'pinia'
import { useSettingsStore } from './settings'
import { useSidebarStore } from './sidebar'
import { useLinkStore } from './links'
import { useLayoutStore } from './layout'
import type { TabId } from '../types/itab'

export const useItabStore = defineStore('itab', () => {
  const settingsStore = useSettingsStore()
  const sidebarStore = useSidebarStore()
  const linkStore = useLinkStore()
  const layoutStore = useLayoutStore()

  // 使用 storeToRefs 解构出原始 Ref 引用，完美保留 Vue/Pinia 的响应式和双向绑定特性
  const { settings } = storeToRefs(settingsStore)
  const { sidebarNavItems } = storeToRefs(sidebarStore)
  const { linksByTab } = storeToRefs(linkStore)
  const { activeTab, isEditingHomepage, widgetsByTab, layouts } = storeToRefs(layoutStore)

  return {
    // 原始响应式 Refs 导出
    settings,
    sidebarNavItems,
    linksByTab,
    activeTab,
    isEditingHomepage,
    widgetsByTab,
    layouts,

    // Settings Actions
    resetSettings: settingsStore.resetSettings,
    resetIconSettings: settingsStore.resetIconSettings,
    resetConfigSettings: settingsStore.resetConfigSettings,

    // Sidebar Actions
    updateSidebarNavItem: sidebarStore.updateSidebarNavItem,
    addSidebarNavItem: sidebarStore.addSidebarNavItem,
    
    // 联合 Action: 覆写删除导航逻辑以联动 activeTab 状态
    deleteSidebarNavItem(tabId: TabId) {
      sidebarStore.deleteSidebarNavItem(tabId)
      if (activeTab.value === tabId) {
        activeTab.value = sidebarStore.sidebarNavItems[0]?.id || 'office'
      }
    },
    
    // 联合 Action: 覆写新建 Tab 分类逻辑，联动 links, widgets, layout 状态
    createSidebarNavItem(fields: { icon: string; label: string }) {
      const label = fields.label.trim() || '常用'
      const icon = fields.icon.trim() || 'favorite'
      const tabId = `custom:${Date.now()}` as TabId

      sidebarStore.createSidebarNavItemRaw(tabId, icon, label)
      linkStore.initializeCustomTab(tabId)
      layoutStore.initializeCustomTab(tabId, linksByTab.value[tabId] || [])
      activeTab.value = tabId
    },

    // Link Actions
    updateLinkInTab: linkStore.updateLinkInTab,
    addLinkToTab(tabId: TabId, link: any) {
      linkStore.addLinkToTab(tabId, link)
      layoutStore.repackLayout(tabId)
    },

    // Layout Actions
    updateLayoutCols: layoutStore.updateLayoutCols,
    setItemSize: layoutStore.setItemSize,
    updateLayout: layoutStore.updateLayout,
    removeItem(tabId: TabId, itemId: string) {
      if (itemId.startsWith('app:')) {
        const appId = itemId.replace('app:', '')
        linkStore.removeLinkFromTab(tabId, appId)
      }
      layoutStore.removeItem(tabId, itemId)
    },
    addWidgetToTab: layoutStore.addWidgetToTab,
  }
})
