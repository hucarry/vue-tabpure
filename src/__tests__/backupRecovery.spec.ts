import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { effectScope } from 'vue'
import { inspectContainer, packBackupContainer } from '../utils/backupCrypto'
import { useWidgetStorageState } from '../composables/useWidgetStorage'
import {
  collectBackupData,
  createLocalPoint,
  inspectBackup,
  restoreBackupData,
} from '../utils/backupSync'
import { listPoints, readPoint, deletePoint } from '../utils/backupPoints'
import { restoreWidgetIndexedDbData, collectWidgetIndexedDbData } from '../utils/widgetIndexedDb'

beforeEach(async () => {
  localStorage.clear()
  await restoreWidgetIndexedDbData({})
  for (const point of await listPoints()) await deletePoint(point.id)
})
it('preserves unselected data, journals and metadata and can restore the pre-change state', async () => {
  localStorage.setItem('itab-settings', '{"before":true}')
  localStorage.setItem('itab-links-by-tab', '{"office":[]}')
  localStorage.setItem('itab-sync-meta:itab-links-by-tab', '{"updatedAt":17}')
  localStorage.setItem('tabpure:pending:itab-notes', 'draft')
  await restoreWidgetIndexedDbData({ 'itab-notes': [{ content: 'original' }] })
  await restoreBackupData(
    { version: 2, localStorage: { 'itab-settings': '{}' }, indexedDB: { 'itab-notes': [] } },
    ['settings'],
  )
  expect(localStorage.getItem('itab-settings')).toBe('{}')
  expect(localStorage.getItem('itab-links-by-tab')).toBe('{"office":[]}')
  expect(localStorage.getItem('itab-sync-meta:itab-links-by-tab')).toBe('{"updatedAt":17}')
  expect(localStorage.getItem('tabpure:pending:itab-notes')).toBe('draft')
  expect(await collectWidgetIndexedDbData()).toEqual({ 'itab-notes': [{ content: 'original' }] })
  const point = (await listPoints())[0]!
  const preview = await inspectBackup(await readPoint(point.id))
  await restoreBackupData(preview.payload)
  expect(localStorage.getItem('itab-settings')).toBe('{"before":true}')
  expect(await listPoints()).toHaveLength(2)
})
it('limits local points to five, excludes connection settings, and deletes individual snapshots', async () => {
  localStorage.setItem('itab-settings', '{}')
  localStorage.setItem('itab-webdav-config', '{}')
  for (let i = 0; i < 6; i++) await createLocalPoint()
  const points = await listPoints()
  expect(points).toHaveLength(5)
  expect((await collectBackupData()).localStorage).toEqual({ 'itab-settings': '{}' })
  await deletePoint(points[0]!.id)
  expect(await listPoints()).toHaveLength(4)
})
it('checks plaintext integrity, accepts legacy no-digest files and rejects future schema versions', async () => {
  const data = { version: 1, localStorage: { 'itab-layouts-by-tab': '{}', 'itab-notes': '[]' } }
  const oldBody = new TextEncoder().encode(JSON.stringify(data))
  const header = new TextEncoder().encode(
    JSON.stringify({ version: 1, app: 'iTabLink', compressed: 'none', encrypted: false }),
  )
  const old = new Uint8Array(9 + header.length + oldBody.length)
  old.set([73, 84, 66, 76, 1])
  new DataView(old.buffer).setUint32(5, header.length)
  old.set(header, 9)
  old.set(oldBody, 9 + header.length)
  const preview = await inspectBackup(old)
  expect(preview.verified).toBe(false)
  expect(preview.payload.localStorage['itab-layouts-by-tab-responsive']).toBe('{}')
  expect(preview.payload.localStorage['itab-widget-local:itab-notes']).toBe('true')
  const packed = await packBackupContainer(data)
  packed[packed.length - 1] = 0xff
  await expect(inspectBackup(packed)).rejects.toThrow('完整性')
  await expect(
    restoreBackupData({ ...data, version: 3, schemaVersion: 4, indexedDB: {} }),
  ).rejects.toThrow()
  await expect(restoreBackupData(data, [])).rejects.toThrow()
  expect(await listPoints()).toHaveLength(0)
})

it('restores valid data over damaged originals while retaining exact source in the recovery point', async () => {
  const scope = effectScope()
  const key = 'itab-todo-list-repair'
  const versionKey = 'itab-schema-version:' + key
  const raw = '{broken original JSON'
  localStorage.setItem(key, raw)
  localStorage.setItem(versionKey, '3')
  await restoreWidgetIndexedDbData({ 'itab-notes-damaged': { unrecoverable: 'keep this source' } })
  const blocked = scope.run(() =>
    useWidgetStorageState<unknown[]>('itab-todo-list', [], { widgetId: 'repair' }),
  )!
  expect(blocked.protected.value).toBe(true)

  try {
    await expect(collectBackupData()).rejects.toThrow('备份数据格式不正确')
    await restoreBackupData({
      version: 2,
      localStorage: { [key]: '[{"text":"restored"}]' },
      indexedDB: {},
    })

    const point = (await listPoints())[0]!
    const original = (await inspectContainer(await readPoint(point.id))).data as {
      localStorage: Record<string, string>
      indexedDB: Record<string, unknown>
    }
    expect(original.localStorage[key]).toBe(raw)
    expect(original.localStorage[versionKey]).toBe('3')
    expect(original.indexedDB['itab-notes-damaged']).toEqual({ unrecoverable: 'keep this source' })
    expect(localStorage.getItem(versionKey)).toBeNull()
    expect(await collectWidgetIndexedDbData()).toEqual({})

    const repaired = scope.run(() =>
      useWidgetStorageState<{ text: string }[]>('itab-todo-list', [], { widgetId: 'repair' }),
    )!
    expect(repaired.protected.value).toBe(false)
    expect(repaired.data.value).toMatchObject([{ text: 'restored' }])
    repaired.data.value[0]!.text = 'editable after restore'
    await repaired.flush()
    expect(localStorage.getItem(key)).toContain('editable after restore')
    blocked.data.value = [{ text: 'stale blocked editor' }]
    await blocked.flush()
    expect(localStorage.getItem(key)).not.toContain('stale blocked editor')
  } finally {
    scope.stop()
  }
})

it('allows selective repair without validating or altering damaged records in an untouched group', async () => {
  const raw = '{damaged tasks'
  const sidecar = 'invalid original schema'
  localStorage.setItem('itab-todo-list', raw)
  localStorage.setItem('itab-schema-version:itab-todo-list', sidecar)
  await restoreWidgetIndexedDbData({ 'itab-notes-damaged': { raw: true } })
  await restoreBackupData(
    { version: 2, localStorage: { 'itab-settings': '{"showSearch":false}' }, indexedDB: {} },
    ['settings'],
  )
  expect(localStorage.getItem('itab-settings')).toBe('{"showSearch":false}')
  expect(localStorage.getItem('itab-todo-list')).toBe(raw)
  expect(localStorage.getItem('itab-schema-version:itab-todo-list')).toBe(sidecar)
  expect(await collectWidgetIndexedDbData()).toEqual({ 'itab-notes-damaged': { raw: true } })
  await expect(collectBackupData()).rejects.toThrow('备份数据格式不正确')
})
