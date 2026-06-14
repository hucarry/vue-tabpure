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

  function sanitizeLayoutItem(item: unknown): Layout[number] | null {
    if (!item || typeof item !== 'object') {
      return null
    }

    const layoutItem = item as Partial<Record<keyof Layout[number], unknown>>
    if (
      typeof layoutItem.i !== 'string' ||
      typeof layoutItem.x !== 'number' ||
      typeof layoutItem.y !== 'number' ||
      typeof layoutItem.w !== 'number' ||
      typeof layoutItem.h !== 'number' ||
      !Number.isFinite(layoutItem.x) ||
      !Number.isFinite(layoutItem.y) ||
      !Number.isFinite(layoutItem.w) ||
      !Number.isFinite(layoutItem.h) ||
      layoutItem.x < 0 ||
      layoutItem.y < 0 ||
      layoutItem.w <= 0 ||
      layoutItem.h <= 0
    ) {
      return null
    }

    return { ...(item as Layout[number]) }
  }

  return Object.fromEntries(
    Object.entries(value as Partial<Record<TabId, unknown>>).map(([tabId, layout]) => [
      tabId,
      Array.isArray(layout)
        ? layout
            .map(sanitizeLayoutItem)
            .filter((item): item is Layout[number] => Boolean(item))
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
