import { loadLayoutRecoveryPoints, type LayoutRecoveryPoint } from '../utils/layoutRecovery'
import { useWidgetPreferencesStore } from './widgetPreferences'
import { createAddLink } from '../data/itab'
import { persistShared } from '../utils/storageCoordinator'
import { defineStore, storeToRefs } from 'pinia'
import { ref, watch } from 'vue'
import type { DesktopLayout as Layout } from '../types/itab'
import type { AppLink, LayoutSize, TabId, WidgetId } from '../types/itab'
import { compactLayoutFlow, generateLayout } from '../utils/layout'
import { saveLayoutsByTab } from '../utils/layoutStorage'
import { loadWidgetsByTab, widgetsStorageKey } from '../utils/widgetStorage'
import { getJsonStorage, setJsonStorage } from '../utils/storageAdapter'
import {
  widgetDefinitionsById,
  getWidgetDefinitionId,
  getWidgetLayoutDefinition,
  isArchivableWidget,
} from '../widgets/registry'
import { useSidebarStore } from './sidebar'
import { useLinkStore } from './links'
import {
  createResponsiveLayoutController,
  loadResponsiveLayouts,
  type ResponsiveLayoutsByTab,
} from './layoutResponsive'
import { createLayoutRecoveryActions } from './layoutRecoveryActions'
import { createWidgetMembershipController } from './widgetMembership'

const responsiveLayoutsStorageKey = 'itab-layouts-by-tab-responsive'

