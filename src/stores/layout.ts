import { loadLayoutRecoveryPoints, type LayoutRecoveryPoint } from '../utils/layoutRecovery'
import { useWidgetPreferencesStore } from './widgetPreferences'
import { createAddLink } from '../data/itab'
import { persistShared } from '../utils/storageCoordinator'
import { defineStore, storeToRefs } from 'pinia'
import { ref, watch } from 'vue'
import type { Layout } from 'grid-layout-plus'
import type { AppLink, LayoutSize, TabId, WidgetId } from '../types/itab'
import { layoutSizeMap } from '../constants/itab'
import { compactLayoutFlow, generateLayout } from '../utils/layout'
import { saveLayoutsByTab } from '../utils/layoutStorage'
import { loadWidgetsByTab, widgetsStorageKey } from '../utils/widgetStorage'
import { getJsonStorage, setJsonStorage } from '../utils/storageAdapter'
import { createUniqueId } from '../utils/id'
import {
  getWidgetLayoutDefinition,
  getAvailableWidget,
  isWidgetInstanceId,
  isOrganizer,
} from '../widgets/registry'
import { useSidebarStore } from './sidebar'
import { useLinkStore } from './links'

type LayoutBreakpoint = 12 | 8 | 6 | 4 | 3
type ResponsiveLayoutsByTab = Record<TabId, Record<LayoutBreakpoint, Layout>>

const layoutBreakpoints: LayoutBreakpoint[] = [12, 8, 6, 4, 3]
const responsiveLayoutsStorageKey = 'itab-layouts-by-tab-responsive'
const activeTabKey = 'itab-active-tab'

