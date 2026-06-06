import type { Layout } from 'grid-layout-plus'
import type { TabId } from '../types/itab'

export const layoutsStorageKey = 'itab-layouts-by-tab'

export function cloneLayouts(layouts: Record<TabId, Layout>) {
  return Object.fromEntries(
    Object.entries(layouts).map(([tabId, layout]) => [
      tabId,
      layout.map((item) => ({ ...item })),
    ])
  ) as Record<TabId, Layout>
}

function sanitizeSavedLayouts(value: unknown) {
  if (!value || typeof value !== 'object') {
    return {}
  }

  return Object.fromEntries(
    Object.entries(value as Partial<Record<TabId, unknown>>).map(([tabId, layout]) => [
      tabId,
      Array.isArray(layout)
        ? layout
            .filter((item) => item && typeof item === 'object' && typeof item.i === 'string')
            .map((item) => ({ ...(item as Layout[number]) }))
        : [],
    ])
  ) as Partial<Record<TabId, Layout>>
}

export function loadLayoutsByTab(defaults: Record<TabId, Layout>) {
  try {
    const raw = localStorage.getItem(layoutsStorageKey)
    if (!raw) {
      return cloneLayouts(defaults)
    }

    return {
      ...cloneLayouts(defaults),
      ...sanitizeSavedLayouts(JSON.parse(raw)),
    } as Record<TabId, Layout>
  } catch {
    return cloneLayouts(defaults)
  }
}

export function saveLayoutsByTab(layouts: Record<TabId, Layout>) {
  localStorage.setItem(layoutsStorageKey, JSON.stringify(layouts))
}