export const useLayoutStore = defineStore('itab-layout', () => {
  const widgetPreferences = useWidgetPreferencesStore()
  const { experimentalEnabled } = storeToRefs(widgetPreferences)
  const linkStore = useLinkStore()
  const { linksByTab } = storeToRefs(linkStore)

  const sidebar = useSidebarStore()
  const activeTab = ref<TabId>(sidebar.sidebarNavItems[0]?.id ?? 'office')
  watch(
    () => sidebar.sidebarNavItems.map((n) => n.id),
    (ids, previous) => {
      // Sidebar and layout storage events may arrive in either order.
      for (const id of previous) {
        if (id.startsWith('custom:') && !ids.includes(id)) {
          delete layouts.value[id]
          delete responsiveLayouts.value[id]
        }
      }
      if (ids[0] && !ids.includes(activeTab.value)) activeTab.value = ids[0]
    },
  )
  const freeKey = 'itab-layout-free'
  const readFree = () => getJsonStorage<unknown>(freeKey, false) === true
  const freeLayout = ref(readFree())
  persistShared(freeKey, freeLayout, readFree)
  const lockedKey = 'itab-layout-locked'
  const recoveryKey = 'itab-layout-recovery-points'
  const readLocked = () => getJsonStorage<unknown>(lockedKey, false) === true
  const layoutLocked = ref(readLocked())
  persistShared(lockedKey, layoutLocked, readLocked)
  const readPoints = () => loadLayoutRecoveryPoints(getJsonStorage<unknown>(recoveryKey, []))
  const layoutRecoveryPoints = ref<LayoutRecoveryPoint[]>(readPoints())
  persistShared(recoveryKey, layoutRecoveryPoints, readPoints)
  const isEditingHomepage = ref(false)
  const widgetsByTab = ref<Record<TabId, WidgetId[]>>(loadWidgetsByTab())

  const saveWidgets = persistShared(widgetsStorageKey, widgetsByTab, loadWidgetsByTab)
  const archiveKey = 'itab-removed-organizers'
  function loadArchive(): WidgetId[] {
    const archived = getJsonStorage<unknown>(archiveKey, [])
    if (!Array.isArray(archived)) return []
    const active = new Set(Object.values(widgetsByTab.value).flat().filter(isArchivableWidget))
    return [...new Set(archived.filter(isArchivableWidget))].filter((id) => !active.has(id))
  }
  const removedWidgets = ref(loadArchive())
  persistShared(archiveKey, removedWidgets, loadArchive)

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

  // 1. 底层支持的多分辨率响应式隔离存储
  const responsiveLayouts = ref<ResponsiveLayoutsByTab>({} as ResponsiveLayoutsByTab)

  // 2. 暴露给外部、符合老接口的当前分辨率一维布局
  const layouts = ref<Record<TabId, Layout>>({ ...defaultLayouts })

  // 初始化响应式隔离和对外一维布局
  const tabIds = () => [
    ...new Set([
      ...(Object.keys(defaultLayouts) as TabId[]),
      ...sidebar.sidebarNavItems.map((n) => n.id),
    ]),
  ]
  Object.assign(
    responsiveLayouts.value,
    loadResponsiveLayouts(tabIds(), defaultLayouts, getJsonStorage),
  )
  tabIds().forEach((tabId) => {
    layouts.value[tabId] = responsiveLayouts.value[tabId]?.[12] || []
  })

  const currentCols = ref<12 | 8 | 6 | 4 | 3>(12)
  const responsive = createResponsiveLayoutController({
    layouts,
    responsiveLayouts,
    currentCols,
    linksByTab,
    widgetsByTab,
    getWidgetLayoutDefinition,
    shouldCompact: () => !freeLayout.value,
  })
  const { getWidgetLayouts } = responsive

  persistShared(
    responsiveLayoutsStorageKey,
    responsiveLayouts,
    () => loadResponsiveLayouts(tabIds(), defaultLayouts, getJsonStorage),
    (value, external) => {
      if (external)
        for (const id of Object.keys(value) as TabId[]) {
          const cached = value[id]![currentCols.value]
          const items = cached.length
            ? cached
            : generateLayout(
                linksByTab.value[id] ?? [],
                currentCols.value,
                getWidgetLayouts(id),
                value[id]![12],
              )
          if (JSON.stringify(layouts.value[id]) !== JSON.stringify(items))
            layouts.value[id] = items.map((item) => ({ ...item }))
        }
      saveLayoutsByTab(layouts.value)
    },
  )
  // 声明式深度监听：统一布局变化自动持久化并实时同步到隔离缓存中
  watch(
    layouts,
    (newLayouts) => {
      Object.keys(newLayouts).forEach((tabKey) => {
        const tabId = tabKey as TabId
        const col = currentCols.value
        const tabLayouts = responsiveLayouts.value[tabId]
        if (tabLayouts) {
          const currentLayout = newLayouts[tabId] ?? []
          tabLayouts[col] = currentLayout.map((item) => ({ ...item }))
        }
      })
    },
    { deep: true },
  )

  const updateLayoutCols = responsive.updateLayoutCols
  const repackLayout = responsive.repackLayout

  function setItemSize(tabId: TabId, itemId: string, size: LayoutSize) {
    if (layoutLocked.value) return
    if (
      itemId.startsWith('component:') &&
      !widgetDefinitionsById[getWidgetDefinitionId(itemId)]?.supportedSizes?.includes(size)
    )
      return
    repackLayout(tabId, { ids: new Set([itemId]), size })
  }

  function updateLayout(tabId: TabId, newLayout: Layout) {
    if (layoutLocked.value) return
    responsive.updateLayout(tabId, newLayout)
  }

  const recoveryActions = createLayoutRecoveryActions({
    points: layoutRecoveryPoints,
    layouts,
    activeTab,
    currentCols,
    layoutLocked,
    hasTab: (tabId) => sidebar.sidebarNavItems.some((item) => item.id === tabId),
    updateLayout,
  })
  const {
    saveLayoutRecoveryPoint,
    arrangeLayout,
    restoreLayoutRecoveryPoint,
    deleteLayoutRecoveryPoint,
  } = recoveryActions

  const widgetMembership = createWidgetMembershipController({
    widgetsByTab,
    removedWidgets,
    experimentalEnabled,
    saveWidgets,
    repackLayout,
  })
  const { addWidgetToTab, removeWidgetFromTab, clearWidgets } = widgetMembership

  function removeItem(tabId: TabId, itemId: string) {
    removeWidgetFromTab(tabId, itemId)
    repackLayout(tabId)
    if (!freeLayout.value)
      layouts.value[tabId] = compactLayoutFlow(layouts.value[tabId] ?? [], currentCols.value)
  }

  function forgetTab(tabId: TabId) {
    layoutRecoveryPoints.value = layoutRecoveryPoints.value.filter((point) => point.tab !== tabId)
    delete layouts.value[tabId]
    delete responsiveLayouts.value[tabId]
    delete widgetsByTab.value[tabId]
    saveWidgets()
  }

  function initializeCustomTab(tabId: TabId, initialLinks: AppLink[]) {
    widgetsByTab.value[tabId] = []
    saveWidgets()
    responsive.initializeCustomTab(tabId, initialLinks)
  }

  function resetAllLayoutsAndWidgets(defaultTabs: TabId[]) {
    layoutRecoveryPoints.value = []
    layoutLocked.value = false
    // 1. Clear widgets
    clearWidgets(defaultTabs)

    // 2. Reset layouts and responsiveLayouts
    const cleanedLayouts = {} as Record<TabId, Layout>
    const cleanedResponsive = {} as ResponsiveLayoutsByTab

    defaultTabs.forEach((tabId) => {
      const initialLinks = linkStore.linksByTab[tabId] || [createAddLink()]
      cleanedLayouts[tabId] = generateLayout(initialLinks, currentCols.value)
      cleanedResponsive[tabId] = {
        12: generateLayout(initialLinks, 12),
        8: [],
        6: [],
        4: [],
        3: [],
      }
    })

    layouts.value = cleanedLayouts
    responsiveLayouts.value = cleanedResponsive

    // Switch active tab back to 'office'
    activeTab.value = 'office'
  }

  return {
    freeLayout,
    layoutLocked,
    layoutRecoveryPoints,
    saveLayoutRecoveryPoint,
    arrangeLayout,
    restoreLayoutRecoveryPoint,
    deleteLayoutRecoveryPoint,
    activeTab,
    isEditingHomepage,
    widgetsByTab,
    layouts,
    currentCols,
    removedWidgets,
    getWidgetLayouts,
    updateLayoutCols,
    setItemSize,
    updateLayout,
    repackLayout,
    forgetTab,
    removeItem,
    addWidgetToTab,
    initializeCustomTab,
    resetAllLayoutsAndWidgets,
  }
})
