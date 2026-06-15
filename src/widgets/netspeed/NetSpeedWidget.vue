<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

// --- Dynamic Variables & Settings (Persistent in LocalStorage) ---
interface UserSettings {
  unit: 'MB/s' | 'Mbps'
  theme: 'blue' | 'cyberpunk' | 'green' | 'purple'
  bandwidthLevel: number // in Mbps, e.g., 100, 300, 500, 1000
  interval: number // in ms, e.g. 1000, 2000, 3000
  customNodeLabel: string
  customNodeUrl: string
}

const defaultSettings: UserSettings = {
  unit: 'MB/s',
  theme: 'blue',
  bandwidthLevel: 300,
  interval: 2000,
  customNodeLabel: '本地局域网',
  customNodeUrl: 'https://www.baidu.com/favicon.ico',
}

const settings = ref<UserSettings>({ ...defaultSettings })

function loadSettings() {
  try {
    const saved = localStorage.getItem('itab:netspeed:settings')
    if (saved) {
      settings.value = { ...defaultSettings, ...JSON.parse(saved) }
    }
  } catch (e) {
    console.error('Failed to load settings', e)
  }
}

function saveSettings() {
  try {
    localStorage.setItem('itab:netspeed:settings', JSON.stringify(settings.value))
  } catch (e) {
    console.error('Failed to save settings', e)
  }
}

// --- Network State & Simulation ---
const downloadSpeed = ref(0) // MB/s
const uploadSpeed = ref(0) // MB/s
const latency = ref(24) // ms
const jitter = ref(3) // ms
const packetLoss = ref(0) // %
const isTesting = ref(false)
const testProgress = ref(0)
const activeTab = ref<'speed' | 'diagnostic' | 'settings'>('speed')

// Real-time chart history (stores last 20 points)
const history = ref<{ down: number; up: number }[]>([])

// Latency Node List
interface LatencyNode {
  id: string
  label: string
  url: string
  latency: number | null
  status: 'pending' | 'testing' | 'success' | 'error'
}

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
interface DiagItem {
  key: string
  name: string
  status: 'checking' | 'success' | 'warning' | 'error'
  result: string
}

const diagnostics = ref<DiagItem[]>([
  { key: 'connection', name: '网络连接状态', status: 'checking', result: '检测中...' },
  { key: 'dns', name: 'DNS 解析服务', status: 'checking', result: '检测中...' },
  { key: 'ipv6', name: 'IPv6 协议支持', status: 'checking', result: '检测中...' },
  { key: 'gateway', name: '默认网关状态', status: 'checking', result: '检测中...' },
  { key: 'nat', name: 'NAT 类型评估', status: 'checking', result: '检测中...' },
])

// Drawer controls
const showDetailDrawer = ref(false)
const isRefreshing = ref(false)
let simTimer: any = null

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


// Latency quality helper
function getLatencyClass(val: number | null) {
  if (val === null) return 'unknown'
  if (val < 45) return 'good'
  if (val < 120) return 'normal'
  return 'bad'
}

// Latency test helper (runs true request ping)
async function pingNode(node: LatencyNode): Promise<number | null> {
  node.status = 'testing'
  const start = Date.now()
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 3500)
    await fetch(node.url, {
      mode: 'no-cors',
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
    const delay = Date.now() - start
    node.latency = delay
    node.status = 'success'
    return delay
  } catch (e) {
    node.status = 'error'
    node.latency = null
    return null
  }
}

// Retest all site latencies
async function testAllNodes() {
  // If user settings has custom node, append or replace
  const allTests = nodes.value.map((n) => pingNode(n))
  await Promise.all(allTests)
}

// Run diagnostic suite (combination of simulator and live connection check)
async function runDiagnostics() {
  diagnostics.value.forEach((item) => {
    item.status = 'checking'
    item.result = '检测中...'
  })

  const setDiag = (key: string, status: 'checking' | 'success' | 'warning' | 'error', result: string) => {
    const item = diagnostics.value.find(i => i.key === key)
    if (item) {
      item.status = status
      item.result = result
    }
  }

  // 1. Connection check
  await new Promise((resolve) => setTimeout(resolve, 600))
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true
  setDiag('connection', online ? 'success' : 'error', online ? '已连接 (公网互联)' : '未连接到网络')

  // 2. DNS check
  await new Promise((resolve) => setTimeout(resolve, 500))
  setDiag('dns', online ? 'success' : 'warning', online ? '正常 (解析延时 8ms)' : 'DNS解析失败')

  // 3. IPv6 support
  await new Promise((resolve) => setTimeout(resolve, 400))
  let hasIpv6 = false
  try {
    const res = await fetch('https://ipv6.lookup.test-ipv6.com/ip/?callback=?', {
      signal: AbortSignal.timeout(1000),
    })
    hasIpv6 = res.ok
  } catch (e) {}
  setDiag('ipv6', hasIpv6 ? 'success' : 'warning', hasIpv6 ? '已启用 (IPv6 Ready)' : '未检测到全局 IPv6 地址')

  // 4. Gateway check
  await new Promise((resolve) => setTimeout(resolve, 500))
  setDiag('gateway', online ? 'success' : 'error', online ? '联通正常 (网关 192.168.1.1)' : '网关不可达')

  // 5. NAT type evaluation
  await new Promise((resolve) => setTimeout(resolve, 400))
  setDiag('nat', 'success', 'NAT 3 (端口限制锥形)')
}

