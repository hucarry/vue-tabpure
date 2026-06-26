import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getStorageItem,
  hydrateStorageFromExtension,
  setStorageItem,
} from '../utils/storageAdapter'

describe('storageAdapter', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    Reflect.deleteProperty(globalThis, 'chrome')
  })

  it('mirrors itab-prefixed writes to chrome extension storage', () => {
    const set = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(globalThis, 'chrome', {
      configurable: true,
      value: {
        storage: {
          local: {
            get: vi.fn().mockResolvedValue({}),
            set,
          },
        },
      },
    })

    setStorageItem('itab-settings', '{}')
    setStorageItem('other-key', 'ignored')

    expect(set).toHaveBeenCalledTimes(1)
    expect(set).toHaveBeenCalledWith({ 'itab-settings': '{}' })
  })

  it('hydrates itab-prefixed values from chrome extension storage', async () => {
    Object.defineProperty(globalThis, 'chrome', {
      configurable: true,
      value: {
        storage: {
          local: {
            get: vi.fn().mockResolvedValue({
              'itab-settings': '{"showSearch":false}',
              'other-key': 'ignored',
              'itab-invalid': { bad: true },
            }),
            set: vi.fn().mockResolvedValue(undefined),
          },
        },
      },
    })

    await hydrateStorageFromExtension()

    expect(getStorageItem('itab-settings')).toBe('{"showSearch":false}')
    expect(getStorageItem('other-key')).toBeNull()
    expect(getStorageItem('itab-invalid')).toBeNull()
  })
})
