import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildBasicAuthHeader,
  buildWebDavFileUrl,
  restoreWebDavBackup,
  testWebDavConnection,
  uploadWebDavBackup,
  webdavConfigStorageKey,
  type WebDavConfig,
} from '../utils/webdavSync'

const indexedDbMocks = vi.hoisted(() => ({
  collect: vi.fn<() => Promise<Record<string, unknown>>>(),
  restore: vi.fn<(data: Record<string, unknown>) => Promise<void>>(),
}))

vi.mock('../utils/widgetIndexedDb', () => ({
  collectWidgetIndexedDbData: indexedDbMocks.collect,
  restoreWidgetIndexedDbData: indexedDbMocks.restore,
}))

const sampleConfig: WebDavConfig = {
  serverUrl: 'https://dav.jianguoyun.com/dav/',
  username: 'alice@example.com',
  password: 'app-password-123',
  remotePath: 'itablink-backup.json',
  lastSyncedAt: '',
}

describe('webdavSync', () => {
  beforeEach(() => {
    localStorage.clear()
    indexedDbMocks.collect.mockReset().mockResolvedValue({})
    indexedDbMocks.restore.mockReset().mockResolvedValue()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('builds safe WebDAV file URLs and rejects invalid protocols', () => {
    expect(buildWebDavFileUrl('https://dav.jianguoyun.com/dav', '/folder/backup.json')).toBe(
      'https://dav.jianguoyun.com/dav/folder/backup.json',
    )
    expect(() => buildWebDavFileUrl('javascript:alert(1)', 'backup.json')).toThrow('http 或 https')
  })

  it('encodes UTF-8 Basic Auth headers properly', () => {
    const header = buildBasicAuthHeader('用户', '密码123')
    expect(header.startsWith('Basic ')).toBe(true)
  })

  it('tests WebDAV connection using PROPFIND and reports auth errors', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 207 }))
      .mockResolvedValueOnce(new Response('', { status: 401 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(testWebDavConnection(sampleConfig)).resolves.toBeUndefined()
    expect(fetchMock).toHaveBeenCalledWith(
      'https://dav.jianguoyun.com/dav/',
      expect.objectContaining({ method: 'PROPFIND' }),
    )

    await expect(testWebDavConnection(sampleConfig)).rejects.toThrow('认证失败')
  })

  it('uploads backup JSON via PUT while excluding WebDAV credentials', async () => {
    localStorage.setItem('itab-settings', '{"theme":"dark"}')
    localStorage.setItem(webdavConfigStorageKey, JSON.stringify(sampleConfig))

    let uploadedBody = ''
    const fetchMock = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      uploadedBody = String(init?.body ?? '')
      return new Response('', { status: 201 })
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await uploadWebDavBackup(sampleConfig)
    expect(result.updatedAt).toBeTruthy()

    const parsed = JSON.parse(uploadedBody) as { localStorage: Record<string, string> }
    expect(parsed.localStorage['itab-settings']).toBe('{"theme":"dark"}')
    expect(parsed.localStorage[webdavConfigStorageKey]).toBeUndefined()
  })

  it('creates nested WebDAV directories via MKCOL only when missing before uploading backup', async () => {
    const calls: Array<{ url: string; method?: string }> = []
    const fetchMock = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const target = String(url)
      calls.push({ url: target, method: init?.method })
      if (init?.method === 'PROPFIND') {
        return new Response('', {
          status: target.endsWith('/AppBackups/') ? 207 : 404,
        })
      }
      return new Response('', { status: 201 })
    })
    vi.stubGlobal('fetch', fetchMock)

    await uploadWebDavBackup({
      ...sampleConfig,
      remotePath: 'AppBackups/iTabLink/itablink-backup.json',
    })

    expect(calls).toEqual([
      { url: 'https://dav.jianguoyun.com/dav/AppBackups/', method: 'PROPFIND' },
      { url: 'https://dav.jianguoyun.com/dav/AppBackups/iTabLink/', method: 'PROPFIND' },
      { url: 'https://dav.jianguoyun.com/dav/AppBackups/iTabLink/', method: 'MKCOL' },
      {
        url: 'https://dav.jianguoyun.com/dav/AppBackups/iTabLink/itablink-backup.json',
        method: 'PUT',
      },
    ])
  })

  it('downloads and restores validated backup JSON via GET', async () => {
    const remotePayload = {
      version: 2,
      exportedAt: '2026-12-10T10:00:00.000Z',
      localStorage: {
        'itab-settings': '{"theme":"light"}',
      },
      indexedDB: {
        'itab-notes': [{ id: 'n1' }],
      },
    }

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify(remotePayload), { status: 200 })),
    )

    await restoreWebDavBackup(sampleConfig)

    expect(localStorage.getItem('itab-settings')).toBe('{"theme":"light"}')
    expect(indexedDbMocks.restore).toHaveBeenCalledWith({ 'itab-notes': [{ id: 'n1' }] })
  })
})