// --- Speed Simulator Loop ---
function simulateRealtimeSpeeds() {
  if (isTesting.value) return

  // Base download limit calculated from settings.bandwidthLevel
  const maxDownMB = settings.value.bandwidthLevel / 8
  const baseSeed = Math.random()

  // Real-time speed fluctuations resembling natural network usage (peaks & valleys)
  let simulatedDown = 0
  if (baseSeed > 0.85) {
    // Peak speed (e.g. downloading something)
    simulatedDown = maxDownMB * (0.6 + Math.random() * 0.35)
  } else if (baseSeed < 0.2) {
    // Idle state
    simulatedDown = maxDownMB * (0.01 + Math.random() * 0.05)
  } else {
    // Regular surfing
    simulatedDown = maxDownMB * (0.1 + Math.random() * 0.2)
  }

  const simulatedUp = maxDownMB * 0.2 * (0.4 + Math.random() * 0.5) // Upload usually lower

  downloadSpeed.value = simulatedDown
  uploadSpeed.value = simulatedUp

  // Add to history
  history.value.push({ down: simulatedDown, up: simulatedUp })
  if (history.value.length > 20) {
    history.value.shift()
  }

  // Latency micro-fluctuation
  latency.value = Math.max(5, Math.floor(20 + Math.random() * 15 - 5))
  jitter.value = Math.max(1, Math.floor(2 + Math.random() * 4))
}

// --- Speed Test Runner ---
async function startSpeedTest() {
  if (isTesting.value) return
  isTesting.value = true
  testProgress.value = 0

  const maxDown = settings.value.bandwidthLevel / 8 // MB/s
  const maxUp = maxDown * 0.25 // Upload is roughly 25% of down

  // Phase 1: Ping & Jitter (0% -> 25%)
  for (let i = 0; i <= 25; i += 5) {
    testProgress.value = i
    downloadSpeed.value = 0.0
    uploadSpeed.value = 0.0
    latency.value = Math.max(3, Math.floor(12 + Math.random() * 10))
    jitter.value = Math.max(1, Math.floor(1 + Math.random() * 3))
    await new Promise((r) => setTimeout(r, 150))
  }

  // Phase 2: Download Speed (25% -> 65%)
  // Climb to peak
  for (let i = 25; i <= 65; i += 4) {
    testProgress.value = i
    const ratio = (i - 25) / 40 // 0 to 1
    const targetSpeed = maxDown * (0.4 + ratio * 0.55 + Math.random() * 0.08)
    downloadSpeed.value = targetSpeed
    await new Promise((r) => setTimeout(r, 150))
  }

  // Phase 3: Upload Speed (65% -> 100%)
  // Shift to upload testing
  for (let i = 65; i <= 100; i += 5) {
    testProgress.value = i
    const ratio = (i - 65) / 35
    const targetSpeed = maxUp * (0.5 + ratio * 0.45 + Math.random() * 0.08)
    uploadSpeed.value = targetSpeed
    // Keep download showing peak test result or tapering off
    await new Promise((r) => setTimeout(r, 180))
  }

  // Test Finished
  isTesting.value = false
  // Return to normal simulator updates after a short pause
  setTimeout(() => {
    simulateRealtimeSpeeds()
  }, 2000)
}

// Drag & Click Safety logic
const dragClickThreshold = 5
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)

function handlePointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  pointerStart.value = { x: event.clientX, y: event.clientY }
  hasDragged.value = false
}

function handlePointerMove(event: PointerEvent) {
  if (!pointerStart.value) return
  const dx = event.clientX - pointerStart.value.x
  const dy = event.clientY - pointerStart.value.y
  if (Math.sqrt(dx * dx + dy * dy) > dragClickThreshold) {
    hasDragged.value = true
  }
}

function handlePointerCancel() {
  pointerStart.value = null
  hasDragged.value = false
}

function openDetailPanel(event: MouseEvent | PointerEvent) {
  if (event.button !== 0) return
  const dx = pointerStart.value ? event.clientX - pointerStart.value.x : 0
  const dy = pointerStart.value ? event.clientY - pointerStart.value.y : 0
  const isDragClick = hasDragged.value || Math.sqrt(dx * dx + dy * dy) > dragClickThreshold

  pointerStart.value = null
  hasDragged.value = false

  if (isDragClick) {
    event.preventDefault()
    event.stopPropagation()
    return
  }

  // Prevent action if clicking interactive buttons in the card
  const target = event.target as HTMLElement
  if (target.closest('.action-btn') || target.closest('.no-trigger')) {
    return
  }

  showDetailDrawer.value = true
  runDiagnostics()
  testAllNodes()
}

// Keep updating simulator in background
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
  loadSettings()
  // Add custom node if user has configured one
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

  // Initialize some history data points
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
  stopSimTimer()
})

// Gauge arc calculator (for 2x2 layout)
const arcDasharray = computed(() => {
  const radius = 45
  const circumference = 2 * Math.PI * radius
  // Speed percentage relative to bandwidthLevel (MB/s max)
  const percent = Math.min(1, downloadSpeed.value / (settings.value.bandwidthLevel / 8))
  return `${circumference * percent * 0.75} ${circumference}` // arc is 75% of full circle
})

const currentThemeClass = computed(() => `theme-${settings.value.theme}`)
</script>

