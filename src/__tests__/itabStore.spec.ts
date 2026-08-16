import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useItabStore } from '../stores/itab'
import { linksStorageKey } from '../utils/linkStorage'
import { layoutsStorageKey } from '../utils/layoutStorage'
import { widgetsStorageKey } from '../utils/widgetStorage'

describe('useItabStore', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('falls back to default settings when saved settings are invalid JSON', () => {
    localStorage.setItem('itab-settings', '{bad json')

    const store = useItabStore()

    expect(store.settings.searchEngine).toBe('bing')
    expect(store.settings.timeFields).toEqual(['date', 'week', 'lunar', 'hour24', 'bold'])
  })

  it('merges saved settings with defaults and ignores invalid enum values', () => {
    localStorage.setItem(
      'itab-settings',
      JSON.stringify({
        searchEngine: 'google',
        showQuote: false,
        iconStyle: 'triangle',
        timeFields: ['date', 42, 'seconds'],
      }),
    )

    const store = useItabStore()

    expect(store.settings.searchEngine).toBe('google')
    expect(store.settings.showQuote).toBe(false)
    expect(store.settings.iconStyle).toBe('default')
    expect(store.settings.timeFields).toEqual(['date', 'seconds'])
    expect(store.settings.sidebarWidth).toBe(42)
  })

  it('clamps unsafe numeric settings and rejects unknown search engines', () => {
    localStorage.setItem(
      'itab-settings',
      JSON.stringify({
        searchEngine: 'javascript:alert(1)',
        searchOpacity: 8,
        iconSize: -100,
        sidebarWidth: 9999,
      }),
    )

    const store = useItabStore()

    expect(store.settings.searchEngine).toBe('bing')
    expect(store.settings.searchOpacity).toBe(1)
    expect(store.settings.iconSize).toBe(32)
    expect(store.settings.sidebarWidth).toBe(320)
  })

  it('adds custom links before the add tile and persists them', async () => {
    const store = useItabStore()

    store.addLinkToTab('search', {
      label: 'Example',
      url: 'https://example.com',
      iconText: 'E',
    })

    const ids = store.linksByTab.search.map((link) => link.id)
    const customId = store.linksByTab.search.find((link) => link.label === 'Example')?.id
    expect(customId).toMatch(/^custom_/)
    expect(ids.indexOf(customId!)).toBe(ids.indexOf('add') - 1)
    
    await nextTick()
    
    expect(JSON.parse(localStorage.getItem(linksStorageKey) ?? '{}').search).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: customId,
          label: 'Example',
          url: 'https://example.com',
        }),
      ]),
    )
  })

  it('updates an existing link and persists the result', async () => {
    const store = useItabStore()

    store.updateLinkInTab('search', 'google', {
      label: 'Google Search',
      url: 'https://google.com',
      symbol: 'search',
    })

    expect(store.linksByTab.search.find((link) => link.id === 'google')).toMatchObject({
      label: 'Google Search',
      url: 'https://google.com',
    })
    
    await nextTick()
    
    expect(JSON.parse(localStorage.getItem(linksStorageKey) ?? '{}').search).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'google', label: 'Google Search' })]),
    )
  })

  it('removes app links and regenerates the tab layout', () => {
    const store = useItabStore()
    store.updateLayoutCols(4)
    store.setItemSize('search', 'app:bing', '2x2')

    store.removeItem('search', 'app:google')

    expect(store.linksByTab.search.some((link) => link.id === 'google')).toBe(false)
    expect(store.layouts.search.some((item) => item.i === 'app:google')).toBe(false)
    expect(store.layouts.search.find((item) => item.i === 'app:bing')).toMatchObject({ w: 2, h: 2 })
  })

  it('adds widgets through the generic widget path', () => {
    const store = useItabStore()

    store.removeItem('office', 'component:notes')
    store.addWidgetToTab('office', 'component:notes')

    expect(
      store.widgetsByTab.office.some((widgetId) => widgetId.startsWith('component:notes#')),
    ).toBe(true)
    expect(store.layouts.office.some((item) => String(item.i).startsWith('component:notes#'))).toBe(
      true,
    )
    expect(
      JSON.parse(localStorage.getItem(widgetsStorageKey) ?? '{}').office.some((widgetId: string) =>
        widgetId.startsWith('component:notes#'),
      ),
    ).toBe(true)
  })

  it('hides widgets when removing component items', () => {
    const store = useItabStore()
    store.updateLayoutCols(4)
    store.setItemSize('office', 'app:bilibili', '2x2')

    store.removeItem('office', 'component:notes')

    expect(store.widgetsByTab.office).not.toContain('component:notes')
    expect(store.layouts.office.some((item) => item.i === 'component:notes')).toBe(false)
    expect(store.layouts.office.find((item) => item.i === 'app:bilibili')).toMatchObject({
      w: 2,
      h: 2,
    })
    expect(JSON.parse(localStorage.getItem(widgetsStorageKey) ?? '{}').office).not.toContain(
      'component:notes',
    )
  })

  it('keeps removed widgets hidden after recreating the store', () => {
    const store = useItabStore()

    store.removeItem('office', 'component:notes')
    setActivePinia(createPinia())
    const restoredStore = useItabStore()

    expect(restoredStore.widgetsByTab.office).not.toContain('component:notes')
    expect(restoredStore.layouts.office.some((item) => item.i === 'component:notes')).toBe(false)
  })

  it('persists layout item size changes', async () => {
    const store = useItabStore()
    store.updateLayoutCols(4)

    store.setItemSize('search', 'app:google', '1x1')

    await nextTick()

    expect(JSON.parse(localStorage.getItem(layoutsStorageKey) ?? '{}').search).toEqual(
      expect.arrayContaining([expect.objectContaining({ i: 'app:google', w: 1, h: 1 })]),
    )

    setActivePinia(createPinia())
    const restoredStore = useItabStore()
    restoredStore.updateLayoutCols(4)

    expect(restoredStore.layouts.search.find((item) => item.i === 'app:google')).toMatchObject({
      w: 1,
      h: 1,
    })
  })

  it('persists direct layout position changes from dragging', async () => {
    const store = useItabStore()
    store.updateLayoutCols(4)

    const googleLayout = store.layouts.search.find((item) => item.i === 'app:google')
    expect(googleLayout).toBeTruthy()
    googleLayout!.x = 2
    googleLayout!.y = 3
    await nextTick()

    expect(JSON.parse(localStorage.getItem(layoutsStorageKey) ?? '{}').search).toEqual(
      expect.arrayContaining([expect.objectContaining({ i: 'app:google', x: 2, y: 3 })]),
    )
  })

  it('loads saved widgets when creating the store', () => {
    localStorage.setItem(
      widgetsStorageKey,
      JSON.stringify({
        search: ['component:notes'],
      }),
    )
    setActivePinia(createPinia())

    const store = useItabStore()

    expect(store.widgetsByTab.search).toEqual(['component:notes'])
  })
})
