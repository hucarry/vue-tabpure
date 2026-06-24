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

  // 1. 底层支持的多分辨率响应式隔离存储
  const responsiveLayouts = ref<Record<TabId, Record<number, Layout>>>({} as any)

  // 2. 暴露给外部、符合老接口的当前分辨率一维布局
  const layouts = ref<Record<TabId, Layout>>({ ...defaultLayouts })

  function getAllTabIds(): TabId[] {
    const defaultTabs: TabId[] = ['office', 'search', 'favorite', 'games', 'shopping', 'code', 'cloud', 'school']
    try {
      const raw = localStorage.getItem('itab-sidebar-nav-items')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          const ids = parsed.map((item: any) => item?.id).filter((id): id is TabId => typeof id === 'string')
          return Array.from(new Set([...defaultTabs, ...ids]))
        }
      }
    } catch (e) {
      // Ignore
    }
    return defaultTabs
  }

  function loadResponsiveLayouts(defaults: Record<TabId, Layout>): Record<TabId, Record<number, Layout>> {
    const result = {} as Record<TabId, Record<number, Layout>>
    const tabs = getAllTabIds()
    
    try {
      // 1. 优先从专用响应式 key 读取
      const responsiveRaw = localStorage.getItem('itab-layouts-by-tab-responsive')
      if (responsiveRaw) {
        const parsed = JSON.parse(responsiveRaw)
        tabs.forEach((tabId) => {
          const data = parsed[tabId]
          if (data && typeof data === 'object' && !Array.isArray(data)) {
            result[tabId] = {
              12: Array.isArray(data['12']) ? data['12'].map((item: any) => ({ ...item })) : [],
              8: Array.isArray(data['8']) ? data['8'].map((item: any) => ({ ...item })) : [],
              6: Array.isArray(data['6']) ? data['6'].map((item: any) => ({ ...item })) : [],
              4: Array.isArray(data['4']) ? data['4'].map((item: any) => ({ ...item })) : [],
              3: Array.isArray(data['3']) ? data['3'].map((item: any) => ({ ...item })) : [],
            }
          }
        })
      }

      // 2. 对于没有缓存数据的 Tab，从原有的一维 key 升级数据
      const raw = localStorage.getItem('itab-layouts-by-tab')
      const parsed = raw ? JSON.parse(raw) : {}
      
      tabs.forEach((tabId) => {
        if (!result[tabId]) {
          const data = parsed[tabId] ?? defaults[tabId]
          if (Array.isArray(data)) {
            result[tabId] = {
              12: data.map((item: any) => ({ ...item })),
              8: [],
              6: [],
              4: [],
              3: [],
            }
          } else {
            result[tabId] = { 12: [], 8: [], 6: [], 4: [], 3: [] }
          }
        }
      })
    } catch {
      tabs.forEach((tabId) => {
        result[tabId] = { 12: [], 8: [], 6: [], 4: [], 3: [] }
      })
    }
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

  const currentCols = ref(12)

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
      localStorage.setItem('itab-layouts-by-tab-responsive', JSON.stringify(responsiveLayouts.value))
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
    currentCols.value = colNum

    // 3. 拉取对应分辨率下的布局填充到 layouts 状态中
    Object.keys(layouts.value).forEach((tabKey) => {
      const tabId = tabKey as TabId
      const tabLayouts = responsiveLayouts.value[tabId]
      if (tabLayouts) {
        if (!tabLayouts[colNum] || tabLayouts[colNum].length === 0) {
          const baseLayout = tabLayouts[12] || []
          tabLayouts[colNum] = generateLayout(
            linksByTab.value[tabId] || [],
            colNum,
            getWidgetLayouts(tabId),
            baseLayout,
          )
        }
        layouts.value[tabId] = tabLayouts[colNum].map((item) => ({ ...item }))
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
      const cols = [12, 8, 6, 4, 3]
      cols.forEach((c) => {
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

    // 2. 从一维 layouts 中移除
    const preservedLayout = (layouts.value[tabId] ?? []).filter((item) => item.i !== itemId)
    layouts.value[tabId] = generateLayout(
      linksByTab.value[tabId] || [],
      currentCols.value,
      getWidgetLayouts(tabId),
      preservedLayout,
    )

    // 3. 从其他已缓存的分辨率中同步移除
    const tabLayouts = responsiveLayouts.value[tabId]
    if (tabLayouts) {
      const cols = [12, 8, 6, 4, 3]
      cols.forEach((c) => {
        if (c !== currentCols.value && tabLayouts[c]) {
          const innerPreserved = tabLayouts[c].filter((item) => item.i !== itemId)
          tabLayouts[c] = generateLayout(
            linksByTab.value[tabId] || [],
            c,
            getWidgetLayouts(tabId),
            innerPreserved,
          )
        }
      })
    }
  }

  function addWidgetToTab(tabId: TabId, widgetId: WidgetId) {
    const instanceId = `${widgetId}#${Date.now()}`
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
      const cols = [12, 8, 6, 4, 3]
      cols.forEach((c) => {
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

  function initializeCustomTab(tabId: TabId, initialLinks: any[]) {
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
    const cleanedResponsive = {} as Record<TabId, Record<number, Layout>>
    
    defaultTabs.forEach((tabId) => {
      const initialLinks = linkStore.linksByTab[tabId] || [
        { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true }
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