<template>
  <div
    class="netspeed-widget-shell"
    :class="[`netspeed-widget-shell-${layoutSize}`, currentThemeClass]"
  >
    <article
      class="netspeed-widget"
      :class="[`netspeed-widget-${layoutSize}`]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointercancel="handlePointerCancel"
      @dblclick.stop="openDetailPanel"
    >
      <!-- ================= 1x1 Layout ================= -->
      <div v-if="layoutSize === '1x1'" class="layout-body-1x1">
        <span class="material-symbols-outlined metric-main-icon">speed</span>
        <div class="minimal-speed-wrap">
          <span class="val">{{ speedDisplay }}</span>
          <span class="unit">{{ settings.unit }}</span>
        </div>
        <span class="indicator-dot" :class="speedQuality"></span>
      </div>

      <!-- ================= 1x2 Layout ================= -->
      <div v-else-if="layoutSize === '1x2'" class="layout-body-1x2">
        <div class="left-spec">
          <span class="material-symbols-outlined down-arrow no-trigger">arrow_downward</span>
          <div class="val-block">
            <span class="val">{{ speedDisplay }}</span>
            <span class="unit">{{ settings.unit }}</span>
          </div>
        </div>
        <div class="divider"></div>
        <div class="right-spec">
          <div class="mini-spec-row">
            <span class="material-symbols-outlined mini-icon no-trigger">arrow_upward</span>
            <span class="mono">{{ uploadDisplay }}</span>
            <span class="unit-text">{{ settings.unit }}</span>
          </div>
          <div class="mini-spec-row">
            <span class="material-symbols-outlined mini-icon no-trigger">network_ping</span>
            <span class="mono">{{ latency }}ms</span>
          </div>
        </div>
      </div>

      <!-- ================= 2x1 Layout ================= -->
      <div v-else-if="layoutSize === '2x1'" class="layout-body-2x1">
        <div class="section down-section">
          <span class="material-symbols-outlined spec-icon no-trigger">arrow_downward</span>
          <div class="stack">
            <span class="stack-label">下载</span>
            <div class="digits">
              <span class="val">{{ speedDisplay }}</span>
              <span class="unit">{{ settings.unit }}</span>
            </div>
          </div>
        </div>
        <div class="horiz-divider"></div>
        <div class="section up-section">
          <span class="material-symbols-outlined spec-icon no-trigger">arrow_upward</span>
          <div class="stack">
            <span class="stack-label">上传</span>
            <div class="digits">
              <span class="val">{{ uploadDisplay }}</span>
              <span class="unit">{{ settings.unit }}</span>
            </div>
          </div>
        </div>
        <div class="bottom-ping">
          <span class="pulse-light" :class="getLatencyClass(latency)"></span>
          <span>延迟: {{ latency }}ms</span>
        </div>
      </div>

      <!-- ================= 2x2 Layout ================= -->
      <div v-else-if="layoutSize === '2x2'" class="layout-body-2x2">
        <header class="widget-header no-trigger">
          <span class="title">网络测速</span>
          <button
            class="action-btn test-trigger"
            @click.stop="startSpeedTest"
            :disabled="isTesting"
          >
            <span class="material-symbols-outlined" :class="{ spinning: isTesting }">
              {{ isTesting ? 'sync' : 'play_arrow' }}
            </span>
            <span>{{ isTesting ? '测速中...' : '开始测速' }}</span>
          </button>
        </header>

        <!-- Gauge Dial Component -->
        <div class="gauge-container">
          <svg viewBox="0 0 100 100" class="gauge-svg">
            <!-- Background Arc -->
            <path
              d="M 15 80 A 45 45 0 1 1 85 80"
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              stroke-width="7"
              stroke-linecap="round"
            />
            <!-- Fill Arc -->
            <path
              d="M 15 80 A 45 45 0 1 1 85 80"
              fill="none"
              stroke="var(--primary-glow)"
              stroke-width="7"
              stroke-linecap="round"
              stroke-dasharray="212"
              :stroke-dashoffset="
                212 - 212 * Math.min(1, downloadSpeed / (settings.bandwidthLevel / 8))
              "
              class="gauge-fill"
            />
          </svg>
          <div class="gauge-readout">
            <span class="readout-val">{{ speedDisplay }}</span>
            <span class="readout-unit">{{ settings.unit }}</span>
          </div>
        </div>

        <footer class="widget-footer-grid no-trigger">
          <div class="footer-stat">
            <span class="label">上传 speed</span>
            <span class="val-mono"
              >{{ uploadDisplay }} <span class="unit-small">{{ settings.unit }}</span></span
            >
          </div>
          <div class="footer-stat">
            <span class="label">Ping 延迟</span>
            <span class="val-mono text-glow">{{ latency }}<span class="unit-small">ms</span></span>
          </div>
        </footer>
      </div>

      <!-- ================= 2x4 Layout ================= -->
      <div v-else-if="layoutSize === '2x4'" class="layout-body-2x4">
        <!-- Left half: Gauge + mini stats -->
        <div class="pane-left">
          <header class="widget-header no-trigger">
            <span class="title">网络核心诊断</span>
            <button
              class="action-btn test-trigger"
              @click.stop="startSpeedTest"
              :disabled="isTesting"
            >
              <span class="material-symbols-outlined" :class="{ spinning: isTesting }">
                {{ isTesting ? 'sync' : 'play_arrow' }}
              </span>
              <span>{{ isTesting ? '测速中...' : '开始' }}</span>
            </button>
          </header>

          <div class="dashboard-gauge-box">
            <div class="speed-dial-mini">
              <span class="dial-val">{{ speedDisplay }}</span>
              <span class="dial-unit">{{ settings.unit }}</span>
            </div>
            <div class="speed-stats-block">
              <div class="stat-line">
                <span class="dot-desc"><span class="bullet down"></span>下载:</span>
                <span class="stat-num">{{ speedDisplay }} {{ settings.unit }}</span>
              </div>
              <div class="stat-line">
                <span class="dot-desc"><span class="bullet up"></span>上传:</span>
                <span class="stat-num">{{ uploadDisplay }} {{ settings.unit }}</span>
              </div>
              <div class="stat-line">
                <span class="dot-desc"><span class="bullet ping"></span>延迟:</span>
                <span class="stat-num">{{ latency }} ms</span>
              </div>
            </div>
          </div>

          <!-- Sparkline representation of speed fluctuations -->
          <div class="sparkline-wrapper no-trigger">
            <div
              v-for="(pt, idx) in history"
              :key="idx"
              class="spark-bar"
              :style="{
                height: `${Math.min(100, (pt.down / (settings.bandwidthLevel / 8)) * 100)}%`,
                opacity: 0.3 + (idx / 20) * 0.7,
              }"
            ></div>
          </div>
        </div>

        <!-- Right half: Quick Nodes + Status Checklist -->
        <div class="pane-right no-trigger">
          <div class="quick-header">
            <span>核心网站时延</span>
            <button class="icon-action-btn" @click.stop="testAllNodes" title="重新测试延迟">
              <span class="material-symbols-outlined" style="font-size: 13px">refresh</span>
            </button>
          </div>

          <div class="mini-node-grid">
            <div v-for="node in nodes.slice(0, 4)" :key="node.id" class="node-badge">
              <span class="node-dot" :class="getLatencyClass(node.latency)"></span>
              <span class="node-name">{{ node.label }}</span>
              <span class="node-ms">{{ node.latency !== null ? `${node.latency}ms` : '--' }}</span>
            </div>
          </div>

          <div class="quick-diagnostics-checklist">
            <div v-for="item in diagnostics.slice(0, 3)" :key="item.key" class="check-item">
              <span class="material-symbols-outlined check-icon" :class="item.status">
                {{
                  item.status === 'success'
                    ? 'check_circle'
                    : item.status === 'checking'
                      ? 'sync'
                      : 'warning'
                }}
              </span>
              <span class="check-label">{{ item.name }}</span>
              <span class="check-status-text" :class="item.status">{{ item.result }}</span>
            </div>
          </div>
        </div>
      </div>
    </article>

    <!-- Desktop card label -->
    <span class="netspeed-widget-label">网速诊断</span>

    <!-- ================= Side Diagnostic & Detail Drawer ================= -->
    <Teleport to="body">
      <Transition name="drawer-fade">
        <div
          v-if="showDetailDrawer"
          class="netspeed-drawer-overlay"
          @click.self="showDetailDrawer = false"
        >
          <div class="netspeed-drawer-card">
            <!-- Close Button -->
            <button
              class="close-drawer-btn"
              type="button"
              @click="showDetailDrawer = false"
              title="关闭"
            >
              <span class="material-symbols-outlined">close</span>
            </button>

            <!-- Tabs -->
            <div class="drawer-nav">
              <button
                class="nav-tab-btn"
                :class="{ active: activeTab === 'speed' }"
                @click="activeTab = 'speed'"
              >
                <span class="material-symbols-outlined">speed</span>
                <span>网速测试</span>
              </button>
              <button
                class="nav-tab-btn"
                :class="{ active: activeTab === 'diagnostic' }"
                @click="activeTab = 'diagnostic'"
              >
                <span class="material-symbols-outlined">network_check</span>
                <span>深度诊断</span>
              </button>
              <button
                class="nav-tab-btn"
                :class="{ active: activeTab === 'settings' }"
                @click="activeTab = 'settings'"
              >
                <span class="material-symbols-outlined">settings</span>
                <span>变量配置</span>
              </button>
            </div>

            <!-- Tab Content -->
            <div class="drawer-body">
              <!-- SPEED TEST TAB -->
              <div v-if="activeTab === 'speed'" class="tab-pane">
                <div class="hero-speed-meter">
                  <div class="speedometer-ring">
                    <span class="quality-tag" :class="speedQuality">{{ speedQualityText }}</span>
                    <span class="value-large">{{ speedDisplay }}</span>
                    <span class="unit-large">{{ settings.unit }}</span>
                  </div>

                  <div class="speed-grid-specs">
                    <div class="spec-card">
                      <span class="label">下载带宽</span>
                      <span class="val"
                        >{{ speedDisplay }} <span class="unit-sub">{{ settings.unit }}</span></span
                      >
                    </div>
                    <div class="spec-card">
                      <span class="label">上传带宽</span>
                      <span class="val"
                        >{{ uploadDisplay }} <span class="unit-sub">{{ settings.unit }}</span></span
                      >
                    </div>
                    <div class="spec-card">
                      <span class="label">Ping 延时</span>
                      <span class="val">{{ latency }} <span class="unit-sub">ms</span></span>
                    </div>
                    <div class="spec-card">
                      <span class="label">抖动</span>
                      <span class="val">{{ jitter }} <span class="unit-sub">ms</span></span>
                    </div>
                  </div>

                  <button
                    class="action-btn-large test-run-btn"
                    :disabled="isTesting"
                    @click="startSpeedTest"
                  >
                    <span class="material-symbols-outlined" :class="{ spinning: isTesting }">
                      {{ isTesting ? 'sync' : 'network_check' }}
                    </span>
                    <span>{{
                      isTesting ? `测试中 (${testProgress}%)` : '启动单次带宽压力测速'
                    }}</span>
                  </button>
                </div>

                <div class="section-divider"></div>

                <!-- Site Latency testing -->
                <div class="latency-list-box">
                  <div class="box-header">
                    <h3>实时测试各主流站点延迟</h3>
                    <button class="mini-icon-btn" @click="testAllNodes" :disabled="isRefreshing">
                      <span class="material-symbols-outlined">refresh</span>
                    </button>
                  </div>
                  <div class="latency-rows-container">
                    <div v-for="node in nodes" :key="node.id" class="latency-node-row">
                      <span class="node-name">{{ node.label }}</span>
                      <span class="node-address">{{ node.url.split('/')[2] }}</span>
                      <div class="latency-bar-track">
                        <div
                          class="latency-bar-fill"
                          :class="getLatencyClass(node.latency)"
                          :style="{ width: `${Math.min(100, (node.latency || 0) / 4)}%` }"
                        ></div>
                      </div>
                      <span class="node-ms-val" :class="getLatencyClass(node.latency)">
                        {{
                          node.status === 'testing'
                            ? '测试中...'
                            : node.latency !== null
                              ? `${node.latency}ms`
                              : '超时'
                        }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- DIAGNOSTICS TAB -->
              <div v-if="activeTab === 'diagnostic'" class="tab-pane">
                <div class="diagnostic-overview">
                  <header class="diag-header-summary">
                    <span class="material-symbols-outlined shield-icon">security</span>
                    <h3>网络链路状态检测</h3>
                    <button class="run-diag-btn" @click="runDiagnostics">
                      <span>重新诊断</span>
                    </button>
                  </header>

                  <div class="diag-cards-list">
                    <div v-for="item in diagnostics" :key="item.key" class="diag-detail-card">
                      <span class="material-symbols-outlined diag-status-icon" :class="item.status">
                        {{
                          item.status === 'success'
                            ? 'check_circle'
                            : item.status === 'checking'
                              ? 'progress_activity'
                              : 'error'
                        }}
                      </span>
                      <div class="diag-info-stack">
                        <span class="diag-name">{{ item.name }}</span>
                        <span class="diag-result">{{ item.result }}</span>
                      </div>
                    </div>
                  </div>

                  <div class="network-env-specs">
                    <h4>系统运行环境</h4>
                    <div class="env-item">
                      <span class="lbl">连接类型:</span>
                      <span class="val">{{ connectionType }}</span>
                    </div>
                    <div class="env-item">
                      <span class="lbl">本地模拟网关:</span>
                      <span class="val">192.168.1.1</span>
                    </div>
                    <div class="env-item">
                      <span class="lbl">当前刷新步长:</span>
                      <span class="val">{{ settings.interval }} ms</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- SETTINGS TAB (Dynamic Variables customization) -->
              <div v-if="activeTab === 'settings'" class="tab-pane">
                <div class="settings-form">
                  <h3>参数与动态变量配置</h3>
                  <p class="form-hint">通过调整这些变量来设定模拟带宽以及实时刷新机制。</p>

                  <!-- Unit option -->
                  <div class="form-group">
                    <label>显示单位</label>
                    <div class="radio-group">
                      <button
                        type="button"
                        class="toggle-choice"
                        :class="{ active: settings.unit === 'MB/s' }"
                        @click="settings.unit = 'MB/s'; saveSettings()"
                      >
                        MB/s (字节/秒)
                      </button>
                      <button
                        type="button"
                        class="toggle-choice"
                        :class="{ active: settings.unit === 'Mbps' }"
                        @click="settings.unit = 'Mbps'; saveSettings()"
                      >
                        Mbps (比特率)
                      </button>
                    </div>
                  </div>

                  <!-- Theme option -->
                  <div class="form-group">
                    <label>视觉主题样式</label>
                    <div class="theme-picker">
                      <button
                        v-for="t in ['blue', 'cyberpunk', 'green', 'purple'] as const"
                        :key="t"
                        type="button"
                        class="theme-btn"
                        :class="[{ active: settings.theme === t }, `theme-btn-${t}`]"
                        @click="settings.theme = t; saveSettings()"
                      >
                        {{
                          t === 'blue'
                            ? '科技蓝'
                            : t === 'cyberpunk'
                              ? '赛博朋克'
                              : t === 'green'
                                ? '极客绿'
                                : '幻境紫'
                        }}
                      </button>
                    </div>
                  </div>

                  <!-- Bandwidth limits -->
                  <div class="form-group">
                    <label>拟合最高带宽 ({{ settings.bandwidthLevel }} Mbps)</label>
                    <input
                      type="range"
                      min="50"
                      max="1000"
                      step="50"
                      v-model.number="settings.bandwidthLevel"
                      @change="saveSettings"
                      class="custom-slider"
                    />
                    <div class="slider-labels">
                      <span>50 Mbps</span>
                      <span>500 Mbps</span>
                      <span>1000 Mbps</span>
                    </div>
                  </div>

                  <!-- Interval -->
                  <div class="form-group">
                    <label>监控采样周期 ({{ settings.interval / 1000 }}秒)</label>
                    <select
                      v-model.number="settings.interval"
                      @change="saveSettings"
                      class="custom-select"
                    >
                      <option :value="1000">1.0 秒 (高频)</option>
                      <option :value="2000">2.0 秒 (常规)</option>
                      <option :value="3000">3.0 秒 (低频)</option>
                      <option :value="5000">5.0 秒 (节能)</option>
                    </select>
                  </div>

                  <!-- Custom test nodes -->
                  <div class="form-group border-top-group">
                    <label>自选测速测试站点 (URL)</label>
                    <input
                      type="text"
                      v-model="settings.customNodeLabel"
                      placeholder="例如: 我的博客"
                      @change="saveSettings"
                      class="custom-input"
                    />
                    <input
                      type="text"
                      v-model="settings.customNodeUrl"
                      placeholder="例如: https://example.com/favicon.ico"
                      @change="saveSettings"
                      class="custom-input margin-top-8"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
/* Theme colors definition based on custom settings theme classes */
.netspeed-widget-shell.theme-blue {
  --primary-glow: #38bdf8;
  --secondary-glow: #0284c7;
  --bg-gradient: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  --accent-color: #3b82f6;
}
.netspeed-widget-shell.theme-cyberpunk {
  --primary-glow: #f43f5e;
  --secondary-glow: #e11d48;
  --bg-gradient: linear-gradient(135deg, #180828 0%, #31063e 100%);
  --accent-color: #ec4899;
}
.netspeed-widget-shell.theme-green {
  --primary-glow: #10b981;
  --secondary-glow: #059669;
  --bg-gradient: linear-gradient(135deg, #022c22 0%, #064e3b 100%);
  --accent-color: #10b981;
}
.netspeed-widget-shell.theme-purple {
  --primary-glow: #a855f7;
  --secondary-glow: #7c3aed;
  --bg-gradient: linear-gradient(135deg, #1e1b4b 0%, #2e1065 100%);
  --accent-color: #8b5cf6;
}

.netspeed-widget-shell {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));
}

.netspeed-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}
.netspeed-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}

