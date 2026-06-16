import { defineStore, storeToRefs } from 'pinia'
import { ref, watch } from 'vue'
import type { Layout } from 'grid-layout-plus'
import type { LayoutSize, TabId, WidgetId } from '../types/itab'
import { layoutSizeMap } from '../constants/itab'
import { generateLayout } from '../utils/layout'
import { loadLayoutsByTab, saveLayoutsByTab } from '../utils/layoutStorage'
import { loadWidgetsByTab, saveWidgetsByTab } from '../utils/widgetStorage'
import { getWidgetLayoutDefinition } from '../widgets/registry'
import { useLinkStore } from './links'

export const useLayoutStore = defineStore('itab-layout', () => {
  const linkStore = useLinkStore()
  const { linksByTab } = storeToRefs(linkStore)

  const activeTab = ref<TabId>('office')
  const isEditingHomepage = ref(false)
  const widgetsByTab = ref<Record<TabId, WidgetId[]>>(loadWidgetsByTab())

  const defaultLayouts = {
    office: [],
    search: [],
    favorite: [],
    games: [],
    shopping: [],
    code: [],
    cloud: [],
    school: [],
  } as Record<TabId, Layout>
  const layouts = ref<Record<TabId, Layout>>(loadLayoutsByTab(defaultLayouts))

  const currentCols = ref(12)

  // 声明式深度监听：统一布局变化自动持久化，消除 Actions 内部手动 save 调用
  watch(
    layouts,
    (newLayouts) => {
      saveLayoutsByTab(newLayouts)
    },
    { deep: true },
  )

  function getWidgetLayouts(tabId: TabId) {
    return (widgetsByTab.value[tabId] ?? [])
      .map((widgetId) => getWidgetLayoutDefinition(widgetId))
      .filter((widget): widget is NonNullable<typeof widget> => Boolean(widget))
  }

  function updateLayoutCols(colNum: number) {
    currentCols.value = colNum
    layouts.value = Object.fromEntries(
      Object.entries(linksByTab.value).map(([tabId, links]) => {
        const typedTabId = tabId as TabId
        return [
          typedTabId,
          generateLayout(links, colNum, getWidgetLayouts(typedTabId), layouts.value[typedTabId]),
        ]
      }),
    ) as Record<TabId, Layout>
  }

  function setItemSize(tabId: TabId, itemId: string, size: LayoutSize) {
    const targetSize = layoutSizeMap[size]
    if (layouts.value[tabId]) {
      layouts.value[tabId] = layouts.value[tabId].map((item) =>
        item.i === itemId ? { ...item, ...targetSize } : item,
      )
    }
  }

  function updateLayout(tabId: TabId, newLayout: Layout) {
    layouts.value[tabId] = newLayout
  }

  function repackLayout(tabId: TabId) {
    const currentLayout = layouts.value[tabId] ?? []
    layouts.value[tabId] = generateLayout(
      linksByTab.value[tabId] || [],
      currentCols.value,
      getWidgetLayouts(tabId),
      currentLayout,
    )
  }

  function removeItem(tabId: TabId, itemId: string) {
    // 1. 如果是 Widget 实例，从 widgetsByTab 状态中清理并保存
    if (itemId.startsWith('component:')) {
      widgetsByTab.value[tabId] = (widgetsByTab.value[tabId] ?? []).filter(
        (widgetId) => widgetId !== itemId,
      )
      saveWidgetsByTab(widgetsByTab.value)
    }

    // 2. 从已有布局中剔除该磁贴并重新进行排版
    const preservedLayout = (layouts.value[tabId] ?? []).filter((item) => item.i !== itemId)
    layouts.value[tabId] = generateLayout(
      linksByTab.value[tabId] || [],
      currentCols.value,
      getWidgetLayouts(tabId),
      preservedLayout,
    )
  }

  function addWidgetToTab(tabId: TabId, widgetId: WidgetId) {
    const instanceId = `${widgetId}#${Date.now()}`
    widgetsByTab.value[tabId] = [...(widgetsByTab.value[tabId] ?? []), instanceId as WidgetId]
    saveWidgetsByTab(widgetsByTab.value)

    layouts.value[tabId] = generateLayout(
      linksByTab.value[tabId] || [],
      currentCols.value,
      getWidgetLayouts(tabId),
      layouts.value[tabId],
    )
  }

  function initializeCustomTab(tabId: TabId, initialLinks: any[]) {
    widgetsByTab.value[tabId] = []
    saveWidgetsByTab(widgetsByTab.value)

    layouts.value[tabId] = generateLayout(initialLinks, currentCols.value)
  }

  return {
    activeTab,
    isEditingHomepage,
    widgetsByTab,
    layouts,
    currentCols,
    getWidgetLayouts,
    updateLayoutCols,
    setItemSize,
    updateLayout,
    repackLayout,
    removeItem,
    addWidgetToTab,
    initializeCustomTab,
  }
})
