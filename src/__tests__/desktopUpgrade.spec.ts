import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useItabStore } from '../stores/itab'
import { loadLayoutRecoveryPoints } from '../utils/layoutRecovery'

function boot() {
  setActivePinia(createPinia())
  return useItabStore()
}
beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())
it('locks layout geometry and moves, persists lock, and unlocks without losing content', async () => {
  const s = boot()
  s.activeTab = 'search'
  const old = JSON.stringify(s.layouts.search),
    links = JSON.stringify(s.linksByTab.search)
  const point = s.saveLayoutRecoveryPoint('search')!
  s.layoutLocked = true
  s.updateLayout('search', [])
  s.resizeLinks('search', ['google'], '2x2')
  s.setItemSize('search', 'app:google', '2x2')
  s.moveLinks('search', ['google'], 'office')
  expect(s.arrangeLayout('search')).toBe(false)
  expect(s.restoreLayoutRecoveryPoint(point)).toBe(false)
  expect(JSON.stringify(s.layouts.search)).toBe(old)
  expect(JSON.stringify(s.linksByTab.search)).toBe(links)
  await nextTick()
  expect(boot().layoutLocked).toBe(true)
  s.layoutLocked = false
  s.resizeLinks('search', ['google'], '2x2')
  expect(s.layouts.search.find((i) => i.i === 'app:google')?.w).toBe(2)
})
it('saves and restores geometry with automatic safety checkpoints, preserving deleted/added content', async () => {
  const s = boot()
  s.activeTab = 'search'
  const point = s.saveLayoutRecoveryPoint('search', 'before')!
  s.resizeLinks('search', ['google'], '2x2')
  s.deleteLinks('search', ['bing'])
  s.addLinkToTab('search', { label: 'new', url: 'https://example.org/' })
  expect(s.restoreLayoutRecoveryPoint(point)).toBe(true)
  expect(s.layouts.search.find((i) => i.i === 'app:google')?.w).toBe(1)
  expect(s.linksByTab.search.some((l) => l.id === 'bing')).toBe(false)
  expect(s.linksByTab.search.some((l) => l.label === 'new')).toBe(true)
  expect(s.layoutRecoveryPoints[0]?.label).toBe('恢复前自动保存')
  await nextTick()
  expect(boot().layoutRecoveryPoints.length).toBe(2)
})
it('rejects cross-channel and wrong-column restores, arranges safely, and caps points at 20', () => {
  const s = boot()
  s.activeTab = 'search'
  const id = s.saveLayoutRecoveryPoint('search')!
  s.activeTab = 'office'
  expect(s.restoreLayoutRecoveryPoint(id)).toBe(false)
  s.activeTab = 'search'
  s.updateLayoutCols(6)
  expect(s.restoreLayoutRecoveryPoint(id)).toBe(false)
  expect(s.arrangeLayout('search')).toBe(true)
  expect(s.layoutRecoveryPoints[0]?.cols).toBe(6)
  expect(s.layoutRecoveryPoints[0]?.label).toBe('整理前自动保存')
  for (let i = 0; i < 25; i++) s.saveLayoutRecoveryPoint('search', String(i))
  expect(s.layoutRecoveryPoints).toHaveLength(20)
  const first = s.layoutRecoveryPoints[0]!.id
  s.deleteLayoutRecoveryPoint(first)
  expect(s.layoutRecoveryPoints).toHaveLength(19)
})
it('removes custom channel checkpoints with the deleted channel', () => {
  const s = boot()
  s.createSidebarNavItem({ icon: 'home', label: 'new' })
  const tab = s.activeTab
  s.saveLayoutRecoveryPoint(tab)
  s.deleteSidebarNavItem(tab)
  expect(s.layoutRecoveryPoints.some((p) => p.tab === tab)).toBe(false)
})
it('validates imported geometry and strips unrelated attributes', () => {
  const valid = {
    id: 'p',
    tab: 'office',
    label: 'x',
    cols: 12,
    createdAt: 1,
    layout: [{ i: 'app:a', x: 0, y: 0, w: 1, h: 1, static: true }],
  }
  expect(loadLayoutRecoveryPoints([valid])[0]?.layout[0]).not.toHaveProperty('static')
  const bad = [
    null,
    {},
    { ...valid, id: 'bad', layout: [{ i: 'a', x: -1, y: 0, w: 1, h: 1 }] },
    { ...valid, cols: 0 },
    { ...valid, createdAt: NaN },
  ]
  expect(loadLayoutRecoveryPoints(bad)).toEqual([])
  expect(loadLayoutRecoveryPoints([valid, valid])).toHaveLength(1)
})
