import { computed, type Component } from 'vue'
import type { Layout } from 'grid-layout-plus'
import AppIconTile from '../components/itab/AppIconTile.vue'
import { layoutSizeMap } from '../constants/itab'
import type { AppLink, LayoutSize, TabId } from '../types/itab'
import { useWidgetPreferencesStore } from '../stores/widgetPreferences'
import { getAvailableWidget } from '../widgets/registry'

interface GridItemsStore {
  activeTab: TabId
  linksByTab: Record<TabId, AppLink[]>
}

// 缓存fallback link对象，避免重复创建
const fallbackLinkCache = new Map<string, AppLink>()

export function useGridItems(store: GridItemsStore) {
  const preferences = useWidgetPreferencesStore()
  const activeLinks = computed(
    () => new Map((store.linksByTab?.[store.activeTab] ?? []).map((link) => [link.id, link])),
  )
  function getAppLink(itemId: string): AppLink | null {
    if (!itemId.startsWith('app:')) {
      return null
    }

    const id = itemId.replace('app:', '')
    const found = activeLinks.value.get(id)
    if (found) {
      return found
    }

    // Fallback: search across all tabs in linksByTab
    if (store.linksByTab) {
      for (const links of Object.values(store.linksByTab)) {
        if (Array.isArray(links)) {
          const match = links.find((link) => link.id === id)
          if (match) return match
        }
      }
    }

    // 使用缓存的fallback对象
    if (fallbackLinkCache.has(id)) {
      return fallbackLinkCache.get(id)!
    }

    // Fallback: Return a default safe link object so tile never receives null
    const fallbackLink: AppLink = {
      id,
      label: id.charAt(0).toUpperCase() + id.slice(1),
      className: 'icon-image',
      iconText: id.slice(0, 2).toUpperCase(),
    }

    fallbackLinkCache.set(id, fallbackLink)
    return fallbackLink
  }

  function getWidgetComponent(itemId: string): Component | null {
    if (itemId.startsWith('component:')) {
      return getAvailableWidget(itemId, preferences.experimentalEnabled)?.component ?? null
    }
    return AppIconTile
  }

  function getWidgetProps(item: Layout[number]) {
    if (String(item.i).startsWith('component:')) {
      return {
        widgetId: String(item.i),
      }
    }
    return {
      link: getAppLink(String(item.i)),
    }
  }

  function getLayoutSize(item: Layout[number]): LayoutSize {
    if (item.w === 3 && item.h === 2) return '2x4'
    for (const [key, size] of Object.entries(layoutSizeMap) as [
      LayoutSize,
      { w: number; h: number },
    ][]) {
      if (size.w === item.w && size.h === item.h) {
        return key
      }
    }
    return '1x1'
  }

  return {
    getAppLink,
    getWidgetComponent,
    getWidgetProps,
    getLayoutSize,
  }
}
