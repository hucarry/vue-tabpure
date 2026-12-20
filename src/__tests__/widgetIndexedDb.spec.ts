import 'fake-indexeddb/auto'
import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { useWidgetStorage } from '../composables/useWidgetStorage'
import { collectBackupData, restoreBackupData } from '../utils/backupSync'
import {
  collectWidgetIndexedDbData,
  collectWidgetIndexedDbKeys,
  getWidgetIndexedDbValue,
  restoreWidgetIndexedDbData,
  setWidgetIndexedDbValue,
} from '../utils/widgetIndexedDb'

describe('real IndexedDB storage path', () => {
  it('lists only app-owned keys from an already existing app database', async () => {
    await setWidgetIndexedDbValue('itab-audit-key', 'app')
    await setWidgetIndexedDbValue('unrelated-audit-key', 'other')
    await expect(collectWidgetIndexedDbKeys()).resolves.toContain('itab-audit-key')
    await expect(collectWidgetIndexedDbKeys()).resolves.not.toContain('unrelated-audit-key')
  })

  it('applies catalog backup exclusions while keeping unknown legacy app keys', async () => {
    await setWidgetIndexedDbValue('itab-webdav-config', { password: 'local-only' })
    await setWidgetIndexedDbValue('itab-legacy-idb-record', 'legacy')
    const data = await collectWidgetIndexedDbData()
    expect(data).not.toHaveProperty('itab-webdav-config')
    expect(data['itab-legacy-idb-record']).toBe('legacy')
  })

  it('hydrates and persists deep widget edits using IndexedDB transactions', async () => {
    const key = 'itab-idb-widget'
    await setWidgetIndexedDbValue(key, [{ content: 'saved' }])
    const scope = effectScope()
    try {
      const data = scope.run(() =>
        useWidgetStorage(key, [{ content: 'default' }], { driver: 'indexedDB' }),
      )!
      await vi.waitFor(() => expect(data.value[0]?.content).toBe('saved'))
      data.value[0]!.content = 'edited'
      await flushPromises()
      await vi.waitFor(async () => {
        expect(await getWidgetIndexedDbValue(key)).toEqual([{ content: 'edited' }])
      })
    } finally {
      scope.stop()
    }
  })

  it('round trips app data through backup collection and restore, excluding unrelated keys', async () => {
    await setWidgetIndexedDbValue('itab-idb-backup', [{ content: 'backup note' }])
    await setWidgetIndexedDbValue('unrelated-key', 'private')
    const backup = await collectBackupData()
    expect(backup.indexedDB['itab-idb-backup']).toEqual([{ content: 'backup note' }])
    expect(backup.indexedDB).not.toHaveProperty('unrelated-key')
    await setWidgetIndexedDbValue('itab-idb-backup', [])
    await restoreBackupData(backup)
    expect(await getWidgetIndexedDbValue('itab-idb-backup')).toEqual([{ content: 'backup note' }])
  })

  it('replaces stale app-owned records atomically and preserves unrelated IndexedDB records', async () => {
    await setWidgetIndexedDbValue('itab-restore-obsolete', 'old')
    await setWidgetIndexedDbValue('unrelated-restore-data', 'keep')
    await setWidgetIndexedDbValue('itab-restore-current', 'old')
    await restoreWidgetIndexedDbData({ 'itab-restore-current': 'new' })
    expect(await getWidgetIndexedDbValue('itab-restore-obsolete')).toBeUndefined()
    expect(await getWidgetIndexedDbValue('itab-restore-current')).toBe('new')
    expect(await getWidgetIndexedDbValue('unrelated-restore-data')).toBe('keep')
  })

  it('rejects restoration when IndexedDB is unavailable instead of silently skipping data', async () => {
    vi.stubGlobal('indexedDB', undefined)
    try {
      await expect(restoreWidgetIndexedDbData({ 'itab-notes': [] })).rejects.toThrow(
        '无法恢复小组件数据',
      )
      await expect(restoreWidgetIndexedDbData({})).resolves.toBeUndefined()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('restores all values atomically when a value cannot be cloned', async () => {
    await setWidgetIndexedDbValue('itab-idb-atomic', 'before')
    await expect(
      restoreWidgetIndexedDbData({
        'itab-idb-atomic': 'after',
        'itab-idb-invalid': () => undefined,
      }),
    ).rejects.toThrow()
    expect((await collectWidgetIndexedDbData())['itab-idb-atomic']).toBe('before')
  })
})
