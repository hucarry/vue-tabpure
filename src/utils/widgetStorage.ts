import type { TabId, WidgetId } from '../types/itab'
import {
  getDefaultWidgetsByTab,
  getWidgetDefinitionId,
  widgetDefinitionsById,
} from '../widgets/registry'
import { getJsonStorage, setJsonStorage } from './storageAdapter'

export const widgetsStorageKey = 'itab-widgets-by-tab'

export function cloneWidgetsByTab(widgetsByTab: Record<TabId, WidgetId[]>) {
  return Object.fromEntries(
    Object.entries(widgetsByTab).map(([tabId, widgets]) => [tabId, [...widgets]]),
  ) as Record<TabId, WidgetId[]>
}

function isKnownWidgetId(widgetId: string): widgetId is WidgetId {
  return (
    widgetId.startsWith('component:') &&
    Boolean(widgetDefinitionsById[getWidgetDefinitionId(widgetId)])
  )
}

function sanitizeSavedWidgets(value: unknown) {
  if (!value || typeof value !== 'object') {
    return {}
  }

  return Object.fromEntries(
    Object.entries(value as Partial<Record<TabId, unknown>>).map(([tabId, widgets]) => [
      tabId,
      Array.isArray(widgets)
        ? widgets.filter(
            (widgetId): widgetId is WidgetId =>
              typeof widgetId === 'string' && isKnownWidgetId(widgetId),
          )
        : [],
    ]),
  ) as Partial<Record<TabId, WidgetId[]>>
}

function applySavedWidgetMap(
  defaults: Record<TabId, WidgetId[]>,
  saved: Partial<Record<TabId, WidgetId[]>>,
) {
  const merged = cloneWidgetsByTab(defaults)

  Object.entries(saved).forEach(([tabId, widgets]) => {
    merged[tabId as TabId] = [...(widgets ?? [])]
  })

  return merged
}

export function loadWidgetsByTab() {
  const defaults = getDefaultWidgetsByTab()
  const saved = getJsonStorage<unknown>(widgetsStorageKey, null)

  if (!saved) {
    return cloneWidgetsByTab(defaults)
  }

  return applySavedWidgetMap(defaults, sanitizeSavedWidgets(saved))
}

export function saveWidgetsByTab(widgetsByTab: Record<TabId, WidgetId[]>) {
  setJsonStorage(widgetsStorageKey, widgetsByTab)
}
