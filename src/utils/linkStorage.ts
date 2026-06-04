import { appLinksByTab } from '../data/itab'
import type { AppLink, TabId } from '../types/itab'

export const linksStorageKey = 'itab-links-by-tab'

export function cloneLinksByTab(linksByTab: Record<TabId, AppLink[]>) {
  return Object.fromEntries(
    Object.entries(linksByTab).map(([tabId, links]) => [tabId, links.map((link) => ({ ...link }))])
  ) as Record<TabId, AppLink[]>
}

export function loadLinksByTab() {
  try {
    const raw = localStorage.getItem(linksStorageKey)
    if (!raw) {
      return cloneLinksByTab(appLinksByTab)
    }

    return {
      ...cloneLinksByTab(appLinksByTab),
      ...JSON.parse(raw),
    } as Record<TabId, AppLink[]>
  } catch {
    return cloneLinksByTab(appLinksByTab)
  }
}

export function saveLinksByTab(linksByTab: Record<TabId, AppLink[]>) {
  localStorage.setItem(linksStorageKey, JSON.stringify(linksByTab))
}
