import { beforeEach, describe, expect, it } from 'vitest'
import type { DesktopLayout as Layout } from '../types/itab'
import type { TabId } from '../types/itab'
import {
  cloneLayouts,
  layoutsStorageKey,
  loadLayoutsByTab,
  saveLayoutsByTab,
} from '../utils/layoutStorage'

const defaultLayouts = {
  office: [{ i: 'app:default', x: 0, y: 0, w: 1, h: 1 }],
  search: [],
  favorite: [],
  games: [],
  shopping: [],
  code: [],
  cloud: [],
  school: [],
} as Record<TabId, Layout>

describe('layoutStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('loads a cloned default layout map when storage is empty', () => {
    const layouts = loadLayoutsByTab(defaultLayouts)

    expect(layouts.office).toEqual(defaultLayouts.office)
    expect(layouts.office).not.toBe(defaultLayouts.office)
    expect(layouts.office[0]).not.toBe(defaultLayouts.office[0])
  })

  it('keeps valid saved layout items', () => {
    localStorage.setItem(
      layoutsStorageKey,
      JSON.stringify({
        office: [{ i: 'app:custom', x: 1, y: 2, w: 2, h: 1, minW: 1 }],
      }),
    )

    expect(loadLayoutsByTab(defaultLayouts).office).toEqual([
      { i: 'app:custom', x: 1, y: 2, w: 2, h: 1, minW: 1 },
    ])
  })

  it('filters malformed saved layout items', () => {
    localStorage.setItem(
      layoutsStorageKey,
      JSON.stringify({
        office: [
          { i: 'app:valid', x: 0, y: 0, w: 1, h: 1 },
          { i: 'app:string-x', x: '0', y: 0, w: 1, h: 1 },
          { i: 'app:negative', x: -1, y: 0, w: 1, h: 1 },
          { i: 'app:zero-width', x: 0, y: 0, w: 0, h: 1 },
          { x: 0, y: 0, w: 1, h: 1 },
        ],
      }),
    )

    expect(loadLayoutsByTab(defaultLayouts).office).toEqual([
      { i: 'app:valid', x: 0, y: 0, w: 1, h: 1 },
    ])
  })

  it('falls back to defaults when storage is invalid JSON', () => {
    localStorage.setItem(layoutsStorageKey, '{broken')

    expect(loadLayoutsByTab(defaultLayouts).office).toEqual(defaultLayouts.office)
  })

  it('saves layouts to localStorage', () => {
    const layouts = cloneLayouts(defaultLayouts)

    saveLayoutsByTab(layouts)

    expect(localStorage.getItem(layoutsStorageKey)).toContain('"office"')
  })
})
