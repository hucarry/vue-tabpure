import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Layout } from 'grid-layout-plus'
import type { AppLink, LayoutSize, TabId, WidgetId } from '../types/itab'
import { layoutSizeMap } from '../constants/itab'
import { generateLayout } from '../utils/layout'
import { loadLinksByTab, saveLinksByTab } from '../utils/linkStorage'
import { loadWidgetsByTab, saveWidgetsByTab } from '../utils/widgetStorage'
import { getWidgetLayoutDefinition } from '../widgets/registry'

export const useItabStore = defineStore('itab', () => {
  const activeTab = ref<TabId>('office')
  const isEditingHomepage = ref(false)
  const widgetsByTab = ref<Record<TabId, WidgetId[]>>(loadWidgetsByTab())

  const layouts = ref<Record<TabId, Layout>>({
    office: [],
    search: [],
    favorite: [],
    games: [],
    shopping: [],
    code: [],
    cloud: [],
    school: [],
  })

  const currentCols = ref(12)
  const linksByTab = ref(loadLinksByTab())

  function getWidgetLayouts(tabId: TabId) {
    return widgetsByTab.value[tabId]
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
      })
    ) as Record<TabId, Layout>
  }

  function setItemSize(tabId: TabId, itemId: string, size: LayoutSize) {
    const targetSize = layoutSizeMap[size]
    if (layouts.value[tabId]) {
      layouts.value[tabId] = layouts.value[tabId].map((item) =>
        item.i === itemId ? { ...item, ...targetSize } : item
      )
    }
  }

  function updateLayout(tabId: TabId, newLayout: Layout) {
    layouts.value[tabId] = newLayout
  }

  function removeItem(tabId: TabId, itemId: string) {
    if (itemId.startsWith('component:')) {
      widgetsByTab.value[tabId] = widgetsByTab.value[tabId].filter((widgetId) => widgetId !== itemId)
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
      getWidgetLayouts(tabId)
    )
  }

  function addWidgetToTab(tabId: TabId, widgetId: WidgetId) {
    const instanceId = `${widgetId}#${Date.now()}`
    widgetsByTab.value[tabId] = [...widgetsByTab.value[tabId], instanceId as WidgetId]
    saveWidgetsByTab(widgetsByTab.value)

    layouts.value[tabId] = generateLayout(
      linksByTab.value[tabId] || [],
      currentCols.value,
      getWidgetLayouts(tabId),
      layouts.value[tabId]
    )
  }

  function updateLinkInTab(
    tabId: TabId,
    linkId: string,
    updatedFields: { label: string; url?: string; iconText?: string; symbol?: string; image?: string; imageBgColor?: string }
  ) {
    if (linksByTab.value[tabId]) {
      linksByTab.value[tabId] = linksByTab.value[tabId].map((l) => {
        if (l.id === linkId) {
          return {
            ...l,
            label: updatedFields.label,
            url: updatedFields.url,
            iconText: updatedFields.iconText,
            symbol: updatedFields.symbol,
            image: updatedFields.image,
            imageBgColor: updatedFields.imageBgColor,
          }
        }
        return l
      })
      saveLinksByTab(linksByTab.value)
    }
  }

  function addLinkToTab(tabId: TabId, link: { label: string; url?: string; iconText?: string; symbol?: string; image?: string; imageBgColor?: string }) {
    // Generate a unique ID
    const newId = `custom_${Date.now()}`
    
    // Create AppLink object
    const newLink = {
      id: newId,
      label: link.label,
      url: link.url,
      iconText: link.iconText,
      symbol: link.symbol,
      image: link.image,
      className: 'icon-image',
      imageBgColor: link.imageBgColor ?? 'rgba(59, 130, 246, 0.4)'
    }

    // Dynamic import appLinksByTab update:
    // To make sure appLinksByTab persists, we should store custom items in LocalStorage too.
    // However, as a quick approach for now, we add it to the active memory array:
    if (!linksByTab.value[tabId]) {
      linksByTab.value[tabId] = []
    }

    // Insert before 'add' button if it exists
    const addIndex = linksByTab.value[tabId].findIndex(l => l.id === 'add')
    if (addIndex !== -1) {
      linksByTab.value[tabId].splice(addIndex, 0, newLink)
    } else {
      linksByTab.value[tabId].push(newLink)
    }
    saveLinksByTab(linksByTab.value)

    // Now append to layout
    if (layouts.value[tabId]) {
      const updatedList = linksByTab.value[tabId]
      layouts.value[tabId] = generateLayout(
        updatedList,
        currentCols.value,
        getWidgetLayouts(tabId),
        layouts.value[tabId]
      )
    }
  }

  return {
    activeTab,
    isEditingHomepage,
    widgetsByTab,
    layouts,
    linksByTab,
    updateLayoutCols,
    setItemSize,
    updateLayout,
    removeItem,
    addWidgetToTab,
    updateLinkInTab,
    addLinkToTab,
  }
})
