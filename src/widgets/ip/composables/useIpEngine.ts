import { ref, computed, onMounted, onUnmounted, getCurrentInstance } from 'vue'
import type { IpDetails, LatencyLevel } from '../types'
import { fetchWithRetry } from '../../../utils/fetchWithRetry'
import { useWidgetContext } from '../../../composables/useWidgetRuntime'

export function getBrowserAndOsInfo(userAgent = navigator.userAgent): string {
  let browser = '未知浏览器'
  let os = '未知系统'

  if (userAgent.includes('Firefox')) browser = 'Firefox'
  else if (userAgent.includes('Edg')) browser = 'Edge'
  else if (userAgent.includes('Chrome')) browser = 'Chrome'
  else if (userAgent.includes('Safari')) browser = 'Safari'

  if (userAgent.includes('Windows')) os = 'Windows'
  else if (userAgent.includes('Macintosh')) os = 'macOS'
  else if (userAgent.includes('Linux')) os = 'Linux'
  else if (userAgent.includes('Android')) os = 'Android'
  else if (userAgent.includes('iPhone')) os = 'iOS'

  return `${browser} on ${os}`
}

export function isValidIpAddress(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return false
  const ipv4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/
  if (ipv4.test(trimmed)) return true
  const ipv6 = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/
  return trimmed.includes(':') && ipv6.test(trimmed)
}

export function computeLatencyClass(latency: number | null): LatencyLevel {
  if (latency === null) return 'unknown'
  if (latency < 50) return 'good'
  if (latency < 150) return 'normal'
  return 'bad'
}

