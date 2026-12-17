export function formatTimestamp(tsSeconds: number): string {
  if (!Number.isFinite(tsSeconds)) return '无效时间戳'
  const date = new Date(tsSeconds * 1000)
  if (Number.isNaN(date.getTime())) return '无效时间戳'
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function parseDateToTimestamp(input: string): number | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  const ms = Date.parse(trimmed.replace(' ', 'T'))
  if (Number.isNaN(ms)) return null
  return Math.floor(ms / 1000)
}

export function formatJsonText(raw: string, indent = 2): { ok: true; text: string } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw)
    return { ok: true, text: indent > 0 ? JSON.stringify(parsed, null, indent) : JSON.stringify(parsed) }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'JSON 解析失败' }
  }
}

export function encodeBase64Utf8(input: string): string {
  const bytes = new TextEncoder().encode(input)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!)
  }
  return btoa(binary)
}

export function decodeBase64Utf8(input: string): { ok: true; text: string } | { ok: false; error: string } {
  try {
    const binary = atob(input.trim())
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return { ok: true, text: new TextDecoder().decode(bytes) }
  } catch {
    return { ok: false, error: '无效的 Base64 字符串' }
  }
}

export function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}
