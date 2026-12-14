import { computed, shallowReactive, shallowReadonly } from 'vue'
import builtins from '@widget-catalog'
import { layoutSizeMap } from '../constants/itab'
import type { TabId, WidgetId } from '../types/itab'
import type { WidgetPluginManifest } from './types'

const registry = shallowReactive<Partial<Record<WidgetId, WidgetPluginManifest>>>({})
const builtinIds = new Set<string>()
export const widgetDefinitionsById = shallowReadonly(registry)
export const widgetDefinitions = computed(() =>
  Object.values(registry).filter((w): w is WidgetPluginManifest => !!w),
)

function put(plugin: WidgetPluginManifest) {
  if (!/^component:[^#\s]+$/.test(plugin.id)) throw new Error(`Invalid widget id: ${plugin.id}`)
  if (builtinIds.has(plugin.id)) throw new Error(`Reserved widget id: ${plugin.id}`)
  registry[plugin.id] = Object.freeze({ ...plugin, status: plugin.status ?? 'published' })
}
for (const widget of builtins) {
  put(widget)
  builtinIds.add(widget.id)
}

// Re-registering a dynamic ID replaces the entire manifest in one reactive update.
export function registerWidgetPlugin(plugin: WidgetPluginManifest) {
  put(plugin)
}
export function getWidgetPlugin(id: string) {
  return !isWidgetInstanceId(id) || builtinIds.has(id) ? undefined : registry[id]
}
export function getAllWidgetPlugins() {
  return widgetDefinitions.value.filter((w) => !builtinIds.has(w.id))
}
export function getPublishedWidget(id: string) {
  if (!isWidgetInstanceId(id)) return undefined
  const widget = registry[getWidgetDefinitionId(id)]
  return widget?.status === 'published' ? widget : undefined
}
export function getAvailableWidget(id: string, experimentalEnabled = false) {
  if (!isWidgetInstanceId(id)) return undefined
  const widget = registry[getWidgetDefinitionId(id)]
  return widget?.status === 'published' ||
    (experimentalEnabled && widget?.status === 'experimental')
    ? widget
    : undefined
}
export function isWidgetInstanceId(id: unknown): id is WidgetId {
  return typeof id === 'string' && /^component:[^#\s]+(?:#[^#\s]+)?$/.test(id)
}

export function isOrganizer(id: unknown): id is WidgetId {
  return isWidgetInstanceId(id) && /^component:(todo|notes|cutdown|pomodoro)(#|$)/.test(id)
}

export type RegisteredWidgetId = WidgetId

export function getWidgetDefinitionId(widgetInstanceId: string) {
  return widgetInstanceId.split('#')[0] as WidgetId
}

export function getDefaultWidgetsByTab() {
  const widgetsByTab = {
    office: [],
    search: [],
    favorite: [],
    games: [],
    shopping: [],
    code: [],
    cloud: [],
    school: [],
  } as Record<TabId, WidgetId[]>

  widgetDefinitions.value.forEach((widget) => {
    if (widget.status !== 'published') return
    widget.defaultTabs?.forEach((tabId) => {
      widgetsByTab[tabId] ??= []
      widgetsByTab[tabId].push(widget.id)
    })
  })

  return widgetsByTab
}

export function getWidgetLayoutDefinition(widgetId: WidgetId) {
  const widget = registry[getWidgetDefinitionId(widgetId)]
  if (!widget) {
    if (!isWidgetInstanceId(widgetId)) return null
    return { id: getWidgetDefinitionId(widgetId), instanceId: widgetId, ...layoutSizeMap['2x2'] }
  }

  return {
    id: widget.id,
    instanceId: widgetId,
    ...layoutSizeMap[widget.defaultSize],
  }
}
