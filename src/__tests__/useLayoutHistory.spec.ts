import { computed, effectScope, nextTick, ref } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import type { DesktopLayout as Layout } from '../types/itab'
import type { TabId } from '../types/itab'
import { useLayoutHistory } from '../composables/useLayoutHistory'

function setup() {
  vi.useFakeTimers()
  const scope = effectScope()
  const tab = ref<TabId>('office')
  const cols = ref(12)
  const item = (x: number) => ({ i: 'app:a', x, y: 0, w: 1, h: 1 })
  const grid = ref<Layout>([item(0)])
  const layout = computed({ get: () => grid.value, set: (value: Layout) => (grid.value = value) })
  const history = scope.run(() => useLayoutHistory(tab, layout, cols))!
  const move = async (x: number) => {
    grid.value[0]!.x = x
    await nextTick()
  }
  return { ...history, tab, cols, grid, move, stop: () => scope.stop() }
}
afterEach(() => vi.useRealTimers())
it('groups drag updates, supports immediate undo, and clears redo on a new edit', async () => {
  const h = setup()
  expect(h.canUndo.value).toBe(false)
  await h.move(1)
  await h.move(2)
  expect(h.undo()).toBe(true)
  expect(h.grid.value[0]?.x).toBe(0)
  expect(h.canRedo.value).toBe(true)
  expect(h.redo()).toBe(true)
  expect(h.grid.value[0]?.x).toBe(2)
  h.undo()
  await h.move(3)
  vi.advanceTimersByTime(250)
  expect(h.canRedo.value).toBe(false)
  expect(h.canUndo.value).toBe(true)
  h.stop()
})
it.each(['channel', 'columns'])('flushes pending changes before switching %s', async (mode) => {
  const h = setup()
  await h.move(2)
  if (mode === 'channel') h.tab.value = 'search'
  else h.cols.value = 8
  await h.move(1)
  expect(h.undo()).toBe(false)
  h.tab.value = 'office'
  h.cols.value = 12
  await h.move(2)
  expect(h.undo()).toBe(true)
  expect(h.grid.value[0]?.x).toBe(0)
  h.stop()
})
it('invalidates both stacks on structural changes', async () => {
  const h = setup()
  await h.move(1)
  vi.advanceTimersByTime(250)
  await h.move(2)
  h.undo()
  h.grid.value = []
  await nextTick()
  expect(h.undo()).toBe(false)
  expect(h.redo()).toBe(false)
  h.stop()
})
it('keeps only 50 changes and disposes pending updates', async () => {
  const h = setup()
  for (let i = 1; i <= 51; i++) {
    await h.move(i % 10)
    vi.advanceTimersByTime(250)
  }
  for (let i = 0; i < 50; i++) expect(h.undo()).toBe(true)
  expect(h.undo()).toBe(false)
  expect(h.grid.value[0]?.x).toBe(1)
  await h.move(3)
  h.stop()
  vi.advanceTimersByTime(250)
  expect(h.canUndo.value).toBe(false)
})
