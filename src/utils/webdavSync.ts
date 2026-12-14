import { packBackupContainer, unpackBackupContainer } from './backupCrypto'
import { collectBackupData, restoreBackupData } from './backupSync'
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

  const base = trimmedServer.endsWith('/') ? trimmedServer : `${trimmedServer}/`
  const cleanPath = (remotePath.trim() || defaultWebDavConfig.remotePath).replace(/^\/+/, '')
  return new URL(cleanPath, base).toString()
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

async function ensureHostPermission(url: string): Promise<boolean | null> {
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
    const granted = await permissions.contains({ origins: [originPattern] })
    if (!granted) {
      const accepted = await permissions.request({ origins: [originPattern] })
      if (!accepted) {
        throw new Error('未授予该 WebDAV 域名的网络访问权限')
      }
      return true
    }
    return true
  } catch (error) {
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
): Promise<Response> {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), WEBDAV_TIMEOUT_MS)

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      credentials: 'omit',
      cache: 'no-store',
    })
  } catch (error) {
    if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError') {
      throw new Error('WebDAV 请求超时，请检查网络连接或服务器地址')
    }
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

export async function testWebDavConnection(config: WebDavConfig): Promise<void> {
  validateCredentials(config)
  const dirUrl = buildWebDavDirectoryUrl(config.serverUrl)
  const permissionGranted = await ensureHostPermission(dirUrl)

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
  )
  assertWebDavOk(response, '连接测试')
}

async function ensureWebDavDirectories(
  serverUrl: string,
  remotePath: string,
  authHeader: string,
  permissionGranted: boolean | null,
): Promise<void> {
  const cleanPath = (remotePath.trim() || defaultWebDavConfig.remotePath).replace(/^\/+/, '')
  const segments = cleanPath.split('/').filter(Boolean)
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

export async function uploadWebDavBackup(config: WebDavConfig): Promise<{ updatedAt: string }> {
  validateCredentials(config)
  const fileUrl = buildWebDavFileUrl(config.serverUrl, config.remotePath)
  const permissionGranted = await ensureHostPermission(fileUrl)
  const authHeader = buildBasicAuthHeader(config.username.trim(), config.password)

  const payload = await collectBackupData()
  // 安全隔离：不将 WebDAV 明文应用密码随备份上传
  const sanitizedLocalStorage = { ...payload.localStorage }
  delete sanitizedLocalStorage[webdavConfigStorageKey]
  const safePayload = {
    ...payload,
    localStorage: sanitizedLocalStorage,
  }

  const packed = await packBackupContainer(safePayload, config.encryptionPassphrase)

  const putBackup = () =>
    fetchWebDav(
      fileUrl,
      {
        method: 'PUT',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/octet-stream',
        },
        body: packed as BodyInit,
      },
      permissionGranted,
    )

  // 优先直接 PUT，减少 3 次目录探测往返；仅在目录不存在 (404/409) 时按级创建后重试
  let response = await putBackup()
  if (response.status === 404 || response.status === 409) {
    await ensureWebDavDirectories(
      config.serverUrl,
      config.remotePath,
      authHeader,
      permissionGranted,
    )
    response = await putBackup()
  }
  assertWebDavOk(response, '上传备份')

  const updatedAt = safePayload.exportedAt
  saveWebDavConfig({
    ...config,
    lastSyncedAt: updatedAt,
  })

  return { updatedAt }
}

export async function restoreWebDavBackup(
  config: WebDavConfig,
): Promise<{ updatedAt: string; mirrorSynced: boolean }> {
  validateCredentials(config)
  const fileUrl = buildWebDavFileUrl(config.serverUrl, config.remotePath)
  const permissionGranted = await ensureHostPermission(fileUrl)

  const response = await fetchWebDav(
    fileUrl,
    {
      method: 'GET',
      headers: {
        Authorization: buildBasicAuthHeader(config.username.trim(), config.password),
      },
    },
    permissionGranted,
  )
  assertWebDavOk(response, '拉取备份')

  const buffer = await response.arrayBuffer()
  const parsed = await unpackBackupContainer(buffer, config.encryptionPassphrase)

  const mirrorSynced = await restoreBackupData(parsed)
  const updatedAt = new Date().toISOString()
  saveWebDavConfig({
    ...config,
    lastSyncedAt: updatedAt,
  })
  return { updatedAt, mirrorSynced }
}
