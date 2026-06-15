import { beforeEach, describe, expect, it } from 'vitest'
import { appLinksByTab } from '../data/itab'
import { linksStorageKey, loadLinksByTab, saveLinksByTab } from '../utils/linkStorage'

describe('linkStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('loads a cloned default link map when storage is empty', () => {
    const links = loadLinksByTab()

    expect(links.office).toEqual(appLinksByTab.office)
    expect(links.office).not.toBe(appLinksByTab.office)
    expect(links.office[0]).not.toBe(appLinksByTab.office[0])
  })

  it('merges saved tabs over the default link map', () => {
    localStorage.setItem(
      linksStorageKey,
      JSON.stringify({
        search: [{ id: 'custom', label: 'Custom', className: 'icon-image' }],
      }),
    )

    const links = loadLinksByTab()

    expect(links.search).toEqual([{ id: 'custom', label: 'Custom', className: 'icon-image' }])
    expect(links.office.length).toBeGreaterThan(0)
  })

  it('falls back to defaults when storage is invalid', () => {
    localStorage.setItem(linksStorageKey, '{broken')

    expect(loadLinksByTab().office).toEqual(appLinksByTab.office)
  })

  it('ignores saved tab payloads that are not arrays', () => {
    localStorage.setItem(
      linksStorageKey,
      JSON.stringify({
        search: { id: 'custom', label: 'Custom', className: 'icon-image' },
      }),
    )

    expect(loadLinksByTab().search).toEqual(appLinksByTab.search)
  })

  it('filters malformed saved links while keeping valid custom links', () => {
    localStorage.setItem(
      linksStorageKey,
      JSON.stringify({
        search: [
          { id: 'custom', label: 'Custom', className: 'icon-image', imageFit: 'cover' },
          { id: 'broken', className: 'icon-image' },
          null,
        ],
      }),
    )

    expect(loadLinksByTab().search).toEqual([
      { id: 'custom', label: 'Custom', className: 'icon-image', imageFit: 'cover' },
    ])
  })

  it('saves links to localStorage', () => {
    const links = loadLinksByTab()

    saveLinksByTab(links)

    expect(localStorage.getItem(linksStorageKey)).toContain('"office"')
  })
})
