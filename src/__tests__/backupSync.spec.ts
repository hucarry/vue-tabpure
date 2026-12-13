import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { packBackupContainer } from '../utils/backupCrypto'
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
    localStorage.setItem('other-key', 'ignore me')
    indexedDbMocks.collect.mockResolvedValue({ 'itab-notes': [{ id: 'note-1' }] })

    await expect(collectBackupData()).resolves.toMatchObject({
      version: 2,
      localStorage: {
        'itab-settings': '{"showSearch":true}',
        'itab:netspeed:settings': '{"unit":"Mbps"}',
        'pomodoro-focus-time': '1500',
      },
      indexedDB: { 'itab-notes': [{ id: 'note-1' }] },
    })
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

  it('restores validated localStorage and IndexedDB data', async () => {
    const payload: ItabBackupPayload = {
      version: 2,
      exportedAt: '2026-06-26T00:00:00.000Z',
      localStorage: {
        'itab-settings': '{"showSearch":false}',
      },
      indexedDB: {
        'itab-notes': [{ id: 'note-1' }],
      },
    }

    await restoreBackupData(payload)

    expect(localStorage.getItem('itab-settings')).toBe('{"showSearch":false}')
    expect(indexedDbMocks.restore).toHaveBeenCalledWith({
      'itab-notes': [{ id: 'note-1' }],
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

  it('rejects localStorage write failures instead of reporting a successful restore', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage full', 'QuotaExceededError')
    })
    await expect(restoreBackupData({
      version: 2,
      localStorage: { 'itab-settings': '{}' },
      indexedDB: { 'itab-notes': [] },
    })).rejects.toThrow('备份恢复未完成。无法写入本地存储：itab-settings')
    expect(indexedDbMocks.restore).not.toHaveBeenCalled()
  })

  it('reports partial restore when a later localStorage write fails', async () => {
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key === 'itab-layout') throw new Error('Storage full')
      original.call(this, key, value)
    })
    await expect(restoreBackupData({
      version: 2,
      localStorage: { 'itab-settings': '{}', 'itab-layout': '[]' },
      indexedDB: {},
    })).rejects.toThrow('部分数据已写入')
    expect(localStorage.getItem('itab-settings')).toBe('{}')
    expect(indexedDbMocks.restore).not.toHaveBeenCalled()
  })

  it('propagates IndexedDB failures and reports already restored local data', async () => {
    indexedDbMocks.restore.mockRejectedValue(new Error('Database unavailable'))
    await expect(restoreBackupData({
      version: 2,
      localStorage: { 'itab-settings': '{}' },
      indexedDB: { 'itab-notes': [] },
    })).rejects.toThrow('备份恢复未完成。部分数据已写入，请排除问题后重新恢复。Database unavailable')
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