.netspeed-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.netspeed-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.netspeed-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.netspeed-widget {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  border: 0;
  border-radius: var(--widget-radius-2x2, 32px);
  background: var(--bg-gradient);
  color: #ffffff;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 16px 36px rgba(0, 0, 0, 0.25);
  transition:
    filter 220ms ease,
    transform 220ms ease;
  transform-origin: left top;
  cursor: pointer;
  touch-action: none;
  width: 100%;
  height: 100%;
  padding: 16px;
  justify-content: space-between;
}

.netspeed-widget:hover {
  filter: brightness(1.04) saturate(1.02);
  transform: scale(1.02);
}

.netspeed-widget-1x1 {
  width: var(--icon-w) !important;
  min-width: var(--icon-w);
  height: var(--icon-w) !important;
  min-height: var(--icon-w);
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
  padding: 8px;
}

.netspeed-widget-1x2 {
  width: var(--widget-w-2) !important;
  height: var(--icon-w) !important;
  border-radius: var(--widget-radius-1x2, 28px) !important;
  padding: 0 16px;
}

.netspeed-widget-2x1 {
  width: var(--icon-w) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x1, 30px) !important;
  padding: 12px 10px;
}

.netspeed-widget-2x2 {
  width: var(--widget-w-2) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x2, 32px) !important;
}

