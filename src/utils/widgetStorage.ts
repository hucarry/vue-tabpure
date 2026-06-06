import type { TabId, WidgetId } from '../types/itab'
import { getDefaultWidgetsByTab, getWidgetDefinitionId, widgetDefinitionsById } from '../widgets/registry'

export const widgetsStorageKey = 'itab-widgets-by-tab'

export function cloneWidgetsByTab(widgetsByTab: Record<TabId, WidgetId[]>) {
  return Object.fromEntries(
    Object.entries(widgetsByTab).map(([tabId, widgets]) => [tabId, [...widgets]])
  ) as Record<TabId, WidgetId[]>
}

function isKnownWidgetId(widgetId: string): widgetId is WidgetId {
  return widgetId.startsWith('component:') && Boolean(widgetDefinitionsById[getWidgetDefinitionId(widgetId)])
}

function sanitizeSavedWidgets(value: unknown) {
  if (!value || typeof value !== 'object') {
    return {}
  }

  return Object.fromEntries(
    Object.entries(value as Partial<Record<TabId, unknown>>).map(([tabId, widgets]) => [
      tabId,
      Array.isArray(widgets) ? widgets.filter((widgetId): widgetId is WidgetId => (
        typeof widgetId === 'string' && isKnownWidgetId(widgetId)
      )) : [],
    ])
  ) as Partial<Record<TabId, WidgetId[]>>
}

function mergeWidgetMaps(
  defaults: Record<TabId, WidgetId[]>,
  saved: Partial<Record<TabId, WidgetId[]>>
) {
  const merged = Object.fromEntries(
    Object.entries(defaults).map(([tabId, defaultWidgets]) => {
      const typedTabId = tabId as TabId
      const savedWidgets = saved[typedTabId] ?? []
      return [typedTabId, Array.from(new Set([...defaultWidgets, ...savedWidgets]))]
    })
  ) as Record<TabId, WidgetId[]>

  Object.entries(saved).forEach(([tabId, widgets]) => {
    if (!(tabId in merged)) {
      merged[tabId as TabId] = widgets ?? []
    }
  })

  return merged
}

export function loadWidgetsByTab() {
  const defaults = getDefaultWidgetsByTab()

  try {
    const raw = localStorage.getItem(widgetsStorageKey)
    if (!raw) {
      return cloneWidgetsByTab(defaults)
    }

    return mergeWidgetMaps(defaults, sanitizeSavedWidgets(JSON.parse(raw)))
  } catch {
    return cloneWidgetsByTab(defaults)
  }
}

export function saveWidgetsByTab(widgetsByTab: Record<TabId, WidgetId[]>) {
  localStorage.setItem(widgetsStorageKey, JSON.stringify(widgetsByTab))
}
