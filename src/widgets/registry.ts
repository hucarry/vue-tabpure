import { type Component } from 'vue'
import { layoutSizeMap } from '../constants/itab'
import type { TabId, WidgetDefinition, WidgetId } from '../types/itab'
import type { WidgetModule } from './types'

// 1. 使用 Vite 的 import.meta.glob 自动、动态地扫描所有小组件的 index.ts 入口。
// 开发者在此之后新增小组件无需再手动修改此注册表文件，只需新建小组件文件夹并在其中编写 index.ts 即可。
const modules = import.meta.glob<{ default: WidgetModule }>('./*/index.ts', { eager: true })

// 2. 导出所有组件的元数据定义列表
export const widgetDefinitions: WidgetDefinition[] = Object.values(modules).map((mod) => {
  const def = mod.default
  return {
    id: def.id,
    title: def.title,
    description: def.description,
    icon: def.icon,
    defaultSize: def.defaultSize,
    defaultTabs: def.defaultTabs,
  }
})

// 3. 导出所有组件的异步/同步渲染组件映射表
export const widgetComponentRegistry: Record<WidgetId, Component> = Object.fromEntries(
  Object.values(modules).map((mod) => [mod.default.id, mod.default.component])
)

export const widgetDefinitionsById = Object.fromEntries(
  widgetDefinitions.map((widget) => [widget.id, widget]),
) as Record<WidgetId, WidgetDefinition>

// Generate precise union type for all registered widget IDs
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
