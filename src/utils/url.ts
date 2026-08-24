/**
 * Utility for safe URL verification and navigation.
 * Prevents javascript:, data:, vbscript:, and other malicious schemes from executing.
 */

export function isSafeUrl(rawUrl: string | undefined | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false
  const trimmed = rawUrl.trim()
  if (!trimmed) return false

  // Disallow javascript:, data:, vbscript:, file:, etc.
  if (/^(javascript|data|vbscript|file|about):/i.test(trimmed)) {
    return false
  }

  try {
    const candidate = trimmed.startsWith('//')
      ? `https:${trimmed}`
      : trimmed.includes('://')
        ? trimmed
        : `https://${trimmed}`
    const parsed = new URL(candidate)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function safeOpenUrl(
  rawUrl: string | undefined | null,
  target: '_blank' | '_self' = '_blank',
): Window | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!isSafeUrl(trimmed)) {
    console.warn('[safeOpenUrl] Blocked potentially unsafe navigation:', rawUrl)
    return null
  }

  const finalUrl = trimmed.includes('://') ? trimmed : `https://${trimmed}`
  return window.open(finalUrl, target, 'noopener,noreferrer')
}
