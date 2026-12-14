import { beforeEach, expect, it, vi } from 'vitest'
import { needsWelcome, rememberWelcome } from '../utils/welcome'
beforeEach(() => localStorage.clear())
it('only welcomes a new profile until dismissal', () => {
  expect(needsWelcome()).toBe(true)
  rememberWelcome()
  expect(needsWelcome()).toBe(false)
})
it.each([
  'itab-settings',
  'itab-links-by-tab',
  'itab-layouts-by-tab',
  'itab-layouts-by-tab-responsive',
  'itab-widgets-by-tab',
  'itab-sidebar-nav-items',
])('preserves existing %s on upgrade', (key) => {
  localStorage.setItem(key, '{}')
  expect(needsWelcome()).toBe(false)
  expect(localStorage.getItem(key)).toBe('{}')
})
it('allows dismissal even when storage is unavailable', () => {
  const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota')
  })
  try {
    expect(rememberWelcome).not.toThrow()
  } finally {
    spy.mockRestore()
  }
})
