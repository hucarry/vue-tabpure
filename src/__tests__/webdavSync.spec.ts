import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { packBackupContainer, unpackBackupContainer } from '../utils/backupCrypto'
import {
  buildBasicAuthHeader,
  buildWebDavDirectoryUrl,
  buildWebDavFileUrl,
  downloadWebDavBackup,
  restoreWebDavBackup,
  testWebDavConnection,
  uploadWebDavBackup,
  WebDavCancelledError,
  WebDavTimeoutError,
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
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('builds safe WebDAV file URLs and rejects invalid protocols', () => {
    expect(buildWebDavFileUrl('https://dav.jianguoyun.com/dav', '/folder/backup.json')).toBe(
      'https://dav.jianguoyun.com/dav/folder/backup.json',
    )
    expect(() => buildWebDavFileUrl('javascript:alert(1)', 'backup.json')).toThrow('HTTPS')
    expect(() => buildWebDavFileUrl('http://dav.example/dav/', 'backup.json')).toThrow('HTTPS')
    expect(() => buildWebDavFileUrl('ftp://dav.example/dav/', 'backup.json')).toThrow('HTTPS')
    expect(() => buildWebDavDirectoryUrl('http://dav.example/dav/')).toThrow('HTTPS')
  })

  it('keeps remote paths inside the configured server directory and encodes URL syntax', () => {
    expect(buildWebDavFileUrl('https://dav.example/dav/', 'folder name/a#b?.itablink')).toBe(
      'https://dav.example/dav/folder%20name/a%23b%3F.itablink',
    )
    expect(buildWebDavFileUrl('https://dav.example/dav/', 'https://evil.example/steal')).toBe(
      'https://dav.example/dav/https%3A/evil.example/steal',
    )
    expect(() => buildWebDavFileUrl('https://dav.example/dav/', '../steal')).toThrow(
      '远程路径格式不正确',
    )
    expect(() => buildWebDavFileUrl('https://dav.example/dav/', '%2e%2e/steal')).toThrow(
      '远程路径格式不正确',
    )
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

  it('times out while the response body is still pending', async () => {
    vi.useFakeTimers()
    const cancel = vi.fn()
    const pendingBody = new ReadableStream<Uint8Array>({ cancel })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(pendingBody, { status: 200 })))
    const request = downloadWebDavBackup(sampleConfig)
    const rejected = expect(request).rejects.toBeInstanceOf(WebDavTimeoutError)
    await vi.advanceTimersByTimeAsync(12000)
    await rejected
    expect(cancel).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('cancels a pending response body and reports the operation as cancelled', async () => {
    vi.useFakeTimers()
    const cancel = vi.fn()
    const pendingBody = new ReadableStream<Uint8Array>({ cancel })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(pendingBody, { status: 200 })))
    const controller = new AbortController()
    const request = downloadWebDavBackup(sampleConfig, { signal: controller.signal })
    await vi.advanceTimersByTimeAsync(0)
    controller.abort()
    await expect(request).rejects.toBeInstanceOf(WebDavCancelledError)
    expect(cancel).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('releases the deadline and caller listener after a complete download', async () => {
    const container = await packBackupContainer({
      version: 2,
      localStorage: { 'itab-settings': '{}' },
      indexedDB: {},
    })
    vi.useFakeTimers()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(container as BodyInit)))
    const controller = new AbortController()
    const add = vi.spyOn(controller.signal, 'addEventListener')
    const remove = vi.spyOn(controller.signal, 'removeEventListener')
    await expect(
      downloadWebDavBackup(sampleConfig, { signal: controller.signal }),
    ).resolves.toMatchObject({
      payload: { localStorage: { 'itab-settings': '{}' } },
    })
    expect(vi.getTimerCount()).toBe(0)
    expect(remove).toHaveBeenCalledWith('abort', add.mock.calls[0]?.[1])
  })

  it('keeps HTTP errors distinct from transport failures during download', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })))
    await expect(downloadWebDavBackup(sampleConfig)).rejects.toThrow('WebDAV 认证失败')
  })

  it('does not request a host or send a request for an already cancelled operation', async () => {
    const fetch = vi.fn()
    const contains = vi.fn()
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('chrome', { permissions: { contains } })
    const controller = new AbortController()
    controller.abort()
    await expect(
      testWebDavConnection(sampleConfig, { signal: controller.signal }),
    ).rejects.toBeInstanceOf(WebDavCancelledError)
    expect(fetch).not.toHaveBeenCalled()
    expect(contains).not.toHaveBeenCalled()
  })

  it('reports an uncertain remote result when a PUT is cancelled', async () => {
    localStorage.setItem('itab-settings', '{}')
    const controller = new AbortController()
    let putStarted: () => void = () => {}
    const started = new Promise<void>((resolve) => {
      putStarted = resolve
    })
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url, init) => {
        if (init.method === 'HEAD') return new Response(null, { status: 404 })
        putStarted()
        return new Promise<Response>(() => {})
      }),
    )
    const request = uploadWebDavBackup(sampleConfig, undefined, { signal: controller.signal })
    await started
    controller.abort()
    await expect(request).rejects.toThrow('服务器可能已保存备份，请重新检查远端版本')
    expect(localStorage.getItem(webdavConfigStorageKey)).toBeNull()
  })

  it('still refuses host permission before any WebDAV request', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('chrome', {
      permissions: {
        contains: vi.fn().mockResolvedValue(false),
        request: vi.fn().mockResolvedValue(false),
      },
    })
    await expect(downloadWebDavBackup(sampleConfig)).rejects.toThrow('未授予')
    expect(fetch).not.toHaveBeenCalled()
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
