import { expect, it } from 'vitest'
import catalog from '../widgets/catalog'
import released from '../widgets/released'

it('matches the release list to every explicitly published widget exactly once', () => {
  const ids = catalog.map((w) => w.id)
  expect(new Set(ids).size).toBe(ids.length)
  expect(released.map((w) => w.id).sort()).toEqual(
    catalog
      .filter((w) => w.status === 'published' || w.status === 'experimental')
      .map((w) => w.id)
      .sort(),
  )
  expect(
    catalog.every(
      (w) => w.status === 'published' || w.status === 'experimental' || w.status === 'unreleased',
    ),
  ).toBe(true)
})

it('keeps unavailable instances through desktop edits and prevents adding them again', async () => {
  const { createPinia } = await import('pinia')
  const { useItabStore } = await import('../stores/itab')
  const { widgetsStorageKey } = await import('../utils/widgetStorage')
  localStorage.clear()
  localStorage.setItem(widgetsStorageKey, JSON.stringify({ office: ['component:future#42'] }))
  const store = useItabStore(createPinia())
  store.addWidgetToTab('office', 'component:weather')
  store.addWidgetToTab('office', 'component:future')
  store.addWidgetToTab('office', 'component:todo')
  expect(useItabStore(createPinia()).widgetsByTab.office).toEqual([
    'component:future#42',
    expect.stringMatching(/^component:weather#/),
    expect.stringMatching(/^component:todo#/),
  ])
})
