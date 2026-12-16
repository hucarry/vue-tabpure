import type { DesktopLayout as Layout } from '../types/itab'
import type { TabId } from '../types/itab'

export interface LayoutRecoveryPoint {
  id: string
  tab: TabId
  cols: number
  label: string
  createdAt: number
  layout: Layout
}

// Treat persisted/imported snapshots as untrusted. Only retain bounded geometry.
export function loadLayoutRecoveryPoints(value: unknown): LayoutRecoveryPoint[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const points: LayoutRecoveryPoint[] = []
  for (const point of value) {
    if (
      !point ||
      typeof point !== 'object' ||
      typeof point.id !== 'string' ||
      !point.id ||
      seen.has(point.id) ||
      typeof point.tab !== 'string' ||
      typeof point.label !== 'string' ||
      !Number.isSafeInteger(point.createdAt) ||
      point.createdAt < 0 ||
      ![12, 8, 6, 4, 3].includes(point.cols) ||
      !Array.isArray(point.layout) ||
      point.layout.length > 5000
    )
      continue
    const ids = new Set<string>()
    const layout: Layout = []
    let valid = true
    for (const item of point.layout) {
      if (
        !item ||
        typeof item.i !== 'string' ||
        ids.has(item.i) ||
        ![item.x, item.y, item.w, item.h].every(Number.isSafeInteger) ||
        item.x < 0 ||
        item.y < 0 ||
        item.y > 100000 ||
        item.w < 1 ||
        item.h < 1 ||
        item.h > 100 ||
        item.x + item.w > point.cols
      ) {
        valid = false
        break
      }
      ids.add(item.i)
      layout.push({ i: item.i, x: item.x, y: item.y, w: item.w, h: item.h })
    }
    if (!valid) continue
    seen.add(point.id)
    points.push({
      id: point.id,
      tab: point.tab as TabId,
      cols: point.cols,
      label: point.label.slice(0, 40),
      createdAt: point.createdAt,
      layout,
    })
    if (points.length === 20) break
  }
  return points
}
