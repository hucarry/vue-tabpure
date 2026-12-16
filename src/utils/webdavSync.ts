import { packBackupContainer } from './backupCrypto'
import { collectBackupData, restoreBackupData, inspectBackup } from './backupSync'
import { getJsonStorage, setJsonStorage } from './storageAdapter'

export interface WebDavConfig {
  serverUrl: string
  username: string
  password: string
  remotePath: string
  encryptionPassphrase?: string
  lastSyncedAt: string
}

export const webdavConfigStorageKey = 'itab-webdav-config'

export const defaultWebDavConfig: WebDavConfig = {
  serverUrl: 'https://dav.jianguoyun.com/dav/',
  username: '',
  password: '',
  remotePath: '我的坚果云/AppBackups/iTabLink/itablink-backup.itablink',
  encryptionPassphrase: '',
  lastSyncedAt: '',
}

const WEBDAV_TIMEOUT_MS = 12000

export interface WebDavRequestOptions {
  signal?: AbortSignal
}

export class WebDavCancelledError extends Error {
  constructor() {
    super('WebDAV 操作已取消')
    this.name = 'AbortError'
  }
}

export class WebDavTimeoutError extends Error {
  constructor() {
    super('WebDAV 请求超时，请检查网络连接或服务器地址')
    this.name = 'TimeoutError'
  }
}

function throwIfCancelled(options: WebDavRequestOptions) {
  if (options.signal?.aborted) throw new WebDavCancelledError()
}

async function awaitWebDavStep<T>(value: Promise<T>, options: WebDavRequestOptions): Promise<T> {
  let abort: () => void = () => {}
  const cancelled = new Promise<never>((_, reject) => {
    abort = () => reject(new WebDavCancelledError())
    options.signal?.addEventListener('abort', abort, { once: true })
    if (options.signal?.aborted) abort()
  })
  try {
    const result = await Promise.race([value, cancelled])
    throwIfCancelled(options)
    return result
  } finally {
    options.signal?.removeEventListener('abort', abort)
  }
}

async function readResponseBody(response: Response, signal: AbortSignal): Promise<ArrayBuffer> {
  if (!response.body) return new ArrayBuffer(0)
  const reader = response.body.getReader()
  const abort = () => {
    void reader.cancel().catch(() => undefined)
  }
  signal.addEventListener('abort', abort, { once: true })
  const chunks: Uint8Array[] = []
  let length = 0
  try {
    for (;;) {
      if (signal.aborted) throw new DOMException('The operation was aborted', 'AbortError')
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      length += value.byteLength
    }
    const bytes = new Uint8Array(length)
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.byteLength
    }
    return bytes.buffer
  } finally {
    signal.removeEventListener('abort', abort)
    reader.releaseLock()
  }
}

export function loadWebDavConfig(): WebDavConfig {
  const saved = getJsonStorage<Partial<WebDavConfig> | null>(webdavConfigStorageKey, null)
  if (!saved || typeof saved !== 'object') {
    return { ...defaultWebDavConfig }
  }
  return {
    serverUrl:
      typeof saved.serverUrl === 'string' && saved.serverUrl.trim()
        ? saved.serverUrl.trim()
        : defaultWebDavConfig.serverUrl,
    username: typeof saved.username === 'string' ? saved.username : '',
    password: typeof saved.password === 'string' ? saved.password : '',
    remotePath:
      typeof saved.remotePath === 'string' && saved.remotePath.trim()
        ? saved.remotePath.trim()
        : defaultWebDavConfig.remotePath,
    encryptionPassphrase:
      typeof saved.encryptionPassphrase === 'string' ? saved.encryptionPassphrase : '',
    lastSyncedAt: typeof saved.lastSyncedAt === 'string' ? saved.lastSyncedAt : '',
  }
}

export function saveWebDavConfig(config: WebDavConfig): boolean {
  return setJsonStorage(webdavConfigStorageKey, config)
}

export function buildWebDavFileUrl(serverUrl: string, remotePath: string): string {
  const trimmedServer = serverUrl.trim()
  if (!trimmedServer) {
    throw new Error('请输入 WebDAV 服务器地址')
  }

  let parsed: URL
  try {
    parsed = new URL(trimmedServer)
  } catch {
    throw new Error('WebDAV 服务器地址格式不正确')
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('WebDAV 服务器地址仅支持 http 或 https 协议')
  }

  const base = new URL(trimmedServer)
  // Keep credentials scoped to the configured DAV endpoint. Encode each path
  // segment as data so remotePath cannot replace the host or escape its root.
  base.search = ''
  base.hash = ''
  if (!base.pathname.endsWith('/')) base.pathname += '/'
  const segments = getRemotePathSegments(remotePath)
  const result = new URL(segments.map(encodeURIComponent).join('/'), base)
  if (result.origin !== base.origin || !result.pathname.startsWith(base.pathname)) {
    throw new Error('WebDAV 远程路径必须位于服务器地址目录内')
  }
  return result.toString()
}

