import { describe, expect, it } from 'vitest'
import type { DesktopLayout } from '../types/itab'
import { placeDesktopGroup, previewDesktopDrop, reorderLayoutFlow } from '../utils/layout'

const layout: DesktopLayout = [
  { i: 'app:a', x: 0, y: 0, w: 1, h: 1 },
  { i: 'app:b', x: 1, y: 0, w: 2, h: 1 },
  { i: 'component:calendar#1', x: 3, y: 0, w: 2, h: 2 },
  { i: 'app:add', x: 5, y: 0, w: 1, h: 1 },
]
describe('desktop drag ordering', () => {
  it('inserts before and after the hovered item in visual order and keeps tile sizes', () => {
    expect(reorderLayoutFlow(layout, 6, ['app:a'], 'app:b', false).map((x) => x.i)).toEqual([
      'app:a',
      'app:b',
      'component:calendar#1',
      'app:add',
    ])
    const after = reorderLayoutFlow(layout, 6, ['app:a'], 'app:b', true)
    expect(after.map((x) => x.i)).toEqual(['app:b', 'app:a', 'component:calendar#1', 'app:add'])
    expect(after[0]).toMatchObject({ w: 2, h: 1 })
    expect(after[2]).toMatchObject({ w: 2, h: 2 })
  })
  it('moves a selected group together and avoids half-placed wide tiles at narrow breakpoints', () => {
    const moved = reorderLayoutFlow(layout, 3, ['app:a', 'app:b'], 'component:calendar#1', true)
    expect(moved.map((x) => x.i)).toEqual(['component:calendar#1', 'app:a', 'app:b', 'app:add'])
    expect(moved[0]).toMatchObject({ w: 2, h: 2 })
    expect(moved[3]).toMatchObject({ x: 2, y: 1 })
  })
  it('ignores self targets and unknown targets', () => {
    expect(reorderLayoutFlow(layout, 6, ['app:a'], 'app:a', true)).toEqual(layout)
    expect(reorderLayoutFlow(layout, 6, ['app:a'], 'missing', true)).toEqual(layout)
  })

  it('keeps free-placement groups within columns and prevents overlap at narrow breakpoints', () => {
    const source: DesktopLayout = [
      { i: 'app:a', x: 0, y: 0, w: 1, h: 1 },
      { i: 'app:b', x: 1, y: 0, w: 2, h: 1 },
      { i: 'component:calendar#1', x: 0, y: 1, w: 2, h: 2 },
      { i: 'app:add', x: 2, y: 2, w: 1, h: 1 },
    ]

    for (const cols of [2, 3, 4]) {
      const result = placeDesktopGroup(source, cols, ['app:a', 'app:b'], cols - 1, 0)
      const occupied = new Set<string>()
      expect(result.map((item) => item.i).sort()).toEqual(source.map((item) => item.i).sort())
      for (const item of result) {
        expect(item.x).toBeGreaterThanOrEqual(0)
        expect(item.x + item.w).toBeLessThanOrEqual(cols)
        for (let x = item.x; x < item.x + item.w; x++)
          for (let y = item.y; y < item.y + item.h; y++) {
            const cell = `${x},${y}`
            expect(occupied.has(cell)).toBe(false)
            occupied.add(cell)
          }
      }
    }
  })

  it('cascades displaced multi-cell tiles right behind instead of pushing them to the end', () => {
    const source: DesktopLayout = [
      { i: 'app:tall', x: 0, y: 0, w: 1, h: 2 },
      { i: 'app:b', x: 1, y: 0, w: 1, h: 1 },
      { i: 'app:c', x: 2, y: 0, w: 1, h: 1 },
      { i: 'app:d', x: 1, y: 1, w: 1, h: 1 },
      { i: 'app:moved', x: 3, y: 0, w: 1, h: 1 },
    ]
    const result = placeDesktopGroup(source, 4, ['app:moved'], 0, 0)
    expect(result.find((item) => item.i === 'app:moved')).toMatchObject({ x: 0, y: 0 })
    expect(result.find((item) => item.i === 'app:tall')).toMatchObject({ x: 1, y: 0 })
    expect(result.find((item) => item.i === 'app:b')).toMatchObject({ x: 2, y: 0 })
    expect(result.find((item) => item.i === 'app:c')).toMatchObject({ x: 3, y: 0 })
    expect(result.find((item) => item.i === 'app:d')).toMatchObject({ x: 2, y: 1 })
  })

  it('reflows neighboring icons into vacated cells when dropping onto a different-size item in free mode', () => {
    const source: DesktopLayout = [
      { i: 'app:xhs', x: 0, y: 0, w: 1, h: 1 },
      { i: 'app:bilibili', x: 1, y: 0, w: 1, h: 2 },
      { i: 'app:wall', x: 2, y: 0, w: 1, h: 1 },
      { i: 'app:gmap', x: 0, y: 1, w: 1, h: 1 },
      { i: 'app:notes', x: 2, y: 1, w: 1, h: 1 },
    ]
    const result = previewDesktopDrop(source, 3, ['app:xhs'], 1, 0, 0, true)
    expect(result.find((item) => item.i === 'app:bilibili')).toMatchObject({ x: 0, y: 0 })
    expect(result.find((item) => item.i === 'app:xhs')).toMatchObject({ x: 1, y: 0 })
    expect(result.find((item) => item.i === 'app:gmap')).toMatchObject({ x: 1, y: 1 })
  })
})
