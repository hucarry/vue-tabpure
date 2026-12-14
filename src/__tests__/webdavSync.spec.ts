import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { packBackupContainer, unpackBackupContainer } from '../utils/backupCrypto'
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

  it('uploads encrypted .itablink container via PUT while excluding WebDAV credentials', async () => {
    localStorage.setItem('itab-settings', '{"theme":"dark"}')
    localStorage.setItem(webdavConfigStorageKey, JSON.stringify(sampleConfig))

    let uploadedBody: Uint8Array | null = null
    const fetchMock = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'HEAD') return new Response(null, { status: 404 })
      uploadedBody = init?.body as Uint8Array
      return new Response('', { status: 201 })
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await uploadWebDavBackup({
      ...sampleConfig,
      encryptionPassphrase: 'pass-123',
    })
    expect(result.updatedAt).toBeTruthy()
    expect(uploadedBody).toBeInstanceOf(Uint8Array)

    const parsed = (await unpackBackupContainer(uploadedBody!, 'pass-123')) as {
      localStorage: Record<string, string>
    }
    expect(parsed.localStorage['itab-settings']).toBe('{"theme":"dark"}')
    expect(parsed.localStorage[webdavConfigStorageKey]).toBeUndefined()
  })

  it('creates nested WebDAV directories via MKCOL only when PUT returns 404', async () => {
    const calls: Array<{ url: string; method?: string }> = []
    let putCount = 0
    const fetchMock = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const target = String(url)
      calls.push({ url: target, method: init?.method })
      if (init?.method === 'HEAD') return new Response(null, { status: 404 })
      if (init?.method === 'PUT') {
        putCount += 1
        return new Response('', { status: putCount === 1 ? 404 : 201 })
      }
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
      remotePath: 'AppBackups/iTabLink/itablink-backup.itablink',
    })

    expect(calls).toEqual([
      {
        url: 'https://dav.jianguoyun.com/dav/AppBackups/iTabLink/itablink-backup.itablink',
        method: 'HEAD',
      },
      {
        url: 'https://dav.jianguoyun.com/dav/AppBackups/iTabLink/itablink-backup.itablink',
        method: 'PUT',
      },
      { url: 'https://dav.jianguoyun.com/dav/AppBackups/', method: 'PROPFIND' },
      { url: 'https://dav.jianguoyun.com/dav/AppBackups/iTabLink/', method: 'PROPFIND' },
      { url: 'https://dav.jianguoyun.com/dav/AppBackups/iTabLink/', method: 'MKCOL' },
      {
        url: 'https://dav.jianguoyun.com/dav/AppBackups/iTabLink/itablink-backup.itablink',
        method: 'PUT',
      },
    ])
  })

  it('downloads and restores validated .itablink container via GET', async () => {
    const remotePayload = {
      version: 2,
      exportedAt: '2026-12-10T10:00:00.000Z',
      localStorage: {
        'itab-settings': '{"theme":"light"}',
      },
      indexedDB: {
        'itab-notes': [{ id: 'n1', content: 'note' }],
      },
    }
    const container = await packBackupContainer(remotePayload, 'pass-123')

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(container as BodyInit, { status: 200 })),
    )

    await restoreWebDavBackup({
      ...sampleConfig,
      encryptionPassphrase: 'pass-123',
    })

    expect(localStorage.getItem('itab-settings')).toBe('{"theme":"light"}')
    expect(indexedDbMocks.restore).toHaveBeenCalledWith({
      'itab-notes': [{ id: 'n1', content: 'note' }],
    })
  })
})

it('does not overwrite a newer WebDAV file without confirmation and stops on concurrent updates', async () => {
  localStorage.clear()
  localStorage.setItem('itab-settings', '{}')
  indexedDbMocks.collect.mockResolvedValue({})
  const head = () =>
    new Response(null, {
      headers: { ETag: '"revision-2"', 'Last-Modified': 'Thu, 10 Dec 2026 12:00:00 GMT' },
    })
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(head())
    .mockResolvedValueOnce(head())
    .mockResolvedValueOnce(new Response(null, { status: 412 }))
  vi.stubGlobal('fetch', fetchMock)
  try {
    const config = { ...sampleConfig, lastSyncedAt: '2026-12-09T00:00:00Z' }
    const cancel = vi.fn(() => false)
    await expect(uploadWebDavBackup(config, cancel)).rejects.toThrow('停止上传')
    expect(cancel).toHaveBeenCalledWith(expect.stringContaining('已更新'))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    await expect(uploadWebDavBackup(config, () => true)).rejects.toThrow('远端备份已变化')
    expect(fetchMock.mock.calls[2]?.[1].headers['If-Match']).toBe('"revision-2"')
  } finally {
    vi.unstubAllGlobals()
  }
})
