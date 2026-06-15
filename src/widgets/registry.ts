import { layoutSizeMap } from '../constants/itab'
import type { TabId, WidgetDefinition, WidgetId } from '../types/itab'
import type { WidgetModule } from './types'

const widgetModuleFiles = import.meta.glob<{ default: WidgetModule }>('./*/index.ts', {
  eager: true,
})
const widgetModules = Object.values(widgetModuleFiles).map((module) => module.default)

export const widgetDefinitions: WidgetDefinition[] = widgetModules.map(
  ({ component, ...definition }) => definition,
)

export const widgetComponentRegistry = Object.fromEntries(
  widgetModules.map((widget) => [widget.id, widget.component]),
)

export const widgetDefinitionsById = Object.fromEntries(
  widgetDefinitions.map((widget) => [widget.id, widget]),
) as Record<WidgetId, WidgetDefinition>

// Generate precise union type for all registered widget IDs
export type RegisteredWidgetId = (typeof widgetDefinitions)[number]['id']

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

  widgetDefinitions.forEach((widget) => {
    widget.defaultTabs?.forEach((tabId) => {
      widgetsByTab[tabId] ??= []
      widgetsByTab[tabId].push(widget.id)
    })
  })

  return widgetsByTab
}

export function getWidgetLayoutDefinition(widgetId: WidgetId) {
  const widget = widgetDefinitionsById[getWidgetDefinitionId(widgetId)]
  if (!widget) {
    return null
  }

  return {
    id: widget.id,
    instanceId: widgetId,
    ...layoutSizeMap[widget.defaultSize],
  }
}
