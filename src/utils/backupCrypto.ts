const MAGIC_BYTES = new Uint8Array([0x49, 0x54, 0x42, 0x4c]) // "ITBL"
const CONTAINER_VERSION = 1
const PBKDF2_ITERATIONS = 100_000

export interface BackupContainerHeader {
  app: 'iTabLink'
  version: number
  compressed: 'gzip' | 'none'
  encrypted: boolean
  sha256?: string
  kdf?: 'PBKDF2-SHA256'
  iterations?: number
  salt?: string
  iv?: string
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function toExactArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return copy.buffer
}

async function gzipCompress(input: Uint8Array): Promise<Uint8Array> {
  const stream = new CompressionStream('gzip')
  const responsePromise = new Response(stream.readable).arrayBuffer()
  const writer = stream.writable.getWriter()
  await writer.write(toExactArrayBuffer(input))
  await writer.close()
  const buffer = await responsePromise
  return new Uint8Array(buffer)
}

async function gzipDecompress(input: Uint8Array): Promise<Uint8Array> {
  const stream = new DecompressionStream('gzip')
  const responsePromise = new Response(stream.readable).arrayBuffer()
  const writer = stream.writable.getWriter()
  await writer.write(toExactArrayBuffer(input))
  await writer.close()
  const buffer = await responsePromise
  return new Uint8Array(buffer)
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
  usage: KeyUsage[],
): Promise<CryptoKey> {
  const rawKey = new TextEncoder().encode(passphrase)
  const baseKey = await crypto.subtle.importKey('raw', rawKey, 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toExactArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usage,
  )
}

async function digest(bytes: Uint8Array) {
  return toBase64(new Uint8Array(await crypto.subtle.digest('SHA-256', toExactArrayBuffer(bytes))))
}

export async function packBackupContainer(payload: unknown, passphrase = ''): Promise<Uint8Array> {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(payload))
  const canGzip = typeof CompressionStream !== 'undefined'
  const compressedBytes = canGzip ? await gzipCompress(jsonBytes) : jsonBytes

  const trimmedPassphrase = passphrase.trim()
  let header: BackupContainerHeader
  let bodyBytes: Uint8Array

  if (trimmedPassphrase) {
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const key = await deriveAesKey(trimmedPassphrase, salt, PBKDF2_ITERATIONS, ['encrypt'])
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: toExactArrayBuffer(iv) },
      key,
      toExactArrayBuffer(compressedBytes),
    )
    bodyBytes = new Uint8Array(encrypted)
    header = {
      app: 'iTabLink',
      version: CONTAINER_VERSION,
      compressed: canGzip ? 'gzip' : 'none',
      encrypted: true,
      kdf: 'PBKDF2-SHA256',
      iterations: PBKDF2_ITERATIONS,
      salt: toBase64(salt),
      iv: toBase64(iv),
    }
  } else {
    bodyBytes = compressedBytes
    header = {
      app: 'iTabLink',
      version: CONTAINER_VERSION,
      compressed: canGzip ? 'gzip' : 'none',
      encrypted: false,
    }
  }

  header.sha256 = await digest(bodyBytes)
  const headerBytes = new TextEncoder().encode(JSON.stringify(header))
  const totalLength = 4 + 1 + 4 + headerBytes.length + bodyBytes.length
  const container = new Uint8Array(totalLength)
  const view = new DataView(container.buffer)

  container.set(MAGIC_BYTES, 0)
  view.setUint8(4, CONTAINER_VERSION)
  view.setUint32(5, headerBytes.length, false)
  container.set(headerBytes, 9)
  container.set(bodyBytes, 9 + headerBytes.length)

  return container
}

export async function inspectContainer(input: ArrayBuffer | Uint8Array, passphrase = '') {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
  if (bytes.byteLength < 10) {
    throw new Error('无效的备份文件：文件长度异常')
  }

  for (let i = 0; i < MAGIC_BYTES.length; i++) {
    if (bytes[i] !== MAGIC_BYTES[i]) {
      throw new Error('无效的备份文件格式（仅支持 .itablink 容器）')
    }
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const version = view.getUint8(4)
  if (version !== CONTAINER_VERSION) {
    throw new Error(`不支持的备份容器版本 (v${version})`)
  }

  const headerLength = view.getUint32(5, false)
  const headerEnd = 9 + headerLength
  if (headerLength === 0 || headerEnd > bytes.byteLength) {
    throw new Error('备份文件头已损坏')
  }

  let header: BackupContainerHeader
  try {
    const headerText = new TextDecoder().decode(bytes.subarray(9, headerEnd))
    header = JSON.parse(headerText) as BackupContainerHeader
  } catch {
    throw new Error('备份文件头解析失败')
  }

  if (
    !header ||
    header.app !== 'iTabLink' ||
    header.version !== version ||
    typeof header.encrypted !== 'boolean' ||
    !['gzip', 'none'].includes(header.compressed)
  ) {
    throw new Error('无效的备份文件来源')
  }

  let payloadBytes: Uint8Array = bytes.subarray(headerEnd)

  if (header.encrypted) {
    const trimmedPassphrase = passphrase.trim()
    if (!trimmedPassphrase) {
      throw new Error('该云端备份已启用端到端加密，请先填写加密口令')
    }
    if (!header.salt || !header.iv || !header.iterations) {
      throw new Error('加密备份缺少必要的密钥参数')
    }
    try {
      const salt = fromBase64(header.salt)
      const iv = fromBase64(header.iv)
      const key = await deriveAesKey(trimmedPassphrase, salt, header.iterations, ['decrypt'])
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: toExactArrayBuffer(iv) },
        key,
        toExactArrayBuffer(payloadBytes),
      )
      payloadBytes = new Uint8Array(decrypted)
    } catch {
      throw new Error('备份解密失败：加密口令错误或文件已损坏')
    }
  }

  if (header.sha256 !== undefined && header.sha256 !== (await digest(bytes.subarray(headerEnd))))
    throw new Error('备份完整性校验失败，文件已损坏')
  if (header.compressed === 'gzip') {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('当前环境不支持 gzip 解压')
    }
    try {
      payloadBytes = await gzipDecompress(payloadBytes)
    } catch {
      throw new Error('备份解压失败：文件已损坏')
    }
  }

  try {
    const jsonText = new TextDecoder().decode(payloadBytes)
    return {
      data: JSON.parse(jsonText) as unknown,
      encrypted: header.encrypted,
      verified: header.sha256 !== undefined,
    }
  } catch {
    throw new Error('云端备份内容不是有效的 JSON 数据')
  }
}

export async function unpackBackupContainer(input: ArrayBuffer | Uint8Array, passphrase = '') {
  return (await inspectContainer(input, passphrase)).data
}
