import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { packBackupContainer } from '../utils/backupCrypto'
import { hydrateStorageFromExtension, restoreMirrorKey } from '../utils/storageAdapter'
import {
  collectBackupData,
  importBackupFile,
  parseBackupPayload,
  restoreBackupData,
  type ItabBackupPayload,
} from '../utils/backupSync'

const indexedDbMocks = vi.hoisted(() => ({
  collect: vi.fn<() => Promise<Record<string, unknown>>>(),
  restore: vi.fn<(data: Record<string, unknown>) => Promise<void>>(),
}))

vi.mock('../utils/widgetIndexedDb', () => ({
  collectWidgetIndexedDbData: indexedDbMocks.collect,
  restoreWidgetIndexedDbData: indexedDbMocks.restore,
}))

describe('backupSync', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  beforeEach(() => {
    localStorage.clear()
    indexedDbMocks.collect.mockReset().mockResolvedValue({})
    indexedDbMocks.restore.mockReset().mockResolvedValue()
  })

  it('collects all app localStorage namespaces and IndexedDB entries', async () => {
    localStorage.setItem('itab-settings', '{"showSearch":true}')
    localStorage.setItem('itab:netspeed:settings', '{"unit":"Mbps"}')
    localStorage.setItem('pomodoro-focus-time', '1500')
    localStorage.setItem('itab-schema-version:itab-notes', '2')
    localStorage.setItem('other-key', 'ignore me')
    indexedDbMocks.collect.mockResolvedValue({ 'itab-notes': [{ id: 'note-1', content: 'note' }] })

    await expect(collectBackupData()).resolves.toMatchObject({
      version: 3,
      schemaVersion: 3,
      localStorage: {
        'itab-settings': '{"showSearch":true}',
        'itab:netspeed:settings': '{"unit":"Mbps"}',
        'pomodoro-focus-time': '1500',
      },
      indexedDB: { 'itab-notes': [{ id: 'note-1', content: 'note' }] },
    })
    expect((await collectBackupData()).localStorage).not.toHaveProperty(
      'itab-schema-version:itab-notes',
    )
  })

  it('drops schema sidecars for a restored data group while preserving raw backup values', async () => {
    localStorage.setItem('itab-schema-version:itab-notes', '2')
    await restoreBackupData(
      {
        version: 2,
        localStorage: { 'itab-todo-list': '[]' },
        indexedDB: {},
      },
      ['widgets'],
    )

    expect(localStorage.getItem('itab-schema-version:itab-notes')).toBeNull()
    expect(localStorage.getItem('itab-todo-list')).toBe('[]')
  })

  it('rejects backup payloads containing non-itab keys', () => {
    expect(() =>
      parseBackupPayload({
        version: 1,
        exportedAt: '2026-06-26T00:00:00.000Z',
        localStorage: {
          'itab-settings': '{}',
          'other-key': '{}',
        },
      }),
    ).toThrow('备份数据格式不正确')
  })

  it('rejects backup payloads containing non-string values', () => {
    expect(() =>
      parseBackupPayload({
        version: 1,
        exportedAt: '2026-06-26T00:00:00.000Z',
        localStorage: {
          'itab-settings': { showSearch: true },
        },
      }),
    ).toThrow('备份数据格式不正确')
  })

  it('upgrades legacy v1 payloads to the v2 shape', () => {
    expect(
      parseBackupPayload({
        version: 1,
        exportedAt: '2026-06-26T00:00:00.000Z',
        localStorage: { 'itab-settings': '{}' },
      }),
    ).toEqual({
      version: 2,
      exportedAt: '2026-06-26T00:00:00.000Z',
      localStorage: { 'itab-settings': '{}' },
      indexedDB: {},
    })
  })

  it('validates and restores a large dataset without truncation', async () => {
    const todos = Array.from({ length: 1000 }, (_, index) => ({
      id: `todo-${index}`,
      text: `Task ${index}`,
      completed: false,
      priority: 'medium',
      order: index,
      createdAt: index,
      updatedAt: index,
    }))
    const notes = Array.from({ length: 1000 }, (_, index) => ({
      id: `note-${index}`,
      title: `Note ${index}`,
      content: `Body ${index}`,
    }))
    const parsed = parseBackupPayload({
      version: 2,
      localStorage: { 'itab-todo-list': JSON.stringify(todos) },
      indexedDB: { 'itab-notes': notes },
    })
    await restoreBackupData(parsed)
    expect(JSON.parse(localStorage.getItem('itab-todo-list')!)).toHaveLength(1000)
    expect(indexedDbMocks.restore).toHaveBeenCalledWith({ 'itab-notes': notes })
  })

  it('rejects structurally invalid widget and layout rows before writing', () => {
    for (const payload of [
      { version: 2, localStorage: { 'itab-todo-list': '[null]' }, indexedDB: {} },
      { version: 2, indexedDB: { 'itab-notes': [null] } },
      {
        version: 2,
        localStorage: { 'itab-layouts-by-tab': '{"office":[{"i":"x","x":-1,"y":0,"w":1,"h":1}]}' },
      },
    ])
      expect(() => parseBackupPayload(payload)).toThrow('备份数据格式不正确')
    expect(indexedDbMocks.restore).not.toHaveBeenCalled()
  })

  it('restores validated localStorage and IndexedDB data', async () => {
    const payload: ItabBackupPayload = {
      version: 2,
      exportedAt: '2026-06-26T00:00:00.000Z',
      localStorage: {
        'itab-settings': '{"showSearch":false}',
      },
      indexedDB: {
        'itab-notes': [{ id: 'note-1', content: 'note' }],
      },
    }

    await restoreBackupData(payload)

    expect(localStorage.getItem('itab-settings')).toBe('{"showSearch":false}')
    expect(indexedDbMocks.restore).toHaveBeenCalledWith({
      'itab-notes': [{ id: 'note-1', content: 'note' }],
    })
  })

  it('mirrors restored data to chrome extension storage when available', async () => {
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

    await restoreBackupData({
      version: 2,
      exportedAt: '2026-06-26T00:00:00.000Z',
      localStorage: {
        'itab-settings': '{"showSearch":true}',
      },
      indexedDB: {},
    })

    expect(set).toHaveBeenCalledWith({
      'itab-settings': '{"showSearch":true}',
      'itab-sync-meta:itab-settings': { updatedAt: expect.any(Number) },
    })
  })

  it('keeps failed extension mirrors locked out of startup hydration until retry succeeds', async () => {
    const remove = vi
      .fn()
      .mockRejectedValueOnce(new Error('quota'))
      .mockRejectedValueOnce(new Error('quota'))
      .mockResolvedValue(undefined)
    const set = vi.fn().mockResolvedValue(undefined)
    const getKeys = vi
      .fn()
      .mockResolvedValue(['itab-obsolete-remote', 'itab-sync-meta:itab-obsolete-remote'])
    vi.stubGlobal('chrome', {
      storage: { local: { get: vi.fn().mockResolvedValue({}), getKeys, remove, set } },
    })

    await expect(
      restoreBackupData({ version: 2, localStorage: { 'itab-settings': '{}' }, indexedDB: {} }),
    ).resolves.toBe(false)
    expect(localStorage.getItem(restoreMirrorKey)).toBeTruthy()
    await hydrateStorageFromExtension()
    expect(localStorage.getItem('itab-obsolete-remote')).toBeNull()
    expect(localStorage.getItem(restoreMirrorKey)).toBeTruthy()
    await hydrateStorageFromExtension()
    expect(localStorage.getItem(restoreMirrorKey)).toBeNull()
    expect(remove).toHaveBeenCalledTimes(3)
    expect(set).toHaveBeenCalled()
  })

  it('rejects localStorage write failures instead of reporting a successful restore', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage full', 'QuotaExceededError')
    })
    await expect(
      restoreBackupData({
        version: 2,
        localStorage: { 'itab-settings': '{}' },
        indexedDB: { 'itab-notes': [] },
      }),
    ).rejects.toThrow('备份恢复未完成。无法写入本地存储：itab-settings')
    expect(indexedDbMocks.restore).not.toHaveBeenCalled()
  })

  it('rolls back earlier writes when a later localStorage write fails', async () => {
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key === 'itab-layout') throw new Error('Storage full')
      original.call(this, key, value)
    })
    await expect(
      restoreBackupData({
        version: 2,
        localStorage: { 'itab-settings': '{}', 'itab-layout': '[]' },
        indexedDB: {},
      }),
    ).rejects.toThrow('已回滚')
    expect(localStorage.getItem('itab-settings')).toBeNull()
    expect(localStorage.getItem('itab-sync-meta:itab-settings')).toBeNull()
    expect(localStorage.getItem('tabpure:restore-generation')).toBeNull()
    expect(indexedDbMocks.restore).not.toHaveBeenCalled()
  })

  it('rolls back previous values, metadata and journals on IndexedDB failure', async () => {
    const set = vi.fn()
    vi.stubGlobal('chrome', { storage: { local: { set } } })
    localStorage.setItem('itab-settings', '{"old":true}')
    localStorage.setItem('itab-sync-meta:itab-settings', '{"updatedAt":15}')
    localStorage.setItem('tabpure:pending:itab-notes', 'draft')
    indexedDbMocks.restore.mockRejectedValue(new Error('Database unavailable'))
    await expect(
      restoreBackupData({
        version: 2,
        localStorage: { 'itab-settings': '{}' },
        indexedDB: { 'itab-notes': [] },
      }),
    ).rejects.toThrow('Database unavailable。已回滚')
    expect(localStorage.getItem('itab-settings')).toBe('{"old":true}')
    expect(localStorage.getItem('itab-sync-meta:itab-settings')).toBe('{"updatedAt":15}')
    expect(localStorage.getItem('tabpure:pending:itab-notes')).toBe('draft')
    expect(set).not.toHaveBeenCalled()
  })

  it('rejects broken nested image references before writing', async () => {
    const child = { id: 'x', className: 'icon', label: 'x', image: 'itab-icon-image:missing' }
    const folder = { id: 'folder', className: 'folder', label: 'folder', children: [child] }
    await expect(
      restoreBackupData({
        version: 2,
        localStorage: { 'itab-links-by-tab': JSON.stringify({ office: [folder] }) },
        indexedDB: {},
      }),
    ).rejects.toThrow('缺少引用')
    expect(localStorage.length).toBe(0)
    expect(indexedDbMocks.restore).not.toHaveBeenCalled()
  })
  it('removes app data absent from the snapshot while retaining WebDAV and unrelated data', async () => {
    localStorage.setItem('itab-obsolete', 'old')
    localStorage.setItem('itab-sync-meta:itab-obsolete', '{"updatedAt":1}')
    localStorage.setItem('itab-webdav-config', '{"serverUrl":"https://dav.example"}')
    localStorage.setItem('other-key', 'keep')
    await restoreBackupData({ version: 2, localStorage: { 'itab-settings': '{}' }, indexedDB: {} })
    expect(localStorage.getItem('itab-obsolete')).toBeNull()
    expect(localStorage.getItem('itab-sync-meta:itab-obsolete')).toBeNull()
    expect(localStorage.getItem('itab-webdav-config')).toBe('{"serverUrl":"https://dav.example"}')
    expect(localStorage.getItem('other-key')).toBe('keep')
  })
  it('retains unknown widget ids without importing connection settings', async () => {
    localStorage.setItem('itab-webdav-config', '{"serverUrl":"https://dav.example"}')
    const widgets = JSON.stringify({ office: ['component:future#1'] })
    await restoreBackupData({
      version: 1,
      localStorage: { 'itab-widgets-by-tab': widgets, 'itab-webdav-config': '{}' },
    })
    expect(localStorage.getItem('itab-webdav-config')).toBe('{"serverUrl":"https://dav.example"}')
    expect(localStorage.getItem('itab-widgets-by-tab')).toBe(widgets)
  })
  it('prefers restored local-only notes over existing DB rows and pagehide drafts', async () => {
    localStorage.setItem('tabpure:pending:itab-notes', 'stale')
    await restoreBackupData({
      version: 1,
      localStorage: { 'itab-notes': '[{"content":"legacy"}]', 'itab-layouts-by-tab': '{}' },
    })
    expect(localStorage.getItem('itab-widget-local:itab-notes')).toBe('true')
    expect(localStorage.getItem('tabpure:pending:itab-notes')).toBeNull()
    expect(localStorage.getItem('itab-layouts-by-tab-responsive')).toBe('{}')
    await restoreBackupData({ version: 2, localStorage: {}, indexedDB: { 'itab-notes': [] } })
    expect(localStorage.getItem('itab-widget-local:itab-notes')).toBe('false')
  })
  it('imports encrypted .itablink backup files', async () => {
    const container = await packBackupContainer(
      {
        version: 2,
        exportedAt: '2026-12-10T00:00:00.000Z',
        localStorage: {
          'itab-settings': '{"theme":"dark"}',
        },
        indexedDB: {},
      },
      'local-secret',
    )

    const fakeFile = {
      arrayBuffer: async () => container.buffer.slice(0),
    } as unknown as File

    await importBackupFile(fakeFile, 'local-secret')
    expect(localStorage.getItem('itab-settings')).toBe('{"theme":"dark"}')
  })
})