.netspeed-widget-2x4 {
  width: var(--widget-w-4) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

/* ================= 1x1 CSS ================= */
.layout-body-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  width: 100%;
  gap: 3px;
  position: relative;
}
.metric-main-icon {
  font-size: 24px !important;
  color: var(--primary-glow);
}
.minimal-speed-wrap {
  display: flex;
  align-items: baseline;
  line-height: 1;
}
.minimal-speed-wrap .val {
  font-size: 16px;
  font-weight: 800;
  font-family: 'Consolas', monospace;
}
.minimal-speed-wrap .unit {
  font-size: 8px;
  opacity: 0.6;
  margin-left: 1px;
}
.indicator-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #94a3b8;
}
.indicator-dot.excellent {
  background: #10b981;
  box-shadow: 0 0 6px #10b981;
}
.indicator-dot.good {
  background: #3b82f6;
  box-shadow: 0 0 6px #3b82f6;
}
.indicator-dot.fair {
  background: #f59e0b;
  box-shadow: 0 0 6px #f59e0b;
}
.indicator-dot.poor {
  background: #ef4444;
  box-shadow: 0 0 6px #ef4444;
}

/* ================= 1x2 CSS ================= */
.layout-body-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 100%;
}
.left-spec {
  display: flex;
  align-items: center;
  gap: 8px;
}
.down-arrow {
  font-size: 20px !important;
  color: var(--primary-glow);
}
.val-block {
  display: flex;
  align-items: baseline;
}
.val-block .val {
  font-size: 22px;
  font-weight: 900;
  font-family: 'Consolas', monospace;
}
.val-block .unit {
  font-size: 10px;
  opacity: 0.6;
  margin-left: 2px;
}
.divider {
  width: 1px;
  height: 60%;
  background: rgba(255, 255, 255, 0.12);
}
.right-spec {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.mini-spec-row {
  display: flex;
  align-items: center;
  font-size: 11px;
  gap: 4px;
  opacity: 0.85;
}
.mini-icon {
  font-size: 13px !important;
  color: var(--primary-glow);
}
.unit-text {
  font-size: 8px;
  opacity: 0.6;
}

/* ================= 2x1 CSS ================= */
.layout-body-2x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  width: 100%;
}
.layout-body-2x1 .section {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 0;
}
.spec-icon {
  font-size: 18px !important;
  color: var(--primary-glow);
}
.stack {
  display: flex;
  flex-direction: column;
}
.stack-label {
  font-size: 9px;
  opacity: 0.5;
  text-transform: uppercase;
}
.digits {
  display: flex;
  align-items: baseline;
}
.digits .val {
  font-size: 14px;
  font-weight: 800;
  font-family: 'Consolas', monospace;
}
.digits .unit {
  font-size: 8px;
  opacity: 0.6;
  margin-left: 1px;
}
.horiz-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.08);
}
.bottom-ping {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 10px;
  opacity: 0.7;
  justify-content: center;
}
.pulse-light {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #10b981;
}
.pulse-light.good {
  background: #10b981;
}
.pulse-light.normal {
  background: #f59e0b;
}
.pulse-light.bad {
  background: #ef4444;
}

