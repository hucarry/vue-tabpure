import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useWidgetStorage } from '../composables/useWidgetStorage'
import { nextTick } from 'vue'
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

  it('keeps unknown widget ids for later versions and excludes malformed ids', () => {
    localStorage.setItem(
      widgetsStorageKey,
      JSON.stringify({
        office: ['component:notes', 'component:not-real', 'bad', 'component:todo#1#2'],
      }),
    )

    expect(loadWidgetsByTab().office).toContain('component:notes')
    expect(loadWidgetsByTab().office).toEqual(['component:notes', 'component:not-real'])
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

describe('useWidgetStorage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('reads defaultValue when no storage data exists', () => {
    const data = useWidgetStorage('test-key-none', 'default-val')
    expect(data.value).toBe('default-val')
  })

  it('saves changes to localStorage', async () => {
    const data = useWidgetStorage('test-key-save', 'initial')
    data.value = 'updated'
    await nextTick()
    expect(localStorage.getItem('test-key-save')).toBe(JSON.stringify('updated'))
  })

  it('automatically applies migration from registry if baseKey matches', () => {
    expect(useWidgetStorage('itab-notes', []).value).toEqual([])
    localStorage.setItem(
      'itab-notes',
      JSON.stringify([{ id: 'old', title: '旧记录', content: '正文' }]),
    )
    expect(useWidgetStorage('itab-notes', []).value).toMatchObject([
      { title: '旧记录', pinned: false },
    ])
  })

  it('falls back to memory store when localStorage throws quota or access errors', async () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })

    const data = useWidgetStorage('test-key-fallback', 'fallback-default')
    data.value = 'fallback-updated'
    await nextTick()

    const data2 = useWidgetStorage('test-key-fallback', 'fallback-default')
    expect(data2.value).toBe('fallback-updated')

    setItemSpy.mockRestore()
    getItemSpy.mockRestore()
  })
})
