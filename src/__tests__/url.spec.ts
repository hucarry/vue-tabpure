import { describe, it, expect, vi, beforeEach } from 'vitest'
import { isSafeUrl, normalizeSafeUrl, safeOpenUrl } from '../utils/url'

describe('url utility', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('validates safe http and https urls', () => {
    expect(isSafeUrl('https://example.com')).toBe(true)
    expect(isSafeUrl('http://example.com/path?query=1')).toBe(true)
    expect(isSafeUrl('//example.com')).toBe(true)
    expect(isSafeUrl('github.com/repo')).toBe(true)
  })

  it('rejects dangerous protocols', () => {
    expect(isSafeUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
    expect(isSafeUrl('vbscript:msgbox(1)')).toBe(false)
    expect(isSafeUrl('file:///C:/passwords.txt')).toBe(false)
    expect(isSafeUrl('about:blank')).toBe(false)
    expect(isSafeUrl('')).toBe(false)
    expect(isSafeUrl(null)).toBe(false)
    expect(isSafeUrl(undefined)).toBe(false)
  })

  it('opens safe url with window.open and noopener,noreferrer', () => {
    const openSpy = vi.spyOn(window, 'open').mockReturnValue({} as Window)
    safeOpenUrl('https://example.com', '_blank')
    expect(openSpy).toHaveBeenCalledWith('https://example.com/', '_blank', 'noopener,noreferrer')
  })

  it('opens protocol-relative URLs with a normalized https URL', () => {
    expect(normalizeSafeUrl('//example.com/path')).toBe('https://example.com/path')
    const openSpy = vi.spyOn(window, 'open').mockReturnValue({} as Window)
    safeOpenUrl('//example.com/path')
    expect(openSpy).toHaveBeenCalledWith('https://example.com/path', '_blank', 'noopener,noreferrer')
  })

  it('blocks opening dangerous url and does not call window.open', () => {
    const openSpy = vi.spyOn(window, 'open').mockReturnValue({} as Window)
    const result = safeOpenUrl('javascript:alert(document.cookie)')
    expect(result).toBeNull()
    expect(openSpy).not.toHaveBeenCalled()
  })
})