function getRemotePathSegments(remotePath: string) {
  const cleanPath = (remotePath.trim() || defaultWebDavConfig.remotePath).replace(/^\/+/, '')
  return cleanPath
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      let decoded: string
      try {
        decoded = decodeURIComponent(segment)
      } catch {
        throw new Error('WebDAV 远程路径格式不正确')
      }
      if (decoded === '.' || decoded === '..' || /[\\/]/.test(decoded)) {
        throw new Error('WebDAV 远程路径格式不正确')
      }
      return decoded
    })
}

export function buildWebDavDirectoryUrl(serverUrl: string): string {
  const trimmedServer = serverUrl.trim()
  let parsed: URL
  try {
    parsed = new URL(trimmedServer)
  } catch {
    throw new Error('WebDAV 服务器地址格式不正确')
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('WebDAV 服务器地址仅支持 http 或 https 协议')
  }
  return trimmedServer.endsWith('/') ? trimmedServer : `${trimmedServer}/`
}

export function buildBasicAuthHeader(username: string, password: string): string {
  const raw = `${username}:${password}`
  const bytes = new TextEncoder().encode(raw)
  let binary = ''
  bytes.forEach((b) => {
    binary += String.fromCharCode(b)
  })
  return `Basic ${btoa(binary)}`
}

function validateCredentials(config: WebDavConfig) {
  if (!config.username.trim()) {
    throw new Error('请输入 WebDAV 账号')
  }
  if (!config.password) {
    throw new Error('请输入 WebDAV 应用密码')
  }
}

async function ensureHostPermission(
  url: string,
  options: WebDavRequestOptions,
): Promise<boolean | null> {
  const chromeApi = (
    globalThis as {
      chrome?: {
        permissions?: {
          contains?: (req: { origins: string[] }) => Promise<boolean>
          request?: (req: { origins: string[] }) => Promise<boolean>
        }
      }
    }
  ).chrome

  const permissions = chromeApi?.permissions
  if (!permissions?.contains || !permissions?.request) {
    return null
  }

  const originPattern = `${new URL(url).origin}/*`
  try {
    const granted = await awaitWebDavStep(
      permissions.contains({ origins: [originPattern] }),
      options,
    )
    if (!granted) {
      const accepted = await awaitWebDavStep(
        permissions.request({ origins: [originPattern] }),
        options,
      )
      if (!accepted) {
        throw new Error('未授予该 WebDAV 域名的网络访问权限')
      }
      return true
    }
    return true
  } catch (error) {
    if (error instanceof WebDavCancelledError) throw error
    if (error instanceof Error && error.message.includes('权限')) {
      throw error
    }
    return false
  }
}

async function fetchWebDav(
  url: string,
  init: RequestInit,
  permissionGranted: boolean | null,
  options?: WebDavRequestOptions,
): Promise<Response>
async function fetchWebDav<T>(
  url: string,
  init: RequestInit,
  permissionGranted: boolean | null,
  options: WebDavRequestOptions,
  consume: (response: Response, signal: AbortSignal) => Promise<T> | T,
): Promise<T>
async function fetchWebDav<T>(
  url: string,
  init: RequestInit,
  permissionGranted: boolean | null,
  options: WebDavRequestOptions = {},
  consume?: (response: Response, signal: AbortSignal) => Promise<T> | T,
): Promise<Response | T> {
  throwIfCancelled(options)
  const controller = new AbortController()
  let timedOut = false
  let response: Response | undefined
  const abortFromCaller = () => controller.abort()
  if (options.signal?.aborted) abortFromCaller()
  else options.signal?.addEventListener('abort', abortFromCaller, { once: true })
  const timeoutId = window.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, WEBDAV_TIMEOUT_MS)
  let rejectAbort: () => void = () => {}
  const aborted = new Promise<never>((_, reject) => {
    rejectAbort = () => reject(new DOMException('The operation was aborted', 'AbortError'))
    controller.signal.addEventListener('abort', rejectAbort, { once: true })
  })

  try {
    response = await Promise.race([
      fetch(url, {
        ...init,
        signal: controller.signal,
        credentials: 'omit',
        cache: 'no-store',
      }),
      aborted,
    ])
    if (consume) {
      const value = await Promise.race([
        Promise.resolve(consume(response, controller.signal)),
        aborted,
      ])
      throwIfCancelled(options)
      return value
    }
    // These callers only need status and headers. Release unread PROPFIND bodies.
    void response.body?.cancel().catch(() => undefined)
    throwIfCancelled(options)
    return response
  } catch (error) {
    if (options.signal?.aborted) throw new WebDavCancelledError()
    if (timedOut) throw new WebDavTimeoutError()
    const isExtensionEnv = Boolean(
      (globalThis as { chrome?: { runtime?: { id?: string } } }).chrome?.runtime?.id,
    )
    if (!isExtensionEnv) {
      throw new Error(
        '无法直连 WebDAV（当前为本地网页模式，坚果云等服务端不支持浏览器跨域，请在 Edge 扩展中加载 dist/ 后使用）',
      )
    }
    const rawDetail = error instanceof Error ? error.message : String(error)
    const permNote =
      permissionGranted === false
        ? '域名权限未生效'
        : permissionGranted === true
          ? '域名权限已授予'
          : '无法读取权限状态'
    throw new Error(
      `无法连接到 WebDAV 服务器（${permNote}，错误：${rawDetail}）。请打开 F12 Console/Network 查看具体拦截原因`,
    )
  } finally {
    window.clearTimeout(timeoutId)
    options.signal?.removeEventListener('abort', abortFromCaller)
    controller.signal.removeEventListener('abort', rejectAbort)
    if (controller.signal.aborted && response?.body && !response.body.locked)
      void response.body.cancel().catch(() => undefined)
  }
}

