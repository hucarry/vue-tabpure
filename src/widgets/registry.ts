import { computed, shallowReactive, shallowReadonly } from 'vue'
import builtins from '@widget-catalog'
import { layoutSizeMap } from '../constants/itab'
import { widgetCategoryLabels, widgetNetworkLabels } from './metadata'
import type { TabId, WidgetId } from '../types/itab'
import type { WidgetPluginManifest } from './types'

const registry = shallowReactive<Partial<Record<WidgetId, WidgetPluginManifest>>>({})
const builtinIds = new Set<string>()
export const widgetDefinitionsById = shallowReadonly(registry)
export const widgetDefinitions = computed(() =>
  Object.values(registry).filter((w): w is WidgetPluginManifest => !!w),
)

function put(plugin: WidgetPluginManifest) {
  if (typeof plugin?.id !== 'string' || !/^component:[^#\s]+$/.test(plugin.id))
    throw new Error(`Invalid widget id: ${plugin?.id}`)
  if (builtinIds.has(plugin.id)) throw new Error(`Reserved widget id: ${plugin.id}`)
  const invalid = (field: string): never => {
    throw new Error(`Invalid widget ${field}: ${plugin.id}`)
  }
  const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0
  for (const field of ['title', 'description', 'icon'] as const)
    if (!text(plugin[field])) invalid(field)
  if (
    !plugin.component ||
    !['object', 'function'].includes(typeof plugin.component) ||
    Array.isArray(plugin.component)
  )
    invalid('component')
  const status = plugin.status === undefined ? 'published' : plugin.status
  if (!['published', 'experimental', 'unreleased'].includes(status)) invalid('status')
  if (
    plugin.category !== undefined &&
    !Object.prototype.hasOwnProperty.call(widgetCategoryLabels, plugin.category)
  )
    invalid('category')
  if (
    plugin.network !== undefined &&
    !Object.prototype.hasOwnProperty.call(widgetNetworkLabels, plugin.network)
  )
    invalid('network')
  if (plugin.dialogSize !== undefined && !['sm', 'md', 'lg', 'xl'].includes(plugin.dialogSize))
    invalid('dialogSize')
  if (plugin.archiveOnRemove !== undefined && typeof plugin.archiveOnRemove !== 'boolean')
    invalid('archiveOnRemove')
  const manifest = {
    ...plugin,
    status,
    supportedSizes:
      plugin.supportedSizes === undefined ? [plugin.defaultSize] : plugin.supportedSizes,
  }
  for (const field of ['supportedSizes', 'defaultTabs', 'permissions', 'keywords'] as const) {
    const values = manifest[field]
    if (values === undefined) continue
    if (
      !Array.isArray(values) ||
      !Array.from<string>(values).every(text) ||
      new Set<string>(values).size !== values.length
    )
      invalid(field)
    Object.assign(manifest, { [field]: Object.freeze([...values]) })
  }
  if (
    !manifest.supportedSizes.every((size) =>
      Object.prototype.hasOwnProperty.call(layoutSizeMap, size),
    ) ||
    !manifest.supportedSizes.includes(plugin.defaultSize)
  )
    invalid('supportedSizes')
  if (
    manifest.permissions?.some(
      (p) => !['storage', 'network', 'audio', 'clipboard', 'geolocation'].includes(p),
    )
  )
    invalid('permissions')
  registry[plugin.id] = Object.freeze(manifest)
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

export function isArchivableWidget(id: unknown): id is WidgetId {
  return isWidgetInstanceId(id) && registry[getWidgetDefinitionId(id)]?.archiveOnRemove === true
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
    supportedSizes: widget.supportedSizes,
    ...layoutSizeMap[widget.defaultSize],
  }
}
