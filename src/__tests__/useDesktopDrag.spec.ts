import { afterEach, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import type { DesktopLayout } from '../types/itab'
import type { useItabStore } from '../stores/itab'
import { useDesktopDrag } from '../composables/useDesktopDrag'

afterEach(() => vi.restoreAllMocks())

it('translates a CSS Grid item by the pointer delta from its static cell', () => {
  const stage = document.createElement('section')
  const grid = document.createElement('div')
  const tile = document.createElement('div')
  tile.dataset.desktopItem = 'app:a'
  grid.append(tile)
  stage.append(grid)
  document.body.append(stage)

  const rect = (left: number, top: number, width: number, height: number) =>
    ({
      left,
      top,
      right: left + width,
      bottom: top + height,
      width,
      height,
      x: left,
      y: top,
      toJSON: () => null,
    }) as DOMRect

  vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 400, 300))
  vi.spyOn(grid, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 400, 300))
  vi.spyOn(tile, 'getBoundingClientRect').mockReturnValue(rect(100, 0, 80, 80))

  const layout: DesktopLayout = [
    { i: 'app:a', x: 1, y: 0, w: 1, h: 1 },
    { i: 'app:b', x: 2, y: 0, w: 1, h: 1 },
  ]
  const store = {
    activeTab: 'office',
    layoutLocked: false,
    freeLayout: false,
    linksByTab: { office: [] },
  } as unknown as ReturnType<typeof useItabStore>
  const commit = vi.fn()
  const drag = useDesktopDrag(
    ref(stage),
    ref([]),
    store,
    {
      layout,
      colNum: 4,
      spacing: 0,
      rowHeight: 80,
      rowGap: 0,
      activeTab: 'office',
      iconSize: 80,
    },
    commit,
  )

  drag.start(tile, 120, 20)
  drag.move(140, 50)

  expect(tile.style.getPropertyValue('--lift-x')).toBe('20px')
  expect(tile.style.getPropertyValue('--lift-y')).toBe('30px')
  drag.cancel()
  expect(tile.style.getPropertyValue('--lift-x')).toBe('')
  expect(tile.style.getPropertyValue('--lift-y')).toBe('')
  stage.remove()
})