function assertWebDavOk(response: Response, actionLabel: string) {
  if (response.ok || response.status === 207) {
    return
  }
  if (response.status === 401 || response.status === 403) {
    throw new Error('WebDAV 认证失败，请检查账号或应用专用密码')
  }
  if (response.status === 404) {
    throw new Error(`${actionLabel}失败：远程文件或目录不存在 (404)`)
  }
  throw new Error(`${actionLabel}失败 (HTTP ${response.status})`)
}

export async function testWebDavConnection(
  config: WebDavConfig,
  options: WebDavRequestOptions = {},
): Promise<void> {
  throwIfCancelled(options)
  validateCredentials(config)
  const dirUrl = buildWebDavDirectoryUrl(config.serverUrl)
  const permissionGranted = await ensureHostPermission(dirUrl, options)
  throwIfCancelled(options)

  const response = await fetchWebDav(
    dirUrl,
    {
      method: 'PROPFIND',
      headers: {
        Authorization: buildBasicAuthHeader(config.username.trim(), config.password),
        Depth: '0',
      },
    },
    permissionGranted,
    options,
  )
  assertWebDavOk(response, '连接测试')
}

async function ensureWebDavDirectories(
  serverUrl: string,
  remotePath: string,
  authHeader: string,
  permissionGranted: boolean | null,
  options: WebDavRequestOptions = {},
): Promise<void> {
  const segments = getRemotePathSegments(remotePath)
  if (segments.length <= 1) {
    return
  }

  let currentBase = buildWebDavDirectoryUrl(serverUrl)
  const dirSegments = segments.slice(0, -1)

  for (const segment of dirSegments) {
    currentBase = `${currentBase}${encodeURIComponent(segment)}/`
    const checkRes = await fetchWebDav(
      currentBase,
      {
        method: 'PROPFIND',
        headers: {
          Authorization: authHeader,
          Depth: '0',
        },
      },
      permissionGranted,
      options,
    )
    if (checkRes.status === 401 || checkRes.status === 403) {
      throw new Error('WebDAV 认证失败，请检查账号或应用专用密码')
    }
    if (checkRes.ok || checkRes.status === 207) {
      continue
    }

    const res = await fetchWebDav(
      currentBase,
      {
        method: 'MKCOL',
        headers: {
          Authorization: authHeader,
        },
      },
      permissionGranted,
      options,
    )
    if (res.status === 401 || res.status === 403) {
      throw new Error('WebDAV 认证失败，请检查账号或应用专用密码')
    }
    // 201 Created, 200/204 OK, 405 Method Not Allowed (目录已存在)
    if (!res.ok && res.status !== 405) {
      throw new Error(`创建远程目录失败 (HTTP ${res.status})`)
    }
  }
}

