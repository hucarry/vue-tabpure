import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  collectBackupData,
  parseBackupPayload,
  restoreBackupData,
  type ItabBackupPayload,
} from '../utils/backupSync'

describe('backupSync', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('collects only itab-prefixed localStorage entries', () => {
    localStorage.setItem('itab-settings', '{"showSearch":true}')
    localStorage.setItem('other-key', 'ignore me')

    expect(collectBackupData().localStorage).toEqual({
      'itab-settings': '{"showSearch":true}',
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

  it('restores validated backup data', () => {
    const payload: ItabBackupPayload = {
      version: 1,
      exportedAt: '2026-06-26T00:00:00.000Z',
      localStorage: {
        'itab-settings': '{"showSearch":false}',
      },
    }

    restoreBackupData(payload)

    expect(localStorage.getItem('itab-settings')).toBe('{"showSearch":false}')
  })

  it('mirrors restored data to chrome extension storage when available', () => {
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

    restoreBackupData({
      version: 1,
      exportedAt: '2026-06-26T00:00:00.000Z',
      localStorage: {
        'itab-settings': '{"showSearch":true}',
      },
    })

    expect(set).toHaveBeenCalledWith({
      'itab-settings': '{"showSearch":true}',
      'itab-sync-meta:itab-settings': { updatedAt: expect.any(Number) },
    })
  })
})
