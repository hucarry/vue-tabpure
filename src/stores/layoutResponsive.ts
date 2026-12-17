import type { DesktopLayout as Layout } from '../types/itab'
import type { AppLink, LayoutSize, TabId, WidgetId } from '../types/itab'
import { layoutSizeMap } from '../constants/itab'
import { compactLayoutFlow, generateLayout } from '../utils/layout'
import type { Ref } from 'vue'

export type LayoutBreakpoint = 12 | 8 | 6 | 4 | 3
export type ResponsiveLayoutsByTab = Record<TabId, Record<LayoutBreakpoint, Layout>>

export const layoutBreakpoints: LayoutBreakpoint[] = [12, 8, 6, 4, 3]

export function createEmptyResponsiveLayout(): Record<LayoutBreakpoint, Layout> {
  return { 12: [], 8: [], 6: [], 4: [], 3: [] }
}

export function normalizeBreakpoint(colNum: number): LayoutBreakpoint {
  return layoutBreakpoints.includes(colNum as LayoutBreakpoint) ? (colNum as LayoutBreakpoint) : 12
}

export function cloneLayout(value: unknown): Layout {
  return Array.isArray(value) ? (value.map((item) => ({ ...item })) as Layout) : []
}

export function loadResponsiveLayouts(
  tabIds: TabId[],
  defaults: Record<TabId, Layout>,
  getJson: <T>(key: string, fallback: T) => T,
): ResponsiveLayoutsByTab {
  const result = {} as ResponsiveLayoutsByTab
  const parsedResponsive = getJson<unknown>('itab-layouts-by-tab-responsive', null)
  const parsedLegacy = getJson<unknown>('itab-layouts-by-tab', {})

  if (
    parsedResponsive &&
    typeof parsedResponsive === 'object' &&
    !Array.isArray(parsedResponsive)
  ) {
    const responsiveRecord = parsedResponsive as Record<string, unknown>
    tabIds.forEach((tabId) => {
      const data = responsiveRecord[tabId]
      if (!data || typeof data !== 'object' || Array.isArray(data)) return
      const breakpointData = data as Record<string, unknown>
      result[tabId] = {
        12: cloneLayout(breakpointData['12']),
        8: cloneLayout(breakpointData['8']),
        6: cloneLayout(breakpointData['6']),
        4: cloneLayout(breakpointData['4']),
        3: cloneLayout(breakpointData['3']),
      }
    })
  }

  const legacyRecord =
    parsedLegacy && typeof parsedLegacy === 'object' && !Array.isArray(parsedLegacy)
      ? (parsedLegacy as Partial<Record<TabId, unknown>>)
      : {}

  tabIds.forEach((tabId) => {
    if (result[tabId]) return
    result[tabId] = {
      ...createEmptyResponsiveLayout(),
      12: cloneLayout(legacyRecord[tabId] ?? defaults[tabId]),
    }
  })
  return result
}

interface ResponsiveLayoutContext {
  layouts: Ref<Record<TabId, Layout>>
  responsiveLayouts: Ref<ResponsiveLayoutsByTab>
  currentCols: Ref<LayoutBreakpoint>
  linksByTab: Ref<Record<TabId, AppLink[]>>
  widgetsByTab: Ref<Record<TabId, WidgetId[]>>
  getWidgetLayoutDefinition: (widgetId: WidgetId) => { id: WidgetId; w: number; h: number } | null
  shouldCompact?: () => boolean
}

export function createResponsiveLayoutController(context: ResponsiveLayoutContext) {
  const { layouts, responsiveLayouts, currentCols, linksByTab, widgetsByTab } = context

  function getWidgetLayouts(tabId: TabId) {
    return (widgetsByTab.value[tabId] ?? [])
      .map((widgetId) => context.getWidgetLayoutDefinition(widgetId))
      .filter((widget): widget is NonNullable<typeof widget> => Boolean(widget))
  }

  function updateLayoutCols(colNum: number) {
    Object.keys(layouts.value).forEach((tabKey) => {
      const tabId = tabKey as TabId
      const tabLayouts = responsiveLayouts.value[tabId]
      if (tabLayouts) tabLayouts[currentCols.value] = cloneLayout(layouts.value[tabId])
    })

    const nextCols = normalizeBreakpoint(colNum)
    currentCols.value = nextCols
    Object.keys(layouts.value).forEach((tabKey) => {
      const tabId = tabKey as TabId
      const tabLayouts = responsiveLayouts.value[tabId]
      if (!tabLayouts) return
      const cached = tabLayouts[nextCols]
      layouts.value[tabId] = generateLayout(
        linksByTab.value[tabId] ?? [],
        nextCols,
        getWidgetLayouts(tabId),
        cached.length ? cached : tabLayouts[12],
      )
    })
  }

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
      if (context.shouldCompact?.()) next = compactLayoutFlow(next, cols)
      caches[cols] = next
      if (cols === current) layouts.value[tabId] = next
    }
  }

  function updateLayout(tabId: TabId, newLayout: Layout) {
    layouts.value[tabId] = generateLayout(
      linksByTab.value[tabId] ?? [],
      currentCols.value,
      getWidgetLayouts(tabId),
      newLayout,
    )
  }

  function initializeCustomTab(tabId: TabId, initialLinks: AppLink[]) {
    layouts.value[tabId] = generateLayout(initialLinks, currentCols.value)
    responsiveLayouts.value[tabId] = {
      12: generateLayout(initialLinks, 12),
      8: [],
      6: [],
      4: [],
      3: [],
    }
  }

  return { getWidgetLayouts, updateLayoutCols, repackLayout, updateLayout, initializeCustomTab }
}
