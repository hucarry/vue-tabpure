import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  collectAppStorage,
  getStorageItem,
  hydrateStorageFromExtension,
  reconcileRestoreMirror,
  restoreMirrorKey,
  setStorageItem,
} from '../utils/storageAdapter'

describe('storageAdapter', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-26T12:00:00.000Z'))
    Reflect.deleteProperty(globalThis, 'chrome')
  })

  afterEach(() => {
    vi.useRealTimers()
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
    expect(set).toHaveBeenCalledWith({
      'itab-settings': '{}',
      'itab-sync-meta:itab-settings': { updatedAt: Date.now() },
    })
  })

  it('mirrors all supported application namespaces', () => {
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

    setStorageItem('itab:netspeed:settings', '{}')
    setStorageItem('pomodoro-focus-time', '1500')

    expect(set).toHaveBeenCalledTimes(2)
  })

  it('uses catalog opt-in for known namespaces and legacy fallback for unknown keys', () => {
    const set = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('chrome', { storage: { local: { set } } })

    setStorageItem('itab-error-logs', '[]')
    setStorageItem('itab-legacy-state', '{}')

    expect(set).toHaveBeenCalledTimes(1)
    expect(set).toHaveBeenCalledWith(expect.objectContaining({ 'itab-legacy-state': '{}' }))
  })

  it('mirrors IndexedDB-backed data only when its local fallback is active', () => {
    const set = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('chrome', { storage: { local: { set } } })

    setStorageItem('itab-notes', '[]')
    expect(set).not.toHaveBeenCalled()

    localStorage.setItem('itab-widget-local:itab-notes', 'true')
    setStorageItem('itab-notes', '[{\"content\":\"fallback\"}]')
    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ 'itab-notes': '[{\"content\":\"fallback\"}]' }),
    )
  })

  it('hydrates itab-prefixed values from chrome extension storage', async () => {
    Object.defineProperty(globalThis, 'chrome', {
      configurable: true,
      value: {
        storage: {
          local: {
            get: vi.fn().mockResolvedValue({
              'itab-settings': '{"showSearch":false}',
              'itab-sync-meta:itab-settings': { updatedAt: Date.now() + 1000 },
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

  it('does not hydrate registered namespaces excluded from extension mirroring', async () => {
    vi.stubGlobal('chrome', {
      storage: {
        local: {
          get: vi.fn().mockResolvedValue({
            'itab-error-logs': '[]',
            'itab-webdav-config': '{\"serverUrl\":\"https://example.invalid\"}',
            'itab-legacy-state': '{}',
          }),
        },
      },
    })

    await hydrateStorageFromExtension()

    expect(getStorageItem('itab-error-logs')).toBeNull()
    expect(getStorageItem('itab-webdav-config')).toBeNull()
    expect(getStorageItem('itab-legacy-state')).toBe('{}')
  })

  it('keeps newer local data and pushes it back to chrome storage', async () => {
    const set = vi.fn().mockResolvedValue(undefined)
    setStorageItem('itab-settings', '{"showSearch":true}')
    const localUpdatedAt = Date.now()

    Object.defineProperty(globalThis, 'chrome', {
      configurable: true,
      value: {
        storage: {
          local: {
            get: vi.fn().mockResolvedValue({
              'itab-settings': '{"showSearch":false}',
              'itab-sync-meta:itab-settings': { updatedAt: localUpdatedAt - 1000 },
            }),
            set,
          },
        },
      },
    })

    await hydrateStorageFromExtension()

    expect(getStorageItem('itab-settings')).toBe('{"showSearch":true}')
    expect(set).toHaveBeenCalledWith({
      'itab-settings': '{"showSearch":true}',
      'itab-sync-meta:itab-settings': { updatedAt: localUpdatedAt },
    })
  })

  it('preserves pre-sync local data when local metadata is missing', async () => {
    const set = vi.fn().mockResolvedValue(undefined)
    localStorage.setItem('itab-settings', '{"showSearch":true}')
    Object.defineProperty(globalThis, 'chrome', {
      configurable: true,
      value: {
        storage: {
          local: {
            get: vi.fn().mockResolvedValue({
              'itab-settings': '{"showSearch":false}',
              'itab-sync-meta:itab-settings': { updatedAt: Date.now() + 1000 },
            }),
            set,
          },
        },
      },
    })

    await hydrateStorageFromExtension()

    expect(getStorageItem('itab-settings')).toBe('{"showSearch":true}')
    expect(set).toHaveBeenCalledWith({
      'itab-settings': '{"showSearch":true}',
      'itab-sync-meta:itab-settings': { updatedAt: Date.now() },
    })
  })
})

it('reports failed mirrors separately and retries the latest local value', async () => {
  const { hasUnsavedChanges, hasMirrorFailures, retryMirrors } =
    await import('../utils/storageAdapter')
  const set = vi.fn().mockRejectedValueOnce(new Error('quota')).mockResolvedValue(undefined)
  vi.stubGlobal('chrome', { storage: { local: { set } } })
  try {
    expect(setStorageItem('itab-mirror', 'older')).toBe(true)
    await vi.waitFor(() => expect(hasMirrorFailures()).toBe(true))
    expect(hasUnsavedChanges()).toBe(false)
    localStorage.setItem('itab-mirror', 'newer')
    retryMirrors()
    await vi.waitFor(() => expect(hasMirrorFailures()).toBe(false))
    expect(set).toHaveBeenLastCalledWith(expect.objectContaining({ 'itab-mirror': 'newer' }))
  } finally {
    vi.unstubAllGlobals()
  }
})

it('reads only changed and missing extension values when key enumeration is available', async () => {
  const meta = { updatedAt: 10 }
  localStorage.setItem('itab-settings', '{}')
  localStorage.setItem('itab-sync-meta:itab-settings', JSON.stringify(meta))
  localStorage.setItem('itab-widget-local:itab-notes', 'true')
  const get = vi
    .fn()
    .mockResolvedValueOnce({
      'itab-sync-meta:itab-settings': meta,
      'itab-sync-meta:itab-notes': meta,
    })
    .mockResolvedValueOnce({ 'itab-notes': '[]', 'itab-sync-meta:itab-notes': meta })
  vi.stubGlobal('chrome', {
    storage: {
      local: {
        getKeys: async () => ['itab-settings', 'itab-notes', 'itab-webdav-config', 'other'],
        get,
      },
    },
  })
  try {
    await hydrateStorageFromExtension()
    expect(get.mock.calls).toEqual([
      [['itab-sync-meta:itab-settings', 'itab-sync-meta:itab-notes']],
      [['itab-notes', 'itab-sync-meta:itab-notes']],
    ])
    expect(localStorage.getItem('itab-notes')).toBe('[]')
  } finally {
    vi.unstubAllGlobals()
  }
})

it('keeps schema sidecars out of backups but includes them during mirror reconciliation', async () => {
  const sidecar = 'itab-schema-version:itab-notes'
  localStorage.setItem(sidecar, '2')
  localStorage.setItem(restoreMirrorKey, 'restore-1')
  expect(collectAppStorage()).not.toHaveProperty(sidecar)
  expect(collectAppStorage(true)).toHaveProperty(sidecar, '2')

  const remove = vi.fn().mockResolvedValue(undefined)
  const set = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('chrome', {
    storage: {
      local: {
        getKeys: vi.fn().mockResolvedValue([sidecar, 'itab-sync-meta:' + sidecar]),
        remove,
        set,
      },
    },
  })

  await expect(reconcileRestoreMirror()).resolves.toBe(true)
  expect(remove).not.toHaveBeenCalledWith(expect.arrayContaining([sidecar]))
  expect(set).toHaveBeenCalledWith(expect.objectContaining({ [sidecar]: '2' }))
})

it('uses catalog backup policy and retains legacy unregistered keys', () => {
  localStorage.clear()
  localStorage.setItem('itab-settings', '{}')
  localStorage.setItem('itab-local-profile', '{"name":"Taylor"}')
  localStorage.setItem('itab-web-session', '{"token":"legacy-demo-token"}')
  localStorage.setItem('itab-webdav-config', '{}')
  localStorage.setItem('itab-error-logs', '[]')
  localStorage.setItem('itab-legacy-custom-state', '{}')

  expect(collectAppStorage()).toEqual({
    'itab-settings': '{}',
    'itab-local-profile': '{"name":"Taylor"}',
    'itab-error-logs': '[]',
    'itab-legacy-custom-state': '{}',
  })
})

it('removes remote mirrors that the catalog now excludes', async () => {
  localStorage.clear()
  localStorage.setItem('itab-error-logs', '[]')
  localStorage.setItem(restoreMirrorKey, 'restore-excluded')
  const remove = vi.fn().mockResolvedValue(undefined)
  const set = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('chrome', {
    storage: {
      local: {
        getKeys: vi.fn().mockResolvedValue(['itab-error-logs', 'itab-sync-meta:itab-error-logs']),
        remove,
        set,
      },
    },
  })

  await expect(reconcileRestoreMirror()).resolves.toBe(true)
  expect(remove).toHaveBeenCalledWith(
    expect.arrayContaining(['itab-error-logs', 'itab-sync-meta:itab-error-logs']),
  )
  expect(set).not.toHaveBeenCalledWith(expect.objectContaining({ 'itab-error-logs': '[]' }))
})
