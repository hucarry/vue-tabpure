import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useItabStore } from '../stores/itab'
import { hasUnsavedChanges, retrySaving } from '../utils/storageAdapter'
import { appLinksByTab } from '../data/itab'
import { isSafeUrl } from '../utils/url'
import { generateLayout } from '../utils/layout'

function boot(cols = 12) {
  setActivePinia(createPinia())
  const s = useItabStore()
  s.updateLayoutCols(cols)
  return s
}
describe('desktop state', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => {
    vi.restoreAllMocks()
    retrySaving()
  })
  it('has a valid destination for every built-in website', () => {
    for (const link of Object.values(appLinksByTab).flat())
      if (!link.isAdd) expect(isSafeUrl(link.url), link.label).toBe(true)
  })
  it('reconciles added and removed links at every width', async () => {
    const s = boot()
    await nextTick()
    s.updateLayoutCols(6)
    await nextTick()
    s.addLinkToTab('office', { label: 'Example', url: 'https://example.org' })
    await nextTick()
    const id = 'app:' + s.linksByTab.office.find((l) => l.label === 'Example')!.id
    for (const cols of [12, 8, 4, 3, 6]) {
      s.updateLayoutCols(cols)
      expect(s.layouts.office.some((l) => l.i === id)).toBe(true)
    }
    s.removeItem('office', id)
    await nextTick()
    expect(boot().layouts.office.some((i) => i.i === id)).toBe(false)
  })
  it('opens the first available channel each time, including after removing home', async () => {
    const s = boot()
    s.deleteSidebarNavItem('office')
    await nextTick()
    const restored = boot()
    expect(restored.activeTab).toBe(restored.sidebarNavItems[0]?.id)
    restored.activeTab = 'games'
    await nextTick()
    expect(restored.activeTab).toBe('games')
    localStorage.setItem('itab-active-tab', JSON.stringify('games'))
    expect(boot().activeTab).toBe(restored.sidebarNavItems[0]?.id)
  })
  it('keeps dragged coordinates independently for each width, even on reload', async () => {
    const s = boot()
    await nextTick()
    s.updateLayoutCols(6)
    await nextTick()
    const layout = s.layouts.search.map((i) => ({ ...i }))
    const a = layout.find((l) => l.i === 'app:google')!,
      b = layout.find((l) => l.i === 'app:baidu')!
    ;[a.x, b.x] = [b.x, a.x]
    ;[a.y, b.y] = [b.y, a.y]
    s.updateLayout('search', layout)
    await nextTick()
    s.updateLayoutCols(12)
    await nextTick()
    s.updateLayoutCols(6)
    await nextTick()
    expect(boot(6).layouts.search.find((i) => i.i === a.i)).toMatchObject({ x: a.x, y: a.y })
  })
  it('keeps wide widgets and resized links within three columns without losing desktop sizes', () => {
    const layout = generateLayout([], 3, [{ id: 'component:test', w: 4, h: 2 }])
    expect(layout[0]?.w).toBe(3)
    const s = boot(3)
    s.setItemSize('office', 'app:github', '2x4')
    const cells = new Set<string>()
    for (const i of s.layouts.office) {
      expect(i.x + i.w).toBeLessThanOrEqual(3)
      for (let x = i.x; x < i.x + i.w; x++)
        for (let y = i.y; y < i.y + i.h; y++) {
          const cell = `${x},${y}`
          expect(cells.has(cell)).toBe(false)
          cells.add(cell)
        }
    }
    s.updateLayoutCols(12)
    expect(s.layouts.office.find((i) => i.i === 'app:github')?.w).toBe(4)
  })
  it('retains the latest unsaved snapshot and retries when storage is available', async () => {
    const s = boot()
    await nextTick()
    const failure = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    s.addLinkToTab('office', { label: 'First' })
    await nextTick()
    s.addLinkToTab('office', { label: 'Second' })
    await nextTick()
    expect(hasUnsavedChanges()).toBe(true)
    failure.mockRestore()
    retrySaving()
    expect(hasUnsavedChanges()).toBe(false)
    expect(boot().linksByTab.office.map((l) => l.label)).toEqual(
      expect.arrayContaining(['First', 'Second']),
    )
  })
})
