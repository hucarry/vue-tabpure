import { desktopActions } from './desktopActions'
import { defineStore, storeToRefs } from 'pinia'
import { useSettingsStore } from './settings'
import { useSidebarStore } from './sidebar'
import { useLinkStore } from './links'
import { useLayoutStore } from './layout'
import type { AppLink, TabId, WidgetId } from '../types/itab'
import { navItems } from '../data/itab'
import { saveWidgetsByTab } from '../utils/widgetStorage'
import { createUniqueId } from '../utils/id'
import type { Layout } from 'grid-layout-plus'

export const useItabStore = defineStore('itab', () => {
  const settingsStore = useSettingsStore()
  const sidebarStore = useSidebarStore()
  const linkStore = useLinkStore()
  const layoutStore = useLayoutStore()

  // 使用 storeToRefs 解构出原始 Ref 引用，完美保留 Vue/Pinia 的响应式和双向绑定特性
  const { settings } = storeToRefs(settingsStore)
  const { sidebarNavItems } = storeToRefs(sidebarStore)
  const { linksByTab } = storeToRefs(linkStore)
  const { activeTab, isEditingHomepage, widgetsByTab, layouts, removedWidgets } =
    storeToRefs(layoutStore)

  return {
    // 原始响应式 Refs 导出
    settings,
    sidebarNavItems,
    linksByTab,
    activeTab,
    isEditingHomepage,
    removedWidgets,
    widgetsByTab,
    layouts,

    // Settings Actions
    resetSettings: settingsStore.resetSettings,
    resetIconSettings: settingsStore.resetIconSettings,
    resetSearchBarSettings: settingsStore.resetSearchBarSettings,
    resetConfigSettings: settingsStore.resetConfigSettings,

    // Sidebar Actions
    updateSidebarNavItem: sidebarStore.updateSidebarNavItem,
    addSidebarNavItem: sidebarStore.addSidebarNavItem,

    // 联合 Action: 覆写删除导航逻辑以联动 activeTab 状态
    deleteSidebarNavItem(tabId: TabId) {
      if (sidebarNavItems.value.length <= 1 || !sidebarNavItems.value.some((n) => n.id === tabId))
        return
      sidebarStore.deleteSidebarNavItem(tabId)
      if (tabId.startsWith('custom:')) {
        delete linksByTab.value[tabId]
        layoutStore.forgetTab(tabId)
      } else {
        linkStore.initializeCustomTab(tabId)
        layoutStore.initializeCustomTab(tabId, linksByTab.value[tabId] ?? [])
      }
      if (activeTab.value === tabId) {
        activeTab.value = sidebarStore.sidebarNavItems[0]?.id || 'office'
      }
    },

    // 联合 Action: 覆写新建 Tab 分类逻辑，联动 links, widgets, layout 状态
    createSidebarNavItem(fields: { icon: string; label: string }) {
      const label = fields.label.trim() || '常用'
      const icon = fields.icon.trim() || 'favorite'
      const tabId = `custom:${createUniqueId('tab')}` as TabId

      sidebarStore.createSidebarNavItemRaw(tabId, icon, label)
      linkStore.initializeCustomTab(tabId)
      layoutStore.initializeCustomTab(tabId, linksByTab.value[tabId] || [])
      activeTab.value = tabId
    },

    ...desktopActions(linkStore, layoutStore, sidebarStore),
    // Link Actions
    updateLinkInTab: linkStore.updateLinkInTab,
    addLinkToTab(
      tabId: TabId,
      link: Pick<AppLink, 'label'> &
        Partial<
          Pick<AppLink, 'url' | 'iconText' | 'symbol' | 'image' | 'imageBgColor' | 'imageFit'>
        >,
    ) {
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
    resetAllIconsAndWidgets() {
      sidebarStore.sidebarNavItems = navItems.map((item) => ({ ...item }))

      const defaultTabs: TabId[] = [
        'office',
        'search',
        'favorite',
        'games',
        'shopping',
        'code',
        'cloud',
        'school',
      ]
      const cleanedLinks = {} as Record<TabId, AppLink[]>
      defaultTabs.forEach((tabId) => {
        cleanedLinks[tabId] = [
          { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
        ]
      })
      linkStore.linksByTab = cleanedLinks

      layoutStore.resetAllLayoutsAndWidgets(defaultTabs)
    },
    clearAllChannelsAndLayouts() {
      sidebarStore.sidebarNavItems = []
      activeTab.value = '' as TabId
      linkStore.linksByTab = {} as Record<TabId, AppLink[]>
      widgetsByTab.value = {} as Record<TabId, WidgetId[]>
      saveWidgetsByTab(widgetsByTab.value)
      layouts.value = {} as Record<TabId, Layout>
    },
    resetSelectedTabs(tabIds: TabId[], actions: Record<TabId, 'clear' | 'delete'>) {
      const tabsToDelete = tabIds.filter((id) => actions[id] === 'delete')
      const tabsToClear = tabIds.filter((id) => actions[id] === 'clear')

      if (tabsToDelete.length > 0) {
        const remainingItems = sidebarStore.sidebarNavItems.filter(
          (item) => !tabsToDelete.includes(item.id),
        )
        if (remainingItems.length > 0) {
          sidebarStore.sidebarNavItems = remainingItems
          const nextActiveTab = remainingItems[0]?.id ?? 'office'
          if (tabsToDelete.includes(activeTab.value)) {
            activeTab.value = nextActiveTab
          }
        } else {
          const keepId = sidebarStore.sidebarNavItems[0]?.id ?? 'office'
          sidebarStore.sidebarNavItems = sidebarStore.sidebarNavItems.filter(
            (item) => item.id === keepId,
          )
          if (tabsToDelete.includes(activeTab.value)) {
            activeTab.value = keepId
          }
          tabsToClear.push(keepId)
        }
      }

      const allResetTabs = Array.from(new Set([...tabsToClear, ...tabsToDelete]))
      allResetTabs.forEach((tabId) => {
        linkStore.linksByTab[tabId] = [
          { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
        ]
        widgetsByTab.value[tabId] = []
      })
      saveWidgetsByTab(widgetsByTab.value)

      allResetTabs.forEach((tabId) => {
        if (tabId.startsWith('custom:') && !sidebarNavItems.value.some((n) => n.id === tabId)) {
          delete linksByTab.value[tabId]
          layoutStore.forgetTab(tabId)
          return
        }
        layoutStore.repackLayout(tabId)
      })
    },
  }
})