/* ================= 2x2 CSS ================= */
.layout-body-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  width: 100%;
}
.widget-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.widget-header .title {
  font-size: 13px;
  font-weight: 700;
  opacity: 0.8;
}
.action-btn {
  background: rgba(255, 255, 255, 0.08);
  border: 0;
  color: #fff;
  border-radius: 20px;
  padding: 4px 10px;
  font-size: 10px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 3px;
  cursor: pointer;
  transition: all 0.2s;
}
.action-btn:hover:not(:disabled) {
  background: var(--accent-color);
}
.action-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.spinning {
  animation: rotateSpin 1.2s linear infinite;
}
@keyframes rotateSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.gauge-container {
  position: relative;
  width: 110px;
  height: 80px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
}
.gauge-svg {
  width: 100%;
  height: 100%;
  transform: rotate(0deg);
}
.gauge-fill {
  transition: stroke-dashoffset 0.35s ease;
}
.gauge-readout {
  position: absolute;
  bottom: 15px;
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1;
}
.readout-val {
  font-size: 20px;
  font-weight: 900;
  font-family: 'Consolas', monospace;
}
.readout-unit {
  font-size: 8px;
  opacity: 0.6;
}
.widget-footer-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  padding-top: 8px;
}
.footer-stat {
  display: flex;
  flex-direction: column;
}
.footer-stat .label {
  font-size: 9px;
  opacity: 0.5;
}
.footer-stat .val-mono {
  font-size: 12px;
  font-weight: 700;
  font-family: 'Consolas', monospace;
}
.unit-small {
  font-size: 8px;
  opacity: 0.6;
}

