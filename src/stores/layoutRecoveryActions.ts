import type { DesktopLayout as Layout } from '../types/itab'
import type { Ref } from 'vue'
import type { TabId } from '../types/itab'
import type { LayoutBreakpoint } from './layoutResponsive'
import type { LayoutRecoveryPoint } from '../utils/layoutRecovery'
import { compactLayoutFlow } from '../utils/layout'
import { createUniqueId } from '../utils/id'

interface LayoutRecoveryContext {
  points: Ref<LayoutRecoveryPoint[]>
  layouts: Ref<Record<TabId, Layout>>
  activeTab: Ref<TabId>
  currentCols: Ref<LayoutBreakpoint>
  layoutLocked: Ref<boolean>
  hasTab: (tabId: TabId) => boolean
  updateLayout: (tabId: TabId, layout: Layout) => void
}

export function createLayoutRecoveryActions(context: LayoutRecoveryContext) {
  const { points, layouts, activeTab, currentCols, layoutLocked } = context

  function saveLayoutRecoveryPoint(tabId: TabId, label = '手动保存') {
    if (!context.hasTab(tabId)) return
    const point: LayoutRecoveryPoint = {
      id: createUniqueId('layout'),
      tab: tabId,
      cols: currentCols.value,
      label: label.trim().slice(0, 40) || '手动保存',
      createdAt: Date.now(),
      layout: (layouts.value[tabId] ?? []).map(({ i, x, y, w, h }) => ({ i, x, y, w, h })),
    }
    points.value = [point, ...points.value].slice(0, 20)
    return point.id
  }

  function arrangeLayout(tabId: TabId) {
    if (layoutLocked.value) return false
    saveLayoutRecoveryPoint(tabId, '整理前自动保存')
    layouts.value[tabId] = compactLayoutFlow(layouts.value[tabId] ?? [], currentCols.value)
    return true
  }

  function restoreLayoutRecoveryPoint(id: string) {
    if (layoutLocked.value) return false
    const point = points.value.find((candidate) => candidate.id === id)
    if (!point || point.cols !== currentCols.value || point.tab !== activeTab.value) return false
    saveLayoutRecoveryPoint(point.tab, '恢复前自动保存')
    context.updateLayout(point.tab, point.layout)
    return true
  }

  function deleteLayoutRecoveryPoint(id: string) {
    points.value = points.value.filter((point) => point.id !== id)
  }

  return {
    saveLayoutRecoveryPoint,
    arrangeLayout,
    restoreLayoutRecoveryPoint,
    deleteLayoutRecoveryPoint,
  }
}
