import { defineStore, storeToRefs } from 'pinia'
import { ref, watch } from 'vue'
import type { Layout } from 'grid-layout-plus'
import type { AppLink, LayoutSize, TabId, WidgetId } from '../types/itab'
import { layoutSizeMap } from '../constants/itab'
import { compactLayoutFlow, generateLayout } from '../utils/layout'
import { loadLayoutsByTab, saveLayoutsByTab } from '../utils/layoutStorage'
import { loadWidgetsByTab, saveWidgetsByTab } from '../utils/widgetStorage'
import { getJsonStorage, setJsonStorage } from '../utils/storageAdapter'
import { createUniqueId } from '../utils/id'
import { getWidgetLayoutDefinition } from '../widgets/registry'
import { useLinkStore } from './links'

type LayoutBreakpoint = 12 | 8 | 6 | 4 | 3
type ResponsiveLayoutsByTab = Record<TabId, Record<LayoutBreakpoint, Layout>>

const layoutBreakpoints: LayoutBreakpoint[] = [12, 8, 6, 4, 3]
const responsiveLayoutsStorageKey = 'itab-layouts-by-tab-responsive'
const sidebarNavStorageKey = 'itab-sidebar-nav-items'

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

  // 1. 底层支持的多分辨率响应式隔离存储
  const responsiveLayouts = ref<ResponsiveLayoutsByTab>({} as ResponsiveLayoutsByTab)

  // 2. 暴露给外部、符合老接口的当前分辨率一维布局
  const layouts = ref<Record<TabId, Layout>>({ ...defaultLayouts })

  function getAllTabIds(): TabId[] {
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
    const parsed = getJsonStorage<unknown>(sidebarNavStorageKey, null)
    if (Array.isArray(parsed)) {
      const ids = parsed
        .map((item) => (item && typeof item === 'object' ? (item as { id?: unknown }).id : null))
        .filter((id): id is TabId => typeof id === 'string')
      return Array.from(new Set([...defaultTabs, ...ids]))
    }
    return defaultTabs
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
          // 如果当前是 12 列基准排版发生改变，自动清空其他分辨率下的缓存，下次切入时根据新基准重排
          if (col === 12) {
            tabLayouts[8] = []
            tabLayouts[6] = []
            tabLayouts[4] = []
            tabLayouts[3] = []
          }
        }
      })

      // 1. 写入专用的响应式多分辨率隔离独立数据
      setJsonStorage(responsiveLayoutsStorageKey, responsiveLayouts.value)
      // 2. 写入老的一维格式数据，保持与单分辨率单元测试 100% 绿色兼容！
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
        if (!tabLayouts[nextCols] || tabLayouts[nextCols].length === 0) {
          const baseLayout = tabLayouts[12] || []
          tabLayouts[nextCols] = generateLayout(
            linksByTab.value[tabId] || [],
            nextCols,
            getWidgetLayouts(tabId),
            baseLayout,
          )
        }
        layouts.value[tabId] = tabLayouts[nextCols].map((item) => ({ ...item }))
      }
    })
  }

  function setItemSize(tabId: TabId, itemId: string, size: LayoutSize) {
    const targetSize = layoutSizeMap[size]

    // 1. 更新当前一维布局
    if (layouts.value[tabId]) {
      layouts.value[tabId] = layouts.value[tabId].map((item) =>
        item.i === itemId ? { ...item, ...targetSize } : item,
      )
    }

    // 2. 同时更新其他已存在的分辨率缓存
    const tabLayouts = responsiveLayouts.value[tabId]
    if (tabLayouts) {
      layoutBreakpoints.forEach((c) => {
        if (c !== currentCols.value && tabLayouts[c]) {
          tabLayouts[c] = tabLayouts[c].map((item) =>
            item.i === itemId ? { ...item, ...targetSize } : item,
          )
        }
      })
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

    // 2. 从一维 layouts 中移除并按流式顺序自动补位
    const preservedLayout = (layouts.value[tabId] ?? []).filter((item) => item.i !== itemId)
    layouts.value[tabId] = compactLayoutFlow(
      generateLayout(
        linksByTab.value[tabId] || [],
        currentCols.value,
        getWidgetLayouts(tabId),
        preservedLayout,
      ),
      currentCols.value,
    )

    // 3. 从其他已缓存的分辨率中同步移除并补位
    const tabLayouts = responsiveLayouts.value[tabId]
    if (tabLayouts) {
      layoutBreakpoints.forEach((c) => {
        if (c !== currentCols.value && tabLayouts[c] && tabLayouts[c].length > 0) {
          const innerPreserved = tabLayouts[c].filter((item) => item.i !== itemId)
          tabLayouts[c] = compactLayoutFlow(
            generateLayout(
              linksByTab.value[tabId] || [],
              c,
              getWidgetLayouts(tabId),
              innerPreserved,
            ),
            c,
          )
        }
      })
    }
  }

  function addWidgetToTab(tabId: TabId, widgetId: WidgetId) {
    const instanceId = `${widgetId}#${createUniqueId('instance')}`
    widgetsByTab.value[tabId] = [...(widgetsByTab.value[tabId] ?? []), instanceId as WidgetId]
    saveWidgetsByTab(widgetsByTab.value)

    // 1. 更新当前一维 layouts
    layouts.value[tabId] = generateLayout(
      linksByTab.value[tabId] || [],
      currentCols.value,
      getWidgetLayouts(tabId),
      layouts.value[tabId],
    )

    // 2. 同时生成/同步到其他已存在的分辨率中
    const tabLayouts = responsiveLayouts.value[tabId]
    if (tabLayouts) {
      layoutBreakpoints.forEach((c) => {
        if (c !== currentCols.value && tabLayouts[c]) {
          tabLayouts[c] = generateLayout(
            linksByTab.value[tabId] || [],
            c,
            getWidgetLayouts(tabId),
            tabLayouts[c],
          )
        }
      })
    }
  }

  function initializeCustomTab(tabId: TabId, initialLinks: AppLink[]) {
    widgetsByTab.value[tabId] = []
    saveWidgetsByTab(widgetsByTab.value)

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
    // 1. Clear widgets
    const cleanedWidgets = {} as Record<TabId, WidgetId[]>
    defaultTabs.forEach((tabId) => {
      cleanedWidgets[tabId] = []
    })
    widgetsByTab.value = cleanedWidgets
    saveWidgetsByTab(cleanedWidgets)

    // 2. Reset layouts and responsiveLayouts
    const cleanedLayouts = {} as Record<TabId, Layout>
    const cleanedResponsive = {} as ResponsiveLayoutsByTab

    defaultTabs.forEach((tabId) => {
      const initialLinks = linkStore.linksByTab[tabId] || [
        { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
      ]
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
    resetAllLayoutsAndWidgets,
  }
})
