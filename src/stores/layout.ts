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
import { saveLinksByTab } from '../utils/linkStorage'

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
    saveLayoutsByTab(layouts.value)
  }

  function setItemSize(tabId: TabId, itemId: string, size: LayoutSize) {
    const targetSize = layoutSizeMap[size]
    if (layouts.value[tabId]) {
      layouts.value[tabId] = layouts.value[tabId].map((item) =>
        item.i === itemId ? { ...item, ...targetSize } : item,
      )
      saveLayoutsByTab(layouts.value)
    }
  }

  function updateLayout(tabId: TabId, newLayout: Layout) {
    layouts.value[tabId] = newLayout
    saveLayoutsByTab(layouts.value)
  }

  function removeItem(tabId: TabId, itemId: string) {
    const preservedLayout = (layouts.value[tabId] ?? []).filter((item) => item.i !== itemId)

    if (itemId.startsWith('component:')) {
      widgetsByTab.value[tabId] = (widgetsByTab.value[tabId] ?? []).filter(
        (widgetId) => widgetId !== itemId,
      )
      saveWidgetsByTab(widgetsByTab.value)
    }
    if (itemId.startsWith('app:')) {
      const appId = itemId.replace('app:', '')
      if (linksByTab.value[tabId]) {
        linksByTab.value[tabId] = linksByTab.value[tabId].filter((link) => link.id !== appId)
        saveLinksByTab(linksByTab.value)
      }
    }
    // Regenerate layout to repack all remaining items and place 'add' button at the end
    layouts.value[tabId] = generateLayout(
      linksByTab.value[tabId] || [],
      currentCols.value,
      getWidgetLayouts(tabId),
      preservedLayout,
    )
    saveLayoutsByTab(layouts.value)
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
    saveLayoutsByTab(layouts.value)
  }

  function initializeCustomTab(tabId: TabId, initialLinks: any[]) {
    widgetsByTab.value[tabId] = []
    saveWidgetsByTab(widgetsByTab.value)

    layouts.value[tabId] = generateLayout(initialLinks, currentCols.value)
    saveLayoutsByTab(layouts.value)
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
    removeItem,
    addWidgetToTab,
    initializeCustomTab,
  }
})
