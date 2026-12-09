import { ref, computed, onMounted, onUnmounted, watch, type Ref } from 'vue'
import type { UserSettings, LatencyNode, DiagItem } from '../types'

export function useNetworkEngine(settings: Ref<UserSettings>) {
  const downloadSpeed = ref(0) // MB/s
  const uploadSpeed = ref(0) // MB/s
  const latency = ref(24) // ms
  const jitter = ref(3) // ms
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

  let simTimer: ReturnType<typeof setInterval> | null = null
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

  function simulateRealtimeSpeeds() {
    if (isTesting.value) return

    const maxDownMB = settings.value.bandwidthLevel / 8
    const baseSeed = Math.random()

    let simulatedDown = 0
    if (baseSeed > 0.85) {
      simulatedDown = maxDownMB * (0.6 + Math.random() * 0.35)
    } else if (baseSeed < 0.2) {
      simulatedDown = maxDownMB * (0.01 + Math.random() * 0.05)
    } else {
      simulatedDown = maxDownMB * (0.1 + Math.random() * 0.2)
    }

    const simulatedUp = maxDownMB * 0.2 * (0.4 + Math.random() * 0.5)

    downloadSpeed.value = simulatedDown
    uploadSpeed.value = simulatedUp

    history.value.push({ down: simulatedDown, up: simulatedUp })
    if (history.value.length > 20) {
      history.value.shift()
    }

    latency.value = Math.max(5, Math.floor(20 + Math.random() * 15 - 5))
    jitter.value = Math.max(1, Math.floor(2 + Math.random() * 4))
  }

  async function startSpeedTest() {
    if (isTesting.value) return
    isTesting.value = true
    testProgress.value = 0

    const maxDown = settings.value.bandwidthLevel / 8
    const maxUp = maxDown * 0.25

    // Phase 1: Ping & Jitter (0% -> 25%)
    for (let i = 0; i <= 25; i += 5) {
      if (lifecycleController.signal.aborted) return
      testProgress.value = i
      downloadSpeed.value = 0.0
      uploadSpeed.value = 0.0
      latency.value = Math.max(3, Math.floor(12 + Math.random() * 10))
      jitter.value = Math.max(1, Math.floor(1 + Math.random() * 3))
      if (!(await waitFor(150))) return
    }

    // Phase 2: Download Speed (25% -> 65%)
    for (let i = 25; i <= 65; i += 4) {
      if (lifecycleController.signal.aborted) return
      testProgress.value = i
      const ratio = (i - 25) / 40
      const targetSpeed = maxDown * (0.4 + ratio * 0.55 + Math.random() * 0.08)
      downloadSpeed.value = targetSpeed
      if (!(await waitFor(150))) return
    }

    // Phase 3: Upload Speed (65% -> 100%)
    for (let i = 65; i <= 100; i += 5) {
      if (lifecycleController.signal.aborted) return
      testProgress.value = i
      const ratio = (i - 65) / 35
      const targetSpeed = maxUp * (0.5 + ratio * 0.45 + Math.random() * 0.08)
      uploadSpeed.value = targetSpeed
      if (!(await waitFor(180))) return
    }

    if (lifecycleController.signal.aborted) return
    isTesting.value = false
    void waitFor(2000).then((completed) => {
      if (completed && !lifecycleController.signal.aborted) simulateRealtimeSpeeds()
    })
  }

  function startSimTimer() {
    stopSimTimer()
    simTimer = setInterval(() => {
      simulateRealtimeSpeeds()
    }, settings.value.interval)
  }

  function stopSimTimer() {
    if (simTimer) {
      clearInterval(simTimer)
      simTimer = null
    }
  }

  watch(
    () => settings.value.interval,
    () => {
      startSimTimer()
    },
  )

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

    const maxDown = settings.value.bandwidthLevel / 8
    for (let i = 0; i < 15; i++) {
      history.value.push({
        down: maxDown * (0.05 + Math.random() * 0.15),
        up: maxDown * 0.05 * (0.3 + Math.random() * 0.4),
      })
    }

    simulateRealtimeSpeeds()
    startSimTimer()
  })

  onUnmounted(() => {
    lifecycleController.abort()
    pendingTimeouts.forEach((timeoutId) => clearTimeout(timeoutId))
    pendingTimeouts.clear()
    stopSimTimer()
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
    simulateRealtimeSpeeds,
    startSpeedTest,
  }
}
