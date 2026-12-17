import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  computeLatencyClass,
  getBrowserAndOsInfo,
  isValidIpAddress,
  useIpEngine,
} from '../widgets/ip/composables/useIpEngine'

describe('ipEngine', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('computes latency classes correctly', () => {
    expect(computeLatencyClass(null)).toBe('unknown')
    expect(computeLatencyClass(25)).toBe('good')
    expect(computeLatencyClass(85)).toBe('normal')
    expect(computeLatencyClass(200)).toBe('bad')
  })

  it('parses browser and OS info from user agent', () => {
    const chromeWindows =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36'
    expect(getBrowserAndOsInfo(chromeWindows)).toBe('Chrome on Windows')

    const firefoxMac =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:109.0) Gecko/20100101 Firefox/115.0'
    expect(getBrowserAndOsInfo(firefoxMac)).toBe('Firefox on macOS')
  })

  it('initializes engine state and formats locationText', () => {
    const engine = useIpEngine()
    expect(engine.details.value.status).toBe('loading')
    expect(engine.locationText.value).toBe('探测中...')

    engine.details.value.status = 'success'
    engine.details.value.country = '中国'
    engine.details.value.city = '上海'
    expect(engine.locationText.value).toBe('中国 • 上海')
  })

  it('validates IPv4 and IPv6 addresses', () => {
    expect(isValidIpAddress('8.8.8.8')).toBe(true)
    expect(isValidIpAddress('2001:4860:4860::8888')).toBe(true)
    expect(isValidIpAddress('999.999.1.1')).toBe(false)
    expect(isValidIpAddress('not-an-ip')).toBe(false)
  })

  it('rejects invalid IP lookup and resolves valid lookup response', async () => {
    const engine = useIpEngine()
    await engine.lookupIp('invalid-ip')
    expect(engine.lookupError.value).toBe('请输入有效的 IPv4 或 IPv6 地址')
    expect(engine.lookupResult.value).toBeNull()

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          ip: '8.8.8.8',
          country: 'United States',
          region: 'California',
          city: 'Mountain View',
          isp: 'Google LLC',
          asn: 15169,
        }),
      }),
    )

    await engine.lookupIp('8.8.8.8')
    expect(engine.lookupError.value).toBe('')
    expect(engine.lookupResult.value).toEqual({
      ip: '8.8.8.8',
      location: 'United States • California • Mountain View',
      isp: 'Google LLC',
      asn: 'AS15169',
    })
  })
})
