/**
 * Utility for safe URL verification and navigation.
 * Prevents javascript:, data:, vbscript:, and other malicious schemes from executing.
 */

/** Normalize a user-entered URL to the exact URL that will be opened. */
export function normalizeSafeUrl(rawUrl: string | undefined | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  // Disallow javascript:, data:, vbscript:, file:, etc.
  if (/^(javascript|data|vbscript|file|about):/i.test(trimmed)) {
    return null
  }

  try {
    const candidate = trimmed.startsWith('//')
      ? `https:${trimmed}`
      : /^[a-z][a-z\d+.-]*:/i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`
    const parsed = new URL(candidate)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null
  } catch {
    return null
  }
}

export function isSafeUrl(rawUrl: string | undefined | null): boolean {
  return normalizeSafeUrl(rawUrl) !== null
}

export function safeOpenUrl(
  rawUrl: string | undefined | null,
  target: '_blank' | '_self' = '_blank',
): Window | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null
  const finalUrl = normalizeSafeUrl(rawUrl)
  if (!finalUrl) {
    console.warn('[safeOpenUrl] Blocked potentially unsafe navigation:', rawUrl)
    return null
  }

  return window.open(finalUrl, target, 'noopener,noreferrer')
}
