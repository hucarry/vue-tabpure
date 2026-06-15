import { beforeEach, describe, expect, it } from 'vitest'
import { getDefaultWidgetsByTab } from '../widgets/registry'
import {
  cloneWidgetsByTab,
  loadWidgetsByTab,
  saveWidgetsByTab,
  widgetsStorageKey,
} from '../utils/widgetStorage'

describe('widgetStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('loads a cloned default widget map when storage is empty', () => {
    const defaults = getDefaultWidgetsByTab()
    const widgets = loadWidgetsByTab()

    expect(widgets.office).toEqual(defaults.office)
    expect(widgets.office).not.toBe(defaults.office)
  })

  it('uses saved widgets as the source of truth for saved tabs', () => {
    localStorage.setItem(
      widgetsStorageKey,
      JSON.stringify({
        search: ['component:notes'],
      }),
    )

    const widgets = loadWidgetsByTab()

    expect(widgets.search).toEqual(['component:notes'])
  })

  it('keeps saved empty widget lists empty after reload', () => {
    localStorage.setItem(
      widgetsStorageKey,
      JSON.stringify({
        office: [],
      }),
    )

    expect(loadWidgetsByTab().office).toEqual([])
  })

  it('filters unknown widget ids from saved storage', () => {
    localStorage.setItem(
      widgetsStorageKey,
      JSON.stringify({
        office: ['component:notes', 'component:not-real'],
      }),
    )

    expect(loadWidgetsByTab().office).toContain('component:notes')
    expect(loadWidgetsByTab().office).not.toContain('component:not-real')
  })

  it('falls back to defaults when storage is invalid', () => {
    localStorage.setItem(widgetsStorageKey, '{broken')

    expect(loadWidgetsByTab().office).toEqual(getDefaultWidgetsByTab().office)
  })

  it('saves widgets to localStorage', () => {
    const widgets = cloneWidgetsByTab(getDefaultWidgetsByTab())

    saveWidgetsByTab(widgets)

    expect(localStorage.getItem(widgetsStorageKey)).toContain('"office"')
  })
})
