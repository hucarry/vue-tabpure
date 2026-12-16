import type { AppLink, TabId, LayoutSize } from '../types/itab'
import { createUniqueId } from '../utils/id'
import type { useLinkStore } from './links'
import type { useLayoutStore } from './layout'
import type { useSidebarStore } from './sidebar'

// A folder is one desktop tile. Its children are websites, never widgets or nested folders.
export function desktopActions(
  links: ReturnType<typeof useLinkStore>,
  layout: ReturnType<typeof useLayoutStore>,
  sidebar: ReturnType<typeof useSidebarStore>,
) {
  function selection(tab: TabId, ids: string[]) {
    const selected = new Set(ids)
    return (links.linksByTab[tab] ?? []).filter(
      (item) => !item.isAdd && item.id !== 'add' && selected.has(item.id),
    )
  }
  function replace(tab: TabId, removed: AppLink[], inserted: AppLink[] = [], source?: TabId) {
    const items = (links.linksByTab[tab] ?? []).filter((item) => !removed.includes(item))
    const addIndex = items.findIndex((item) => item.isAdd)
    const occupied = new Set(items.map((item) => item.id))
    const moved = new Map<string, string>()
    const incoming = inserted.map((item) => {
      const id = occupied.has(item.id) ? createUniqueId('custom') : item.id
      if (source) moved.set('app:' + id, 'app:' + item.id)
      occupied.add(id)
      return { ...item, id }
    })
    items.splice(addIndex < 0 ? items.length : addIndex, 0, ...incoming)
    links.linksByTab[tab] = items
    layout.repackLayout(tab, source ? { source, moved } : undefined)
  }
  function folder(tab: TabId, id: string) {
    return links.linksByTab[tab]?.find((item) => item.id === id && item.children)
  }
  return {
    moveChannel(tab: TabId, delta: -1 | 1) {
      const items = sidebar.sidebarNavItems
      const from = items.findIndex((item) => item.id === tab)
      if (from < 0 || !items[from + delta]) return
      items.splice(from + delta, 0, ...items.splice(from, 1))
    },
    moveLinks(tab: TabId, ids: string[], target: TabId) {
      if (layout.layoutLocked) return
      if (tab === target || !sidebar.sidebarNavItems.some((n) => n.id === target)) return
      const chosen = selection(tab, ids)
      if (!chosen.length) return
      if (!links.linksByTab[target]) links.initializeCustomTab(target)
      replace(target, [], chosen, tab)
      replace(tab, chosen)
    },
    deleteLinks(tab: TabId, ids: string[]) {
      replace(tab, selection(tab, ids))
    },
    resizeLinks(tab: TabId, ids: string[], size: LayoutSize) {
      if (layout.layoutLocked) return
      layout.repackLayout(tab, {
        ids: new Set(selection(tab, ids).map((item) => 'app:' + item.id)),
        size,
      })
    },
    createFolder(tab: TabId, ids: string[], name: string, anchor?: string) {
      const children = selection(tab, ids)
      if (!name.trim() || !children.length || children.some((item) => item.children)) return
      const id = createUniqueId('folder')
      if (anchor && children.some((c) => c.id === anchor)) {
        const tile = layout.layouts[tab]?.find((t) => t.i === 'app:' + anchor)
        if (tile) tile.i = 'app:' + id
      }
      replace(tab, children, [{ id, label: name.trim(), className: 'icon-folder', children }])
      return id
    },
    addToFolder(tab: TabId, ids: string[], folderId: string) {
      const target = folder(tab, folderId)
      const chosen = selection(tab, ids)
      if (!target?.children || chosen.some((item) => item.children)) return
      const used = new Set(target.children.map((l) => l.id))
      for (const item of chosen) {
        const id = used.has(item.id) ? createUniqueId('custom') : item.id
        used.add(id)
        target.children.push({ ...item, id })
      }
      replace(tab, chosen)
    },
    renameFolder(tab: TabId, id: string, name: string) {
      const target = folder(tab, id)
      if (target && name.trim()) target.label = name.trim()
    },
    extractFromFolder(tab: TabId, id: string, childId?: string) {
      const target = folder(tab, id)
      if (!target?.children) return
      const extracted = target.children.filter((item) => !childId || item.id === childId)
      target.children = target.children.filter((item) => !extracted.includes(item))
      replace(tab, target.children.length ? [] : [target], extracted)
    },
  }
}