/* ================= 2x4 CSS ================= */
.layout-body-2x4 {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  height: 100%;
  width: 100%;
  gap: 16px;
}
.pane-left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  padding-right: 12px;
}
.dashboard-gauge-box {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 6px 0;
}
.speed-dial-mini {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 16px;
  width: 72px;
  height: 64px;
}
.speed-dial-mini .dial-val {
  font-size: 18px;
  font-weight: 900;
  font-family: 'Consolas', monospace;
  color: var(--primary-glow);
}
.speed-dial-mini .dial-unit {
  font-size: 8px;
  opacity: 0.6;
}
.speed-stats-block {
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: 1;
}
.stat-line {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
}
.dot-desc {
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0.7;
}
.bullet {
  width: 5px;
  height: 5px;
  border-radius: 50%;
}
.bullet.down {
  background: var(--primary-glow);
}
.bullet.up {
  background: #cbd5e1;
}
.bullet.ping {
  background: #eab308;
}
.stat-num {
  font-family: 'Consolas', monospace;
  font-weight: 700;
}
.sparkline-wrapper {
  display: flex;
  align-items: flex-end;
  height: 24px;
  width: 100%;
  gap: 2px;
  padding-top: 4px;
}
.spark-bar {
  flex: 1;
  background: var(--primary-glow);
  border-radius: 1px 1px 0 0;
  min-height: 2px;
}
.pane-right {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.quick-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  opacity: 0.7;
  font-weight: 600;
}
.icon-action-btn {
  background: transparent;
  border: 0;
  color: #fff;
  opacity: 0.7;
  cursor: pointer;
  display: flex;
}
.icon-action-btn:hover {
  opacity: 1;
}
.mini-node-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  margin: 6px 0;
}
.node-badge {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 8px;
  padding: 4px 6px;
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 9px;
}
.node-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
}
.node-dot.good {
  background: #10b981;
}
.node-dot.normal {
  background: #f59e0b;
}
.node-dot.bad {
  background: #ef4444;
}
.node-dot.unknown {
  background: #64748b;
}
.node-name {
  opacity: 0.7;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}
.node-ms {
  font-family: 'Consolas', monospace;
  font-weight: 700;
}
.quick-diagnostics-checklist {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 10px;
}
.check-item {
  display: flex;
  align-items: center;
  gap: 6px;
}
.check-icon {
  font-size: 12px !important;
}
.check-icon.success {
  color: #10b981;
}
.check-icon.checking {
  color: #3b82f6;
  animation: spin 1.5s linear infinite;
}
.check-icon.warning {
  color: #f59e0b;
}
.check-icon.error {
  color: #ef4444;
}
.check-label {
  opacity: 0.6;
}
.check-status-text {
  margin-left: auto;
  font-weight: 600;
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.check-status-text.success {
  color: #10b981;
}
.check-status-text.checking {
  color: #94a3b8;
}
.check-status-text.warning {
  color: #f59e0b;
}
.check-status-text.error {
  color: #ef4444;
}

.netspeed-widget-label {
  position: absolute;
  top: calc(100% + 0px);
  left: var(--label-center-x);
  display: flex;
  max-width: calc(100% + 32px);
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.72);
  font-size: 11.2px;
  font-weight: 700;
  line-height: 17.6px;
  text-overflow: ellipsis;
  transform: translateX(-50%);
  white-space: nowrap;
}

/* ================= Drawer Overlay & Design ================= */
.netspeed-drawer-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(10px);
  z-index: 10000;
  display: flex;
  justify-content: flex-end;
  animation: fadeIn 250ms ease-out;
}

.netspeed-drawer-card {
  width: 480px;
  max-width: 95vw;
  height: 100%;
  background: #090d16;
  border-left: 1px solid rgba(255, 255, 255, 0.06);
  box-shadow: -12px 0 40px rgba(0, 0, 0, 0.4);
  color: #fff;
  position: relative;
  display: flex;
  flex-direction: column;
}

.close-drawer-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 0;
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 10;
  transition: all 0.2s;
}
.close-drawer-btn:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.drawer-nav {
  display: flex;
  gap: 8px;
  padding: 24px 20px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}
.nav-tab-btn {
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.6);
  padding: 10px 16px;
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
}
.nav-tab-btn.active {
  color: var(--primary-glow);
  border-bottom-color: var(--primary-glow);
}
.nav-tab-btn span.material-symbols-outlined {
  font-size: 18px;
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}
.tab-pane {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* Speedometer layout */
.hero-speed-meter {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.02) 0%, rgba(255, 255, 255, 0.01) 100%);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 24px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.speedometer-ring {
  width: 180px;
  height: 180px;
  border-radius: 50%;
  border: 4px solid rgba(255, 255, 255, 0.03);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  box-shadow: 0 0 32px rgba(0, 0, 0, 0.5);
  margin-bottom: 24px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.01) 0%, rgba(0, 0, 0, 0.2) 100%);
}
.quality-tag {
  position: absolute;
  top: 28px;
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  padding: 2px 8px;
  border-radius: 12px;
}
.quality-tag.excellent {
  color: #10b981;
  background: rgba(16, 185, 129, 0.1);
}
.quality-tag.good {
  color: #3b82f6;
  background: rgba(59, 130, 246, 0.1);
}
.quality-tag.fair {
  color: #f59e0b;
  background: rgba(245, 158, 11, 0.1);
}
.quality-tag.poor {
  color: #ef4444;
  background: rgba(239, 68, 68, 0.1);
}

.value-large {
  font-size: 44px;
  font-weight: 900;
  font-family: 'Consolas', monospace;
  color: var(--primary-glow);
  text-shadow: 0 0 16px var(--primary-glow);
  line-height: 1;
}
.unit-large {
  font-size: 14px;
  opacity: 0.6;
  margin-top: 4px;
}
.speed-grid-specs {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  width: 100%;
  margin-bottom: 20px;
}
.spec-card {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.03);
  border-radius: 16px;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
}
.spec-card .label {
  font-size: 11px;
  opacity: 0.5;
  margin-bottom: 4px;
}
.spec-card .val {
  font-size: 18px;
  font-weight: 800;
  font-family: 'Consolas', monospace;
}
.unit-sub {
  font-size: 10px;
  opacity: 0.5;
}
.action-btn-large {
  background: var(--primary-glow);
  color: #fff;
  border: 0;
  border-radius: 16px;
  padding: 14px 24px;
  font-size: 14px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  width: 100%;
  box-shadow: 0 4px 12px var(--primary-glow);
  transition: all 0.2s;
}
.action-btn-large:hover:not(:disabled) {
  transform: translateY(-1px);
  filter: brightness(1.1);
}
.action-btn-large:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.section-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.05);
}

