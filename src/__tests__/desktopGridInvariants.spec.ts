import { describe, expect, it } from 'vitest'
import type { AppLink, DesktopLayout } from '../types/itab'
import {
  compactLayoutFlow,
  generateLayout,
  placeDesktopGroup,
  previewDesktopDrop,
  reorderLayoutFlow,
  type WidgetLayoutDefinition,
} from '../utils/layout'

const breakpoints = [3, 4, 6, 8, 12]

function makeLinks(count: number): AppLink[] {
  return [
    ...Array.from({ length: count }, (_, index) => ({
      id: `site-${index}`,
      label: `Site ${index}`,
      className: 'icon-image',
    })),
    { id: 'add', label: '添加图标', className: 'icon-add', isAdd: true },
  ]
}

function makeWidgets(cols: number): WidgetLayoutDefinition[] {
  return Array.from({ length: 6 }, (_, index) => ({
    id: 'component:notes',
    instanceId: `component:notes#${index}`,
    w: index % 2 === 0 ? Math.min(2, cols) : 1,
    h: index % 3 === 0 ? 4 : 2,
  }))
}

function expectValidLayout(layout: DesktopLayout, cols: number, noOverlap = true) {
  const ids = layout.map((item) => String(item.i))
  expect(new Set(ids).size).toBe(ids.length)

  const occupied = new Set<string>()
  for (const item of layout) {
    expect(Number.isSafeInteger(item.x)).toBe(true)
    expect(Number.isSafeInteger(item.y)).toBe(true)
    expect(Number.isSafeInteger(item.w)).toBe(true)
    expect(Number.isSafeInteger(item.h)).toBe(true)
    expect(item.x).toBeGreaterThanOrEqual(0)
    expect(item.y).toBeGreaterThanOrEqual(0)
    expect(item.w).toBeGreaterThan(0)
    expect(item.h).toBeGreaterThan(0)
    expect(item.x + item.w).toBeLessThanOrEqual(cols)

    for (let x = item.x; x < item.x + item.w; x++) {
      for (let y = item.y; y < item.y + item.h; y++) {
        const cell = `${x},${y}`
        if (noOverlap) expect(occupied.has(cell)).toBe(false)
        occupied.add(cell)
      }
    }
  }
}

function expectSameIds(actual: DesktopLayout, expected: DesktopLayout) {
  expect(actual.map((item) => String(item.i)).sort()).toEqual(
    expected.map((item) => String(item.i)).sort(),
  )
}

describe('desktop grid layout invariants', () => {
  it.each(breakpoints)(
    'generates a bounded, unique, collision-free layout at %i columns',
    (cols) => {
      const links = makeLinks(72)
      const widgets = makeWidgets(cols)
      const layout = generateLayout(links, cols, widgets)

      expectValidLayout(layout, cols)
      expect(layout).toHaveLength(links.length + widgets.length)
      expect(layout.some((item) => item.i === 'app:add')).toBe(true)

      const repeated = generateLayout(links, cols, widgets, layout)
      expect(repeated).toEqual(layout)
    },
  )

  it('returns no layout for invalid column counts', () => {
    expect(generateLayout(makeLinks(2), 0)).toEqual([])
    expect(generateLayout(makeLinks(2), -1)).toEqual([])
    expect(generateLayout(makeLinks(2), 3.5)).toEqual([])
  })

  it.each(breakpoints)(
    'compacts layouts without losing items or creating collisions at %i columns',
    (cols) => {
      const source = generateLayout(makeLinks(28), cols, makeWidgets(cols))
      const compacted = compactLayoutFlow(source, cols)

      expectValidLayout(compacted, cols)
      expectSameIds(compacted, source)
      expect(compacted[compacted.length - 1]?.i).toBe('app:add')
      expect(compactLayoutFlow(source, cols)).toEqual(compacted)
    },
  )

  it.each(breakpoints)('reorders multi-size groups safely at %i columns', (cols) => {
    const source = generateLayout(makeLinks(24), cols, makeWidgets(cols))
    const target = source.find((item) => item.i === 'component:notes#2')
    expect(target).toBeDefined()

    for (const after of [false, true]) {
      const next = reorderLayoutFlow(
        source,
        cols,
        ['app:site-0', 'app:site-1'],
        String(target!.i),
        after,
      )
      expectValidLayout(next, cols)
      expectSameIds(next, source)
      expect(
        reorderLayoutFlow(source, cols, ['app:site-0', 'app:site-1'], String(target!.i), after),
      ).toEqual(next)
    }
  })

  it.each(breakpoints)('places free-layout groups without overlap at %i columns', (cols) => {
    const source = generateLayout(makeLinks(32), cols, makeWidgets(cols))
    const ids = ['app:site-0', 'app:site-1', 'component:notes#0']
    const next = placeDesktopGroup(source, cols, ids, cols - 1, 3)

    expectValidLayout(next, cols)
    expectSameIds(next, source)
    for (const id of ids) expect(next.some((item) => item.i === id)).toBe(true)
  })

  it.each(breakpoints)(
    'keeps drag previews valid for free and flow placement at %i columns',
    (cols) => {
      const source = generateLayout(makeLinks(20), cols, makeWidgets(cols))
      const target = source.find((item) => item.i === 'component:notes#2')!
      const movingIds = ['app:site-0', 'app:site-1']
      const x = Math.min(cols - 1, target.x)
      const y = target.y

      const freePreview = previewDesktopDrop(source, cols, movingIds, x, y, 0, true)
      const flowPreview = previewDesktopDrop(source, cols, movingIds, x, y, -1, false)

      expectValidLayout(freePreview, cols)
      expectValidLayout(flowPreview, cols)
      expectSameIds(freePreview, source)
      expectSameIds(flowPreview, source)
    },
  )
})
