import { createPinia, disposePinia } from 'pinia'
import { nextTick } from 'vue'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { useItabStore } from '../stores/itab'
import type { TabId } from '../types/itab'

const pages: ReturnType<typeof createPinia>[] = []
afterEach(() => {
  pages.splice(0).forEach(disposePinia)
})
function boot(cols = 12) {
  const pinia = createPinia()
  pages.push(pinia)
  const store = useItabStore(pinia)
  store.updateLayoutCols(cols)
  return store
}
beforeEach(() => localStorage.clear())

it('keeps URL, image and grid position on a label-only edit, but allows explicit image removal', async () => {
  const s = boot()
  const fields = {
    url: 'https://example.org/',
    image: 'https://example.org/icon.png',
    imageFit: 'cover' as const,
  }
  s.addLinkToTab('search', { label: 'site', ...fields })
  const id = s.linksByTab.search.find((x) => x.label === 'site')!.id
  const pos = s.layouts.search.find((x) => x.i === 'app:' + id)!
  s.updateLinkInTab('search', id, { label: 'renamed' })
  await nextTick()
  const restored = boot()
  expect(restored.linksByTab.search.find((x) => x.id === id)).toMatchObject({
    ...fields,
    label: 'renamed',
  })
  expect(restored.layouts.search.find((x) => x.i === pos.i)).toMatchObject(pos)
  restored.updateLinkInTab('search', id, { label: 'text', image: undefined, iconText: 'T' })
  await nextTick()
  expect(boot().linksByTab.search.find((x) => x.id === id)?.image).toBeUndefined()
})

it('keeps distinct sizes across a narrow-screen move with a destination ID collision', async () => {
  const s = boot()
  s.resizeLinks('office', ['google'], '2x4')
  const folder = s.createFolder('office', ['baidu', 'github'], 'folder')!
  s.resizeLinks('office', [folder], '2x2')
  s.updateLayoutCols(3)
  s.moveLinks('office', ['google', folder], 'search')
  await nextTick()
  const r = boot()
  const copy = r.linksByTab.search.find((x) => x.label === 'Google' && x.id !== 'google')!
  expect(copy).toBeDefined()
  for (const cols of [12, 8, 6, 4, 3, 12]) {
    r.updateLayoutCols(cols)
    const size = (id: string) => r.layouts.search.find((x) => x.i === 'app:' + id)
    expect(size(copy.id)).toMatchObject({ w: Math.min(cols, 4), h: 2 })
    expect(size('google')).toMatchObject({ w: 1, h: 1 })
    expect(size(folder)).toMatchObject({ w: 2, h: 2 })
    const cells = new Set<string>()
    for (const tile of r.layouts.search) {
      expect(tile.x + tile.w).toBeLessThanOrEqual(cols)
      for (let x = tile.x; x < tile.x + tile.w; x++)
        for (let y = tile.y; y < tile.y + tile.h; y++) {
          const key = `${x},${y}`
          expect(cells.has(key)).toBe(false)
          cells.add(key)
        }
    }
  }
})

it.each([true, false])(
  'removes deleted channel caches and archives its organizer (sidebar first: %s)',
  async (sidebarFirst) => {
    const s = boot()
    s.createSidebarNavItem({ label: 'temp', icon: 'star' })
    const tab = s.activeTab
    s.addWidgetToTab(tab, 'component:todo')
    const todo = s.widgetsByTab[tab]![0]!
    await nextTick()
    const other = boot(4)
    await nextTick()
    s.deleteSidebarNavItem(tab)
    await nextTick()
    const keys = [
      'itab-sidebar-nav-items',
      'itab-links-by-tab',
      'itab-widgets-by-tab',
      'itab-layouts-by-tab-responsive',
      'itab-removed-organizers',
    ]
    for (const key of sidebarFirst ? keys : keys.reverse()) {
      window.dispatchEvent(new StorageEvent('storage', { key }))
      await nextTick()
    }
    await nextTick()
    expect(other.activeTab).not.toEqual(tab)
    expect(other.layouts[tab]).toBeUndefined()
    expect(other.removedWidgets).toContain(todo)
    expect(boot().removedWidgets).toContain(todo)
  },
)

it('does not leave an invalid active channel when all channels are selected for deletion', async () => {
  const s = boot()
  const tabs = s.sidebarNavItems.map((n) => n.id)
  s.activeTab = tabs[tabs.length - 1]!
  s.resetSelectedTabs(
    tabs,
    Object.fromEntries(tabs.map((id) => [id, 'delete'])) as Record<TabId, 'delete'>,
  )
  await nextTick()
  const r = boot()
  expect(r.sidebarNavItems.map((n) => n.id)).toEqual([r.activeTab])
  expect(r.linksByTab[r.activeTab]?.map((x) => x.id)).toEqual(['add'])
})

it('protects the add tile and retains one usable channel after clearing everything', async () => {
  const s = boot()
  s.removeItem('office', 'app:add')
  expect(s.linksByTab.office.some((item) => item.isAdd)).toBe(true)
  s.createSidebarNavItem({ label: 'test', icon: 'star' })
  const tab = s.activeTab
  s.clearAllChannelsAndLayouts()
  await nextTick()
  const r = boot(4)
  expect(r.sidebarNavItems.map((n) => n.id)).toEqual([r.activeTab])
  expect(r.layouts[tab]).toBeUndefined()
  expect(r.layouts[r.activeTab]?.map((x) => x.i)).toEqual(['app:add'])
})

it('validates incoming archive updates just like initial storage', async () => {
  const s = boot()
  s.addWidgetToTab('office', 'component:todo')
  await nextTick()
  const key = 'itab-removed-organizers'
  const active = s.widgetsByTab.office.find((id) => id.startsWith('component:todo'))!
  for (const [payload, expected] of [
    [
      [
        active,
        'component:todo#saved',
        'component:todo#saved',
        'component:notes#',
        'component:calendar',
        null,
      ],
      ['component:todo#saved'],
    ],
    [{ broken: true }, []],
  ] as const) {
    localStorage.setItem(key, JSON.stringify(payload))
    window.dispatchEvent(new StorageEvent('storage', { key }))
    await nextTick()
    expect(s.removedWidgets).toEqual(expected)
  }
})
