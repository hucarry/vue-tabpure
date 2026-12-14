import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { packBackupContainer } from '../utils/backupCrypto'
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
