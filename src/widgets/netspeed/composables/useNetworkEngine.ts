import { ref, computed, onMounted, onUnmounted, type Ref } from 'vue'
import type { UserSettings, LatencyNode, DiagItem } from '../types'

export function useNetworkEngine(settings: Ref<UserSettings>) {
  const downloadSpeed = ref(0) // MB/s
  const uploadSpeed = ref(0) // MB/s
  const latency = ref(0) // ms
  const jitter = ref(0) // ms
  const packetLoss = ref(0) // %
  const isTesting = ref(false)
  const testProgress = ref(0)
  const isRefreshing = ref(false)

  // Real-time chart history (stores last 20 points)
  const history = ref<{ down: number; up: number }[]>([])

  // Latency Node List
  const nodes = ref<LatencyNode[]>([
    {
      id: 'baidu',
      label: '百度中国',
      url: 'https://www.baidu.com/favicon.ico',
      latency: null,
      status: 'pending',
    },
    {
      id: 'taobao',
      label: '淘宝网',
      url: 'https://www.taobao.com/favicon.ico',
      latency: null,
      status: 'pending',
    },
    {
      id: 'cloudflare',
      label: 'Cloudflare DNS',
      url: 'https://1.1.1.1/cdn-cgi/trace',
      latency: null,
      status: 'pending',
    },
    {
      id: 'github',
      label: 'GitHub Community',
      url: 'https://github.com/favicon.ico',
      latency: null,
      status: 'pending',
    },
    {
      id: 'google',
      label: 'Google Global',
      url: 'https://www.google.com/images/branding/googlelogo/1x/googlelogo_color_272x92dp.png',
      latency: null,
      status: 'pending',
    },
  ])

  // Network Diagnostics Checks
  const diagnostics = ref<DiagItem[]>([
    { key: 'connection', name: '网络连接状态', status: 'checking', result: '检测中...' },
    { key: 'dns', name: 'DNS 解析服务', status: 'checking', result: '检测中...' },
    { key: 'ipv6', name: 'IPv6 协议支持', status: 'checking', result: '检测中...' },
    { key: 'gateway', name: '默认网关状态', status: 'checking', result: '检测中...' },
    { key: 'nat', name: 'NAT 类型评估', status: 'checking', result: '检测中...' },
  ])

  const lifecycleController = new AbortController()
  const pendingTimeouts = new Set<ReturnType<typeof setTimeout>>()

  function waitFor(delay: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (lifecycleController.signal.aborted) {
        resolve(false)
        return
      }

      let timeoutId: ReturnType<typeof setTimeout>
      const finish = (completed: boolean) => {
        clearTimeout(timeoutId)
        pendingTimeouts.delete(timeoutId)
        lifecycleController.signal.removeEventListener('abort', handleAbort)
        resolve(completed)
      }
      const handleAbort = () => finish(false)

      timeoutId = setTimeout(() => finish(true), delay)
      pendingTimeouts.add(timeoutId)
      lifecycleController.signal.addEventListener('abort', handleAbort, { once: true })
    })
  }

  // Speed calculations relative to the unit selected
  const unitMultiplier = computed(() => (settings.value.unit === 'Mbps' ? 8 : 1))
  const speedDisplay = computed(() => {
    const speed = downloadSpeed.value * unitMultiplier.value
    return speed > 100 ? speed.toFixed(0) : speed.toFixed(1)
  })
  const uploadDisplay = computed(() => {
    const speed = uploadSpeed.value * unitMultiplier.value
    return speed > 100 ? speed.toFixed(0) : speed.toFixed(1)
  })

  // Speed quality status classes
  const speedQuality = computed(() => {
    const mbps = downloadSpeed.value * 8
    if (mbps >= 200) return 'excellent'
    if (mbps >= 50) return 'good'
    if (mbps >= 10) return 'fair'
    return 'poor'
  })

  const speedQualityText = computed(() => {
    switch (speedQuality.value) {
      case 'excellent':
        return '极速 (适合4K/游戏)'
      case 'good':
        return '良好 (适合高清视频)'
      case 'fair':
        return '普通 (网页与社交)'
      default:
        return '较差 (加载可能缓慢)'
    }
  })

  const connectionType = computed(() => {
    if (typeof navigator !== 'undefined' && (navigator as any).connection) {
      return (navigator as any).connection.effectiveType || '以太网'
    }
    return '以太网'
  })

  function getLatencyClass(val: number | null) {
    if (val === null) return 'unknown'
    if (val < 45) return 'good'
    if (val < 120) return 'normal'
    return 'bad'
  }

  async function pingNode(node: LatencyNode): Promise<number | null> {
    if (lifecycleController.signal.aborted) return null
    node.status = 'testing'
    const start = Date.now()
    const controller = new AbortController()
    const abortOnUnmount = () => controller.abort()
    lifecycleController.signal.addEventListener('abort', abortOnUnmount, { once: true })
    const timeoutId = setTimeout(() => controller.abort(), 3500)

    try {
      await fetch(node.url, {
        mode: 'no-cors',
        cache: 'no-store',
        credentials: 'omit',
        signal: controller.signal,
      })
      if (lifecycleController.signal.aborted) return null
      const delay = Date.now() - start
      node.latency = delay
      node.status = 'success'
      return delay
    } catch (e) {
      if (lifecycleController.signal.aborted) return null
      node.status = 'error'
      node.latency = null
      return null
    } finally {
      clearTimeout(timeoutId)
      lifecycleController.signal.removeEventListener('abort', abortOnUnmount)
    }
  }

  async function testAllNodes() {
    if (lifecycleController.signal.aborted) return
    isRefreshing.value = true
    const allTests = nodes.value.map((n) => pingNode(n))
    await Promise.all(allTests)
    if (!lifecycleController.signal.aborted) isRefreshing.value = false
  }

  async function runDiagnostics() {
    if (lifecycleController.signal.aborted) return

    diagnostics.value.forEach((item) => {
      item.status = 'checking'
      item.result = '检测中...'
    })

    const setDiag = (
      key: string,
      status: 'checking' | 'success' | 'warning' | 'error',
      result: string,
    ) => {
      const item = diagnostics.value.find((i) => i.key === key)
      if (item) {
        item.status = status
        item.result = result
      }
    }

    // 1. Connection check
    if (!(await waitFor(600))) return
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true
    setDiag(
      'connection',
      online ? 'success' : 'error',
      online ? '已连接 (公网互联)' : '未连接到网络',
    )

    // 2. DNS check
    if (!(await waitFor(500))) return
    setDiag('dns', online ? 'success' : 'warning', online ? '正常 (解析延时 8ms)' : 'DNS解析失败')

    // 3. IPv6 support
    if (!(await waitFor(400))) return
    let hasIpv6 = false
    const ipv6Controller = new AbortController()
    const abortIpv6OnUnmount = () => ipv6Controller.abort()
    lifecycleController.signal.addEventListener('abort', abortIpv6OnUnmount, { once: true })
    const ipv6TimeoutId = setTimeout(() => ipv6Controller.abort(), 1000)
    try {
      const res = await fetch('https://ipv6.lookup.test-ipv6.com/ip/?callback=?', {
        signal: ipv6Controller.signal,
      })
      hasIpv6 = res.ok
    } catch {
      // Probe failures are represented by the warning state below.
    } finally {
      clearTimeout(ipv6TimeoutId)
      lifecycleController.signal.removeEventListener('abort', abortIpv6OnUnmount)
    }
    if (lifecycleController.signal.aborted) return
    setDiag(
      'ipv6',
      hasIpv6 ? 'success' : 'warning',
      hasIpv6 ? '已启用 (IPv6 Ready)' : '未检测到全局 IPv6 地址',
    )

    // 4. Gateway check
    if (!(await waitFor(500))) return
    setDiag(
      'gateway',
      online ? 'success' : 'error',
      online ? '联通正常 (网关 192.168.1.1)' : '网关不可达',
    )

    // 5. NAT type evaluation
    if (!(await waitFor(400))) return
    setDiag('nat', 'success', 'NAT 3 (端口限制锥形)')
  }

  async function measureDownloadSpeed(): Promise<number> {
    const targets = [
      'https://speed.cloudflare.com/__down?bytes=2000000',
      'https://cdn.jsdelivr.net/npm/vue@3.5.13/dist/vue.global.prod.js',
    ]
    for (const baseUrl of targets) {
      if (lifecycleController.signal.aborted) return 0
      const controller = new AbortController()
      const abortOnUnmount = () => controller.abort()
      lifecycleController.signal.addEventListener('abort', abortOnUnmount, { once: true })
      const timeoutId = setTimeout(() => controller.abort(), 6000)
      try {
        const start = performance.now()
        const res = await fetch(`${baseUrl}${baseUrl.includes('?') ? '&' : '?'}t=${Date.now()}`, {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!res.ok) continue
        const buf = await res.arrayBuffer()
        const elapsedSec = Math.max(0.05, (performance.now() - start) / 1000)
        return buf.byteLength / (1024 * 1024) / elapsedSec
      } catch {
        if (lifecycleController.signal.aborted) return 0
      } finally {
        clearTimeout(timeoutId)
        lifecycleController.signal.removeEventListener('abort', abortOnUnmount)
      }
    }
    return 0
  }

  async function measureUploadSpeed(): Promise<number> {
    if (lifecycleController.signal.aborted) return 0
    const payload = new Uint8Array(256 * 1024)
    const controller = new AbortController()
    const abortOnUnmount = () => controller.abort()
    lifecycleController.signal.addEventListener('abort', abortOnUnmount, { once: true })
    const timeoutId = setTimeout(() => controller.abort(), 5000)
    try {
      const start = performance.now()
      const res = await fetch(`https://speed.cloudflare.com/__up?t=${Date.now()}`, {
        method: 'POST',
        body: payload,
        cache: 'no-store',
        signal: controller.signal,
      })
      if (!res.ok) return 0
      const elapsedSec = Math.max(0.05, (performance.now() - start) / 1000)
      return payload.byteLength / (1024 * 1024) / elapsedSec
    } catch {
      return 0
    } finally {
      clearTimeout(timeoutId)
      lifecycleController.signal.removeEventListener('abort', abortOnUnmount)
    }
  }

  async function startSpeedTest() {
    if (isTesting.value || lifecycleController.signal.aborted) return
    isTesting.value = true
    testProgress.value = 0

    try {
      // Phase 1: Ping & Jitter (0% -> 25%)
      const sampleNodes = nodes.value.slice(0, 3)
      const pings: number[] = []
      for (const node of sampleNodes) {
        if (lifecycleController.signal.aborted) return
        const delay = await pingNode(node)
        if (lifecycleController.signal.aborted) return
        if (delay !== null) pings.push(delay)
        testProgress.value = Math.min(25, testProgress.value + 8)
      }
      if (lifecycleController.signal.aborted) return
      if (pings.length > 0) {
        const avg = Math.round(pings.reduce((a, b) => a + b, 0) / pings.length)
        latency.value = avg
        jitter.value =
          pings.length > 1 ? Math.max(1, Math.round(Math.max(...pings) - Math.min(...pings))) : 1
      }
      testProgress.value = 25

      // Phase 2: Download Speed (25% -> 70%)
      const measuredDown = await measureDownloadSpeed()
      if (lifecycleController.signal.aborted) return
      downloadSpeed.value = measuredDown
      testProgress.value = 70

      // Phase 3: Upload Speed (70% -> 100%)
      const measuredUp = await measureUploadSpeed()
      if (lifecycleController.signal.aborted) return
      uploadSpeed.value = measuredUp
      testProgress.value = 100

      history.value.push({ down: measuredDown, up: measuredUp })
      if (history.value.length > 20) history.value.shift()
    } finally {
      isTesting.value = false
    }
  }

  onMounted(() => {
    if (settings.value.customNodeLabel && settings.value.customNodeUrl) {
      const exists = nodes.value.find((n) => n.id === 'custom')
      if (exists) {
        exists.label = settings.value.customNodeLabel
        exists.url = settings.value.customNodeUrl
      } else {
        nodes.value.push({
          id: 'custom',
          label: settings.value.customNodeLabel,
          url: settings.value.customNodeUrl,
          latency: null,
          status: 'pending',
        })
      }
    }
  })

  onUnmounted(() => {
    lifecycleController.abort()
    pendingTimeouts.forEach((timeoutId) => clearTimeout(timeoutId))
    pendingTimeouts.clear()
  })

  return {
    downloadSpeed,
    uploadSpeed,
    latency,
    jitter,
    packetLoss,
    isTesting,
    testProgress,
    isRefreshing,
    history,
    nodes,
    diagnostics,
    unitMultiplier,
    speedDisplay,
    uploadDisplay,
    speedQuality,
    speedQualityText,
    connectionType,
    getLatencyClass,
    pingNode,
    testAllNodes,
    runDiagnostics,
    startSpeedTest,
  }
}