export const useLayoutStore = defineStore('itab-layout', () => {
  const widgetPreferences = useWidgetPreferencesStore()
  const linkStore = useLinkStore()
  const { linksByTab } = storeToRefs(linkStore)

  const sidebar = useSidebarStore()
  const savedTab = getJsonStorage<unknown>(activeTabKey, null)
  const activeTab = ref<TabId>(
    sidebar.sidebarNavItems.find((n) => n.id === savedTab)?.id ??
      sidebar.sidebarNavItems[0]?.id ??
      'office',
  )
  watch(activeTab, (id) => setJsonStorage(activeTabKey, id))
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
  // Removing a personal widget unmounts it. Reusing its original id restores its data.
  const archiveKey = 'itab-removed-organizers'
  const activeOrganizers = () => Object.values(widgetsByTab.value).flat().filter(isOrganizer)
  function loadArchive(): WidgetId[] {
    const archived = getJsonStorage<unknown>(archiveKey, [])
    if (!Array.isArray(archived)) return []
    const active = new Set(activeOrganizers())
    return [...new Set(archived.filter(isOrganizer))].filter((id) => !active.has(id))
  }
  const removedWidgets = ref(loadArchive())
  persistShared(archiveKey, removedWidgets, loadArchive)
  watch(activeOrganizers, (active, previous) => {
    const detached = previous.filter((id) => !active.includes(id))
    const remaining = [...new Set([...detached, ...removedWidgets.value])].filter(
      (id) => !active.includes(id),
    )
    if (JSON.stringify(remaining) === JSON.stringify(removedWidgets.value)) return
    removedWidgets.value = remaining
  })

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

  function getAllTabIds(): TabId[] {
    return [
      ...new Set([
        ...(Object.keys(defaultLayouts) as TabId[]),
        ...sidebar.sidebarNavItems.map((n) => n.id),
      ]),
    ]
  }

  function createEmptyResponsiveLayout(): Record<LayoutBreakpoint, Layout> {
    return { 12: [], 8: [], 6: [], 4: [], 3: [] }
  }

  function normalizeBreakpoint(colNum: number): LayoutBreakpoint {
    return layoutBreakpoints.includes(colNum as LayoutBreakpoint)
      ? (colNum as LayoutBreakpoint)
      : 12
  }

  function cloneLayout(value: unknown): Layout {
    return Array.isArray(value) ? (value.map((item) => ({ ...item })) as Layout) : []
  }

  function loadResponsiveLayouts(defaults: Record<TabId, Layout>): ResponsiveLayoutsByTab {
    const result = {} as ResponsiveLayoutsByTab
    const tabs = getAllTabIds()
    const parsedResponsive = getJsonStorage<unknown>(responsiveLayoutsStorageKey, null)
    const parsedLegacy = getJsonStorage<unknown>('itab-layouts-by-tab', {})

    if (
      parsedResponsive &&
      typeof parsedResponsive === 'object' &&
      !Array.isArray(parsedResponsive)
    ) {
      const responsiveRecord = parsedResponsive as Record<string, unknown>
      tabs.forEach((tabId) => {
        const data = responsiveRecord[tabId]
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          const breakpointData = data as Record<string, unknown>
          result[tabId] = {
            12: cloneLayout(breakpointData['12']),
            8: cloneLayout(breakpointData['8']),
            6: cloneLayout(breakpointData['6']),
            4: cloneLayout(breakpointData['4']),
            3: cloneLayout(breakpointData['3']),
          }
        }
      })
    }

    const legacyRecord =
      parsedLegacy && typeof parsedLegacy === 'object' && !Array.isArray(parsedLegacy)
        ? (parsedLegacy as Partial<Record<TabId, unknown>>)
        : {}

    tabs.forEach((tabId) => {
      if (result[tabId]) {
        return
      }

      const legacyLayout = cloneLayout(legacyRecord[tabId] ?? defaults[tabId])
      result[tabId] = {
        ...createEmptyResponsiveLayout(),
        12: legacyLayout,
      }
    })

    return result
  }

  // 初始化响应式隔离和对外一维布局
  function initResponsiveLayouts() {
    const tabs = getAllTabIds()
    const loaded = loadResponsiveLayouts(defaultLayouts)
    Object.assign(responsiveLayouts.value, loaded)
    tabs.forEach((tabId) => {
      layouts.value[tabId] = responsiveLayouts.value[tabId]?.[12] || []
    })
  }

  initResponsiveLayouts()

  const currentCols = ref<LayoutBreakpoint>(12)

  persistShared(
    responsiveLayoutsStorageKey,
    responsiveLayouts,
    () => loadResponsiveLayouts(defaultLayouts),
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
            layouts.value[id] = cloneLayout(items)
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

  function getWidgetLayouts(tabId: TabId) {
    return (widgetsByTab.value[tabId] ?? [])
      .map((widgetId) => getWidgetLayoutDefinition(widgetId))
      .filter((widget): widget is NonNullable<typeof widget> => Boolean(widget))
  }

  function updateLayoutCols(colNum: number) {
    // 1. 同步当前 layouts 的内容到 responsiveLayouts 前一个分辨率中
    Object.keys(layouts.value).forEach((tabKey) => {
      const tabId = tabKey as TabId
      const tabLayouts = responsiveLayouts.value[tabId]
      if (tabLayouts) {
        const currentLayout = layouts.value[tabId] ?? []
        tabLayouts[currentCols.value] = currentLayout.map((item) => ({ ...item }))
      }
    })

    // 2. 更改当前分辨率
    const nextCols = normalizeBreakpoint(colNum)
    currentCols.value = nextCols

    // 3. 拉取对应分辨率下的布局填充到 layouts 状态中
    Object.keys(layouts.value).forEach((tabKey) => {
      const tabId = tabKey as TabId
      const tabLayouts = responsiveLayouts.value[tabId]
      if (tabLayouts) {
        const cached = tabLayouts[nextCols]
        layouts.value[tabId] = generateLayout(
          linksByTab.value[tabId] ?? [],
          nextCols,
          getWidgetLayouts(tabId),
          cached.length ? cached : tabLayouts[12],
        )
      }
    })
  }

  // Membership is shared across breakpoints. Coordinates belong to each breakpoint.
  function repackLayout(
    tabId: TabId,
    resize?: { ids: Set<string>; size: LayoutSize } | { source: TabId; moved: Map<string, string> },
  ) {
    const caches = (responsiveLayouts.value[tabId] ??= createEmptyResponsiveLayout())
    const widgets = getWidgetLayouts(tabId)
    const links = linksByTab.value[tabId] ?? []
    const current = currentCols.value
    for (const cols of layoutBreakpoints) {
      if (cols !== current && cols !== 12 && !caches[cols].length) continue
      const previous = cols === current ? (layouts.value[tabId] ?? []) : caches[cols]
      let next = generateLayout(links, cols, widgets, previous)
      if (resize) {
        const resized = next.map((item) => {
          const id = String(item.i)
          if ('ids' in resize)
            return resize.ids.has(id) ? { ...item, ...layoutSizeMap[resize.size] } : item
          const sourceId = resize.moved.get(id)
          if (!sourceId) return item
          const source = responsiveLayouts.value[resize.source]
          const original =
            source?.[cols].find((tile) => tile.i === sourceId) ??
            source?.[12].find((tile) => tile.i === sourceId)
          return original ? { ...item, w: original.w, h: original.h } : item
        })
        next = generateLayout(links, cols, widgets, resized)
      }
      caches[cols] = next
      if (cols === current) layouts.value[tabId] = next
    }
  }

  function setItemSize(tabId: TabId, itemId: string, size: LayoutSize) {
    if (layoutLocked.value) return
    repackLayout(tabId, { ids: new Set([itemId]), size })
  }

  function updateLayout(tabId: TabId, newLayout: Layout) {
    if (layoutLocked.value) return
    layouts.value[tabId] = generateLayout(
      linksByTab.value[tabId] ?? [],
      currentCols.value,
      getWidgetLayouts(tabId),
      newLayout,
    )
  }

  // Recovery points store geometry only: restoring never resurrects deleted content.
  function saveLayoutRecoveryPoint(tabId: TabId, label = '手动保存') {
    if (!sidebar.sidebarNavItems.some((item) => item.id === tabId)) return
    const point: LayoutRecoveryPoint = {
      id: createUniqueId('layout'),
      tab: tabId,
      cols: currentCols.value,
      label: label.trim().slice(0, 40) || '手动保存',
      createdAt: Date.now(),
      layout: (layouts.value[tabId] ?? []).map(({ i, x, y, w, h }) => ({ i, x, y, w, h })),
    }
    layoutRecoveryPoints.value = [point, ...layoutRecoveryPoints.value].slice(0, 20)
    return point.id
  }
  function arrangeLayout(tabId: TabId) {
    if (layoutLocked.value) return false
    saveLayoutRecoveryPoint(tabId, '整理前自动保存')
    layouts.value[tabId] = compactLayoutFlow(layouts.value[tabId] ?? [], currentCols.value)
    return true
  }
  function restoreLayoutRecoveryPoint(id: string) {
    if (layoutLocked.value) return false
    const point = layoutRecoveryPoints.value.find((point) => point.id === id)
    if (!point || point.cols !== currentCols.value || point.tab !== activeTab.value) return false
    saveLayoutRecoveryPoint(point.tab, '恢复前自动保存')
    updateLayout(point.tab, point.layout)
    return true
  }
  function deleteLayoutRecoveryPoint(id: string) {
    layoutRecoveryPoints.value = layoutRecoveryPoints.value.filter((point) => point.id !== id)
  }

  function removeItem(tabId: TabId, itemId: string) {
    if (itemId.startsWith('component:')) {
      widgetsByTab.value[tabId] = (widgetsByTab.value[tabId] ?? []).filter((id) => id !== itemId)
      saveWidgets()
    }
    repackLayout(tabId)
    layouts.value[tabId] = compactLayoutFlow(layouts.value[tabId] ?? [], currentCols.value)
  }

  function addWidgetToTab(tabId: TabId, widgetId: WidgetId) {
    if (
      !isWidgetInstanceId(widgetId) ||
      !getAvailableWidget(widgetId, widgetPreferences.experimentalEnabled)
    )
      return
    if (
      widgetId.includes('#') &&
      (!removedWidgets.value.includes(widgetId) || activeOrganizers().includes(widgetId))
    )
      return
    const instanceId: WidgetId =
      removedWidgets.value.includes(widgetId) && !activeOrganizers().includes(widgetId)
        ? widgetId
        : `${widgetId}#${createUniqueId('instance')}`
    widgetsByTab.value[tabId] = [...(widgetsByTab.value[tabId] ?? []), instanceId]
    saveWidgets()
    repackLayout(tabId)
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

    layouts.value[tabId] = generateLayout(initialLinks, currentCols.value)

    responsiveLayouts.value[tabId] = {
      12: generateLayout(initialLinks, 12),
      8: [],
      6: [],
      4: [],
      3: [],
    }
  }

  function resetAllLayoutsAndWidgets(defaultTabs: TabId[]) {
    layoutRecoveryPoints.value = []
    layoutLocked.value = false
    // 1. Clear widgets
    const cleanedWidgets = {} as Record<TabId, WidgetId[]>
    defaultTabs.forEach((tabId) => {
      cleanedWidgets[tabId] = []
    })
    widgetsByTab.value = cleanedWidgets
    saveWidgets()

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