it('validates layout lock and recovery points in backup payloads', () => {
  const payload = (key: string, data: unknown) => ({
    version: 2,
    localStorage: { [key]: JSON.stringify(data) },
    indexedDB: {},
  })
  expect(() => parseBackupPayload(payload('itab-layout-locked', 'yes'))).toThrow()
  expect(() => parseBackupPayload(payload('itab-layout-recovery-points', [{}]))).toThrow()
  expect(() =>
    parseBackupPayload(
      payload('itab-layout-recovery-points', [
        {
          id: 'x',
          tab: 'office',
          cols: 12,
          label: 'p',
          createdAt: 1,
          layout: [{ i: 'x', x: 0, y: 0, w: NaN, h: 1 }],
        },
      ]),
    ),
  ).toThrow()
  expect(
    parseBackupPayload(payload('itab-layout-locked', true)).localStorage['itab-layout-locked'],
  ).toBe('true')
})

it('validates widget feature flags and per-instance pause states in backups', () => {
  const payload = (value: unknown) => ({
    version: 2,
    localStorage: { 'itab-widget-preferences': JSON.stringify(value) },
    indexedDB: {},
  })
  expect(() => parseBackupPayload(payload({ experimentalEnabled: 'yes', disabled: {} }))).toThrow()
  expect(() =>
    parseBackupPayload(payload({ experimentalEnabled: true, disabled: { bad: true } })),
  ).toThrow()
  expect(() =>
    parseBackupPayload(
      payload({ experimentalEnabled: false, disabled: { 'component:notes#1': true } }),
    ),
  ).not.toThrow()
})
