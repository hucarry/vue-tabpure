import { watch, type Ref } from 'vue'
import type { LayoutSize, TabId, WidgetId } from '../types/itab'
import { createUniqueId } from '../utils/id'
import { getAvailableWidget, isArchivableWidget } from '../widgets/registry'

interface WidgetMembershipContext {
  widgetsByTab: Ref<Record<TabId, WidgetId[]>>
  removedWidgets: Ref<WidgetId[]>
  experimentalEnabled: Ref<boolean>
  saveWidgets: () => unknown
  repackLayout: (tabId: TabId, resize?: { ids: Set<string>; size: LayoutSize }) => void
}

export function createWidgetMembershipController(context: WidgetMembershipContext) {
  const { widgetsByTab, removedWidgets } = context
  const activeArchivableWidgets = () =>
    Object.values(widgetsByTab.value).flat().filter(isArchivableWidget)

  watch(activeArchivableWidgets, (active, previous) => {
    const detached = previous.filter((id) => !active.includes(id))
    const remaining = [...new Set([...detached, ...removedWidgets.value])].filter(
      (id) => !active.includes(id),
    )
    if (JSON.stringify(remaining) !== JSON.stringify(removedWidgets.value))
      removedWidgets.value = remaining
  })

  function addWidgetToTab(tabId: TabId, widgetId: WidgetId, size?: LayoutSize) {
    const widget = getAvailableWidget(widgetId, context.experimentalEnabled.value)
    if (!widget) return
    if (
      widgetId.includes('#') &&
      (!removedWidgets.value.includes(widgetId) || activeArchivableWidgets().includes(widgetId))
    )
      return

    const instanceId: WidgetId =
      removedWidgets.value.includes(widgetId) && !activeArchivableWidgets().includes(widgetId)
        ? widgetId
        : ((widgetId + '#' + createUniqueId('instance')) as WidgetId)
    widgetsByTab.value[tabId] = [...(widgetsByTab.value[tabId] ?? []), instanceId]
    context.saveWidgets()
    const supported = widget.supportedSizes
    context.repackLayout(
      tabId,
      size && supported?.includes(size) ? { ids: new Set([instanceId]), size } : undefined,
    )
  }

  function removeWidgetFromTab(tabId: TabId, widgetId: string) {
    if (!widgetId.startsWith('component:')) return false
    widgetsByTab.value[tabId] = (widgetsByTab.value[tabId] ?? []).filter((id) => id !== widgetId)
    context.saveWidgets()
    return true
  }

  function clearWidgets(tabIds: TabId[]) {
    const cleaned = {} as Record<TabId, WidgetId[]>
    tabIds.forEach((tabId) => {
      cleaned[tabId] = []
    })
    widgetsByTab.value = cleaned
    context.saveWidgets()
  }

  return { addWidgetToTab, removeWidgetFromTab, clearWidgets, activeArchivableWidgets }
}