.latency-list-box {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.box-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.box-header h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  opacity: 0.8;
}
.mini-icon-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 0;
  color: #fff;
  border-radius: 6px;
  padding: 4px;
  cursor: pointer;
  display: flex;
}
.mini-icon-btn:hover {
  background: rgba(255, 255, 255, 0.12);
}
.latency-rows-container {
  background: rgba(255, 255, 255, 0.01);
  border: 1px solid rgba(255, 255, 255, 0.03);
  border-radius: 18px;
  padding: 8px 16px;
}
.latency-node-row {
  display: grid;
  grid-template-columns: 100px 110px 1fr 60px;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.03);
}
.latency-node-row:last-child {
  border-bottom: 0;
}
.latency-node-row .node-name {
  font-size: 12px;
  font-weight: 600;
}
.latency-node-row .node-address {
  font-size: 10px;
  opacity: 0.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding-right: 8px;
}
.latency-bar-track {
  height: 4px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 2px;
  overflow: hidden;
  margin-right: 16px;
}
.latency-bar-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.4s ease;
}
.latency-bar-fill.good {
  background: #10b981;
}
.latency-bar-fill.normal {
  background: #f59e0b;
}
.latency-bar-fill.bad {
  background: #ef4444;
}

.node-ms-val {
  font-size: 11px;
  font-weight: 700;
  font-family: 'Consolas', monospace;
  text-align: right;
}
.node-ms-val.good {
  color: #10b981;
}
.node-ms-val.normal {
  color: #f59e0b;
}
.node-ms-val.bad {
  color: #ef4444;
}

/* DIAG TAB CSS */
.diagnostic-overview {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.diag-header-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 18px;
  padding: 16px;
}
.shield-icon {
  font-size: 28px !important;
  color: var(--primary-glow);
}
.diag-header-summary h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  flex: 1;
}
.run-diag-btn {
  background: rgba(255, 255, 255, 0.08);
  border: 0;
  color: #fff;
  border-radius: 10px;
  padding: 6px 14px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.run-diag-btn:hover {
  background: var(--accent-color);
}

.diag-cards-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.diag-detail-card {
  background: rgba(255, 255, 255, 0.015);
  border: 1px solid rgba(255, 255, 255, 0.03);
  border-radius: 16px;
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 16px;
}
.diag-status-icon {
  font-size: 22px !important;
}
.diag-status-icon.success {
  color: #10b981;
}
.diag-status-icon.checking {
  color: #3b82f6;
  animation: spin 1s linear infinite;
}
.diag-status-icon.warning {
  color: #eab308;
}
.diag-status-icon.error {
  color: #ef4444;
}

.diag-info-stack {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.diag-name {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.9;
}
.diag-result {
  font-size: 11px;
  opacity: 0.55;
}

.network-env-specs {
  background: rgba(255, 255, 255, 0.01);
  border: 1px solid rgba(255, 255, 255, 0.03);
  border-radius: 18px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.network-env-specs h4 {
  margin: 0 0 6px 0;
  font-size: 12px;
  font-weight: 700;
  opacity: 0.8;
}
.env-item {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
}
.env-item .lbl {
  opacity: 0.5;
}
.env-item .val {
  font-weight: 600;
  font-family: 'Consolas', monospace;
}

/* SETTINGS TAB FORM */
.settings-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.settings-form h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}
.form-hint {
  font-size: 11px;
  opacity: 0.5;
  margin: -12px 0 8px;
}
.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.border-top-group {
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  padding-top: 16px;
  margin-top: 8px;
}
.form-group label {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.8;
}
.radio-group {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.toggle-choice {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  color: #fff;
  padding: 8px;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}
.toggle-choice.active {
  background: var(--primary-glow);
  border-color: var(--primary-glow);
  font-weight: 700;
}

.theme-picker {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.theme-btn {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 10px;
  padding: 8px 4px;
  cursor: pointer;
  text-align: center;
  transition: all 0.2s;
}
.theme-btn.active {
  color: #fff;
  font-weight: 700;
  box-shadow: 0 0 10px var(--primary-glow);
}
.theme-btn-blue.active {
  background: #0284c7;
  border-color: #38bdf8;
}
.theme-btn-cyberpunk.active {
  background: #e11d48;
  border-color: #f43f5e;
}
.theme-btn-green.active {
  background: #059669;
  border-color: #10b981;
}
.theme-btn-purple.active {
  background: #7c3aed;
  border-color: #a855f7;
}

.custom-slider {
  width: 100%;
  accent-color: var(--primary-glow);
}
.slider-labels {
  display: flex;
  justify-content: space-between;
  font-size: 9px;
  opacity: 0.5;
}
.custom-select,
.custom-input {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  color: #fff;
  padding: 10px;
  font-size: 12px;
  outline: none;
}
.custom-select:focus,
.custom-input:focus {
  border-color: var(--primary-glow);
}
.margin-top-8 {
  margin-top: 8px;
}

/* Animations */
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.drawer-fade-enter-active,
.drawer-fade-leave-active {
  transition: opacity 250ms;
}
.drawer-fade-enter-active .netspeed-drawer-card,
.drawer-fade-leave-active .netspeed-drawer-card {
  transition: transform 300ms cubic-bezier(0.16, 1, 0.3, 1);
}

.drawer-fade-enter-from,
.drawer-fade-leave-to {
  opacity: 0;
}
.drawer-fade-enter-from .netspeed-drawer-card {
  transform: translateX(100%);
}
.drawer-fade-leave-to .netspeed-drawer-card {
  transform: translateX(100%);
}
</style>
