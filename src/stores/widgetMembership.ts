import { watch, type Ref } from 'vue'
import type { TabId, WidgetId } from '../types/itab'
import { createUniqueId } from '../utils/id'
import { getAvailableWidget, isOrganizer, isWidgetInstanceId } from '../widgets/registry'

interface WidgetMembershipContext {
  widgetsByTab: Ref<Record<TabId, WidgetId[]>>
  removedWidgets: Ref<WidgetId[]>
  experimentalEnabled: Ref<boolean>
  saveWidgets: () => unknown
  repackLayout: (tabId: TabId) => void
}

export function createWidgetMembershipController(context: WidgetMembershipContext) {
  const { widgetsByTab, removedWidgets } = context
  const activeOrganizers = () => Object.values(widgetsByTab.value).flat().filter(isOrganizer)

  watch(activeOrganizers, (active, previous) => {
    const detached = previous.filter((id) => !active.includes(id))
    const remaining = [...new Set([...detached, ...removedWidgets.value])].filter(
      (id) => !active.includes(id),
    )
    if (JSON.stringify(remaining) !== JSON.stringify(removedWidgets.value))
      removedWidgets.value = remaining
  })

  function addWidgetToTab(tabId: TabId, widgetId: WidgetId) {
    if (
      !isWidgetInstanceId(widgetId) ||
      !getAvailableWidget(widgetId, context.experimentalEnabled.value)
    )
      return
    if (
      widgetId.includes('#') &&
      (!removedWidgets.value.includes(widgetId) || activeOrganizers().includes(widgetId))
    )
      return

    const instanceId: WidgetId =
      removedWidgets.value.includes(widgetId) && !activeOrganizers().includes(widgetId)
        ? widgetId
        : ((widgetId + '#' + createUniqueId('instance')) as WidgetId)
    widgetsByTab.value[tabId] = [...(widgetsByTab.value[tabId] ?? []), instanceId]
    context.saveWidgets()
    context.repackLayout(tabId)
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

  return { addWidgetToTab, removeWidgetFromTab, clearWidgets, activeOrganizers }
}