export function useIpEngine() {
  const isPreview = useWidgetContext()?.preview ?? false
  const lifecycleController = new AbortController()
  let localIpFallbackTimer: ReturnType<typeof setTimeout> | undefined
  let peerConnection: RTCPeerConnection | undefined
  const isRefreshing = ref(false)
  const localIp = ref('获取中...')

  const details = ref<IpDetails>({
    ip: '加载中...',
    country: '',
    countryCode: '',
    region: '',
    city: '',
    isp: '',
    asn: '',
    status: 'loading',
    baiduLatency: null,
    cfLatency: null,
    githubLatency: null,
  })

  async function detectLocalIp() {
    try {
      if (typeof RTCPeerConnection === 'undefined') {
        localIp.value = '192.168.1.100 (模拟)'
        return
      }
      const pc = new RTCPeerConnection({ iceServers: [] })
      peerConnection = pc
      pc.createDataChannel('')
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)

      pc.onicecandidate = (ice) => {
        if (!ice || !ice.candidate || !ice.candidate.candidate) {
          if (localIp.value === '获取中...') localIp.value = '192.168.1.100 (模拟)'
          return
        }
        const ipMatch = /([0-9]{1,3}(\.[0-9]{1,3}){3}|[a-f0-9]{1,4}(:[a-f0-9]{1,4}){7})/.exec(
          ice.candidate.candidate,
        )
        if (ipMatch && ipMatch[1]) {
          localIp.value = ipMatch[1]
        }
        pc.close()
      }

      localIpFallbackTimer = setTimeout(() => {
        localIpFallbackTimer = undefined
        if (localIp.value === '获取中...') {
          localIp.value = '192.168.1.100 (模拟)'
        }
      }, 1500)
    } catch {
      localIp.value = '192.168.1.100 (模拟)'
    }
  }

  async function testLatency(url: string): Promise<number | null> {
    const start = Date.now()
    const controller = new AbortController()
    const abortOnUnmount = () => controller.abort()
    lifecycleController.signal.addEventListener('abort', abortOnUnmount, { once: true })
    const timeoutId = setTimeout(() => controller.abort(), 4000)
    try {
      await fetch(url, {
        mode: 'no-cors',
        cache: 'no-store',
        credentials: 'omit',
        signal: controller.signal,
      })
      if (lifecycleController.signal.aborted) return null
      return Date.now() - start
    } catch {
      return null
    } finally {
      clearTimeout(timeoutId)
      lifecycleController.signal.removeEventListener('abort', abortOnUnmount)
    }
  }

  async function fetchIpInfo() {
    if (isPreview) return
    isRefreshing.value = true
    details.value.status = 'loading'

    try {
      const data = await fetchWithRetry<{
        ip?: string
        country?: string
        country_code?: string
        region?: string
        city?: string
        isp?: string
        asn?: string | number
      }>('https://api.ip.sb/geoip', { signal: lifecycleController.signal }, { timeout: 8000 })

      details.value.ip = data.ip || 'Unknown'
      details.value.country = data.country || ''
      details.value.countryCode = data.country_code || ''
      details.value.region = data.region || ''
      details.value.city = data.city || ''
      details.value.isp = data.isp || ''
      details.value.asn = data.asn ? `AS${data.asn}` : ''
      details.value.status = 'success'
    } catch {
      try {
        const data = await fetchWithRetry<{ ip?: string }>(
          'https://api.ipify.org?format=json',
          { signal: lifecycleController.signal },
          { timeout: 8000 },
        )
        details.value.ip = data.ip || 'Unknown'
        details.value.country = '局域网外'
        details.value.isp = '未知运营商'
        details.value.status = 'success'
      } catch {
        if (lifecycleController.signal.aborted) return
        details.value.ip = '连接失败'
        details.value.status = 'error'
      }
    }

    const [baidu, cf, github] = await Promise.all([
      testLatency('https://www.baidu.com/favicon.ico'),
      testLatency('https://1.1.1.1/cdn-cgi/trace'),
      testLatency('https://github.com/favicon.ico'),
    ])

    if (lifecycleController.signal.aborted) return
    details.value.baiduLatency = baidu
    details.value.cfLatency = cf
    details.value.githubLatency = github

    isRefreshing.value = false
  }

  if (getCurrentInstance()) {
    onMounted(() => {
      if (isPreview) return
      fetchIpInfo()
      detectLocalIp()
    })
    onUnmounted(() => {
      lifecycleController.abort()
      if (localIpFallbackTimer !== undefined) clearTimeout(localIpFallbackTimer)
      peerConnection?.close()
    })
  }

  const overallLatencyText = computed(() => {
    if (details.value.baiduLatency === null) return '--'
    return `${details.value.baiduLatency}ms`
  })

  const latencyClass = computed<LatencyLevel>(() => {
    return computeLatencyClass(details.value.baiduLatency)
  })

  const locationText = computed(() => {
    if (details.value.status === 'loading') return '探测中...'
    if (details.value.status === 'error') return '获取位置失败'
    const parts = [details.value.country, details.value.region, details.value.city].filter(Boolean)
    return parts.join(' • ') || '未知地理位置'
  })

  const browserInfo = computed(() => getBrowserAndOsInfo())

  const lookupResult = ref<{
    ip: string
    location: string
    isp: string
    asn: string
  } | null>(null)
  const lookupLoading = ref(false)
  const lookupError = ref('')

  async function lookupIp(rawIp: string) {
    if (isPreview) return
    const target = rawIp.trim()
    if (!isValidIpAddress(target)) {
      lookupError.value = '请输入有效的 IPv4 或 IPv6 地址'
      lookupResult.value = null
      return
    }
    lookupLoading.value = true
    lookupError.value = ''
    try {
      const data = await fetchWithRetry<{
        ip?: string
        country?: string
        region?: string
        city?: string
        isp?: string
        asn?: string | number
      }>(
        `https://api.ip.sb/geoip/${encodeURIComponent(target)}`,
        { signal: lifecycleController.signal },
        { timeout: 8000, retries: 1 },
      )
      if (lifecycleController.signal.aborted) return
      const parts = [data.country, data.region, data.city].filter(Boolean)
      lookupResult.value = {
        ip: data.ip || target,
        location: parts.join(' • ') || '未知地理位置',
        isp: data.isp || '未知运营商',
        asn: data.asn ? `AS${data.asn}` : '--',
      }
    } catch {
      if (lifecycleController.signal.aborted) return
      lookupError.value = '查询失败，请检查网络连接或稍后重试'
      lookupResult.value = null
    } finally {
      lookupLoading.value = false
    }
  }

  return {
    isRefreshing,
    localIp,
    details,
    overallLatencyText,
    latencyClass,
    locationText,
    browserInfo,
    lookupResult,
    lookupLoading,
    lookupError,
    lookupIp,
    fetchIpInfo,
    detectLocalIp,
  }
}