export async function uploadWebDavBackup(
  config: WebDavConfig,
  confirmOverwrite?: (warning: string) => boolean,
  options: WebDavRequestOptions = {},
): Promise<{ updatedAt: string }> {
  throwIfCancelled(options)
  validateCredentials(config)
  const fileUrl = buildWebDavFileUrl(config.serverUrl, config.remotePath)
  const permissionGranted = await ensureHostPermission(fileUrl, options)
  throwIfCancelled(options)
  const authHeader = buildBasicAuthHeader(config.username.trim(), config.password)

  const probe = await fetchWebDav(
    fileUrl,
    { method: 'HEAD', headers: { Authorization: authHeader } },
    permissionGranted,
    options,
  )
  const condition: Record<string, string> = {}
  if (probe.status === 404) condition['If-None-Match'] = '*'
  else {
    if (![405, 501].includes(probe.status)) assertWebDavOk(probe, '检查远端版本')
    const modified = probe.headers.get('Last-Modified')
    const tag = probe.headers.get('ETag')
    if (tag && !tag.startsWith('W/')) condition['If-Match'] = tag
    else if (modified) condition['If-Unmodified-Since'] = modified
    const warning =
      modified && Date.parse(modified) > Date.parse(config.lastSyncedAt)
        ? '远端备份在上次同步后已更新。'
        : modified
          ? `远端已有备份，修改时间为 ${modified}。`
          : '无法确认远端版本，可能覆盖其他设备的备份。'
    if (!confirmOverwrite?.(warning + '确定覆盖远端文件吗？'))
      throw new Error('已停止上传，远端备份未覆盖')
  }
  const payload = await awaitWebDavStep(collectBackupData(), options)
  throwIfCancelled(options)
  // 安全隔离：不将 WebDAV 明文应用密码随备份上传
  const sanitizedLocalStorage = { ...payload.localStorage }
  delete sanitizedLocalStorage[webdavConfigStorageKey]
  const safePayload = {
    ...payload,
    localStorage: sanitizedLocalStorage,
  }

  const packed = await awaitWebDavStep(
    packBackupContainer(safePayload, config.encryptionPassphrase),
    options,
  )
  throwIfCancelled(options)

  const putBackup = async () => {
    throwIfCancelled(options)
    try {
      return await fetchWebDav(
        fileUrl,
        {
          method: 'PUT',
          headers: {
            Authorization: authHeader,
            ...condition,
            'Content-Type': 'application/octet-stream',
          },
          body: packed as BodyInit,
        },
        permissionGranted,
        options,
      )
    } catch (error) {
      if (error instanceof WebDavCancelledError || error instanceof WebDavTimeoutError) {
        error.message += '；服务器可能已保存备份，请重新检查远端版本'
      }
      throw error
    }
  }

  // 优先直接 PUT，减少 3 次目录探测往返；仅在目录不存在 (404/409) 时按级创建后重试
  let response = await putBackup()
  if (response.status === 404 || response.status === 409) {
    await ensureWebDavDirectories(
      config.serverUrl,
      config.remotePath,
      authHeader,
      permissionGranted,
      options,
    )
    response = await putBackup()
  }
  if (response.status === 412) throw new Error('远端备份已变化，请重新检查后再上传')
  assertWebDavOk(response, '上传备份')

  const updatedAt = safePayload.exportedAt
  saveWebDavConfig({
    ...config,
    lastSyncedAt: updatedAt,
  })

  return { updatedAt }
}

export async function downloadWebDavBackup(
  config: WebDavConfig,
  options: WebDavRequestOptions = {},
) {
  throwIfCancelled(options)
  validateCredentials(config)
  const fileUrl = buildWebDavFileUrl(config.serverUrl, config.remotePath)
  const permissionGranted = await ensureHostPermission(fileUrl, options)
  throwIfCancelled(options)

  const { buffer, response } = await fetchWebDav(
    fileUrl,
    {
      method: 'GET',
      headers: {
        Authorization: buildBasicAuthHeader(config.username.trim(), config.password),
      },
    },
    permissionGranted,
    options,
    async (response, signal) => {
      if (!(response.ok || response.status === 207)) {
        void response.body?.cancel().catch(() => undefined)
        return { buffer: undefined, response }
      }
      return { buffer: await readResponseBody(response, signal), response }
    },
  )
  assertWebDavOk(response, '拉取备份')
  throwIfCancelled(options)
  const preview = await awaitWebDavStep(
    inspectBackup(buffer!, config.encryptionPassphrase),
    options,
  )
  throwIfCancelled(options)
  const modified = response.headers.get('Last-Modified') || preview.payload.exportedAt
  return { ...preview, modified, conflict: Date.parse(modified) > Date.parse(config.lastSyncedAt) }
}
export async function restoreWebDavBackup(
  config: WebDavConfig,
  options: WebDavRequestOptions = {},
) {
  const preview = await downloadWebDavBackup(config, options)
  throwIfCancelled(options)
  if (preview.conflict) throw new Error('远端备份已变化，请先预览并确认恢复')
  const mirrorSynced = await restoreBackupData(preview.payload)
  const updatedAt = new Date().toISOString()
  saveWebDavConfig({
    ...config,
    lastSyncedAt: updatedAt,
  })
  return { updatedAt, mirrorSynced }
}
