import { expect, it } from 'vitest'
import catalog from '../widgets/catalog'
import released from '../widgets/released'

it('matches the release list to every explicitly published widget exactly once', () => {
  const ids = catalog.map((w) => w.id)
  expect(new Set(ids).size).toBe(ids.length)
  expect(released.map((w) => w.id).sort()).toEqual(
    catalog
      .filter((w) => w.status === 'published')
      .map((w) => w.id)
      .sort(),
  )
  expect(catalog.every((w) => w.status === 'published' || w.status === 'unreleased')).toBe(true)
})
