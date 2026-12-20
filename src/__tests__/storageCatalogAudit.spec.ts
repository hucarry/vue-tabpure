import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { auditCurrentStorageCatalog } from '../utils/storageCatalogAudit'

describe('storage catalog runtime audit', () => {
  afterEach(() => {
    localStorage.clear()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('compares extension key names without reading their values', async () => {
    localStorage.setItem('itab-settings', '{}')
    const getKeys = vi.fn().mockResolvedValue(['itab-settings', 'itab-old-extension-key'])
    const get = vi.fn()
    vi.stubGlobal('chrome', { storage: { local: { getKeys, get } } })
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined)

    const audit = await auditCurrentStorageCatalog()

    expect(getKeys).toHaveBeenCalledOnce()
    expect(get).not.toHaveBeenCalled()
    expect(audit.legacyOwnedUnregistered).toEqual(['itab-old-extension-key'])
    expect(info).toHaveBeenCalledWith(
      '[TabPure storage catalog shadow audit]',
      expect.objectContaining({ legacyOwnedUnregistered: ['itab-old-extension-key'] }),
    )
  })
})
