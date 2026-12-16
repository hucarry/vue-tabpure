import { describe, expect, it } from 'vitest'
import type { DesktopLayout as Layout } from '../types/itab'
import type { AppLink } from '../types/itab'
import { compactLayoutFlow, generateLayout, type WidgetLayoutDefinition } from '../utils/layout'

const links: AppLink[] = [
  { id: 'alpha', label: 'Alpha', className: 'icon-image' },
  { id: 'beta', label: 'Beta', className: 'icon-image' },
  { id: 'add', label: '添加图标', className: 'icon-add', isAdd: true },
]

const widgets: WidgetLayoutDefinition[] = [{ id: 'component:notes', w: 2, h: 2 }]

describe('generateLayout', () => {
  it('keeps existing valid item positions', () => {
    const existingLayout: Layout = [
      { i: 'component:notes', x: 0, y: 0, w: 2, h: 2 },
      { i: 'app:alpha', x: 2, y: 0, w: 1, h: 1 },
      { i: 'app:beta', x: 3, y: 0, w: 1, h: 1 },
      { i: 'app:add', x: 4, y: 0, w: 1, h: 1 },
    ]

    const layout = generateLayout(links, 6, widgets, existingLayout)

    expect(layout.find((item) => item.i === 'component:notes')).toMatchObject({
      x: 0,
      y: 0,
      w: 2,
      h: 2,
    })
    expect(layout.find((item) => item.i === 'app:alpha')).toMatchObject({ x: 2, y: 0 })
  })

  it('adds missing links without discarding preserved item sizes', () => {
    const existingLayout: Layout = [
      { i: 'app:alpha', x: 0, y: 0, w: 2, h: 1 },
      { i: 'app:add', x: 2, y: 0, w: 1, h: 1 },
    ]

    const layout = generateLayout(links, 4, [], existingLayout)

    expect(layout.find((item) => item.i === 'app:alpha')).toMatchObject({ w: 2, h: 1 })
    expect(layout.some((item) => item.i === 'app:beta')).toBe(true)
  })

  it('places the add button after regular app links', () => {
    const layout = generateLayout(links, 4)
    const addIndex = layout.findIndex((item) => item.i === 'app:add')
    const betaIndex = layout.findIndex((item) => item.i === 'app:beta')

    expect(addIndex).toBeGreaterThan(betaIndex)
  })

  it('clamps and pushes items down when columns shrink to avoid overlap and jiggling', () => {
    const existingLayout: Layout = [
      { i: 'component:notes', x: 4, y: 0, w: 2, h: 2 },
      { i: 'app:alpha', x: 0, y: 0, w: 1, h: 1 },
      { i: 'app:beta', x: 2, y: 1, w: 1, h: 1 },
    ]

    const layout = generateLayout(links, 4, widgets, existingLayout)

    expect(layout.find((item) => item.i === 'component:notes')).toMatchObject({
      x: 2,
      y: 0,
      w: 2,
      h: 2,
    })
    expect(layout.find((item) => item.i === 'app:alpha')).toMatchObject({
      x: 0,
      y: 0,
    })
    expect(layout.find((item) => item.i === 'app:beta')).toMatchObject({
      x: 2,
      y: 2,
    })
  })

  it('reconciles large layouts once per unique instance while preserving size and position', () => {
    const largeLinks: AppLink[] = Array.from({ length: 480 }, (_, index) => ({
      id: 'site-' + index,
      label: 'Site ' + index,
      className: 'icon-image',
    }))
    const largeWidgets: WidgetLayoutDefinition[] = Array.from({ length: 48 }, (_, index) => ({
      id: 'component:notes',
      instanceId: 'component:notes#instance-' + index,
      w: index % 2 === 0 ? 2 : 1,
      h: index % 3 === 0 ? 2 : 1,
    }))
    const previous = generateLayout(largeLinks, 12, largeWidgets)
    const previousById = new Map(previous.map((tile) => [tile.i, tile]))
    const appended: AppLink = { id: 'site-new', label: 'New site', className: 'icon-image' }
    const next = generateLayout(
      [...largeLinks, largeLinks[20]!, appended],
      12,
      [...largeWidgets, largeWidgets[10]!],
      previous,
    )
    const seen = new Set<string>()
    const cells = new Set<string>()

    expect(next).toHaveLength(previous.length + 1)
    for (const tile of next) {
      expect(seen.has(String(tile.i))).toBe(false)
      seen.add(String(tile.i))
      const prior = previousById.get(tile.i)
      if (prior) expect(tile).toMatchObject({ x: prior.x, y: prior.y, w: prior.w, h: prior.h })
      expect(tile.x + tile.w).toBeLessThanOrEqual(12)
      for (let x = tile.x; x < tile.x + tile.w; x++)
        for (let y = tile.y; y < tile.y + tile.h; y++) {
          const cell = x + ',' + y
          expect(cells.has(cell)).toBe(false)
          cells.add(cell)
        }
    }
    expect(next.find((tile) => tile.i === 'app:site-new')).toBeDefined()
  })
})

describe('compactLayoutFlow', () => {
  it('shifts following items left and up into removed gaps while keeping app:add last', () => {
    const remaining: Layout = [
      { i: 'app:a', x: 0, y: 0, w: 1, h: 1 },
      // 模拟删除了 (1, 0) 的图标
      { i: 'app:c', x: 2, y: 0, w: 1, h: 1 },
      { i: 'app:d', x: 3, y: 0, w: 1, h: 1 },
      { i: 'app:e', x: 0, y: 1, w: 1, h: 1 },
      { i: 'app:add', x: 1, y: 1, w: 1, h: 1 },
    ]

    const compacted = compactLayoutFlow(remaining, 4)

    expect(compacted.find((item) => item.i === 'app:a')).toMatchObject({ x: 0, y: 0 })
    expect(compacted.find((item) => item.i === 'app:c')).toMatchObject({ x: 1, y: 0 })
    expect(compacted.find((item) => item.i === 'app:d')).toMatchObject({ x: 2, y: 0 })
    expect(compacted.find((item) => item.i === 'app:e')).toMatchObject({ x: 3, y: 0 })
    expect(compacted.find((item) => item.i === 'app:add')).toMatchObject({ x: 0, y: 1 })
  })

  it('compacts items cleanly around multi-cell widgets without overlap', () => {
    const remaining: Layout = [
      { i: 'component:calendar', x: 0, y: 0, w: 2, h: 2 },
      // 模拟删除了 (2, 0) 的图标
      { i: 'app:b', x: 3, y: 0, w: 1, h: 1 },
      { i: 'app:c', x: 2, y: 1, w: 1, h: 1 },
      { i: 'app:d', x: 3, y: 1, w: 1, h: 1 },
    ]

    const compacted = compactLayoutFlow(remaining, 4)

    expect(compacted.find((item) => item.i === 'component:calendar')).toMatchObject({
      x: 0,
      y: 0,
      w: 2,
      h: 2,
    })
    expect(compacted.find((item) => item.i === 'app:b')).toMatchObject({ x: 2, y: 0 })
    expect(compacted.find((item) => item.i === 'app:c')).toMatchObject({ x: 3, y: 0 })
    expect(compacted.find((item) => item.i === 'app:d')).toMatchObject({ x: 2, y: 1 })
  })
})
