<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

// State
const showDetailPanel = ref(false)
const isRefreshing = ref(false)
const localIp = ref('获取中...')

interface IpDetails {
  ip: string
  country: string
  countryCode: string
  region: string
  city: string
  isp: string
  asn: string
  status: 'loading' | 'success' | 'error'
  baiduLatency: number | null
  cfLatency: number | null
  githubLatency: number | null
}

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

// WebRTC Local IP detection
async function detectLocalIp() {
  try {
    const pc = new RTCPeerConnection({ iceServers: [] })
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

    // Timeout fallback
    setTimeout(() => {
      if (localIp.value === '获取中...') {
        localIp.value = '192.168.1.100 (模拟)'
      }
    }, 1500)
  } catch (e) {
    localIp.value = '192.168.1.100 (模拟)'
  }
}

// Latency test helper
async function testLatency(url: string): Promise<number> {
  const start = Date.now()
  try {
    await fetch(url, { mode: 'no-cors', cache: 'no-store', credentials: 'omit' })
    return Date.now() - start
  } catch (e) {
    return Date.now() - start // Graceful fallback
  }
}

// Fetch IP and GeoInfo
async function fetchIpInfo() {
  isRefreshing.value = true
  details.value.status = 'loading'

  try {
    const res = await fetch('https://api.ip.sb/geoip')
    if (!res.ok) throw new Error('Failed to fetch from ip.sb')
    const data = await res.json()

    details.value.ip = data.ip || 'Unknown'
    details.value.country = data.country || ''
    details.value.countryCode = data.country_code || ''
    details.value.region = data.region || ''
    details.value.city = data.city || ''
    details.value.isp = data.isp || ''
    details.value.asn = data.asn ? `AS${data.asn}` : ''
    details.value.status = 'success'
  } catch (e) {
    // Fallback to simpler API if geoip fails
    try {
      const res = await fetch('https://api.ipify.org?format=json')
      const data = await res.json()
      details.value.ip = data.ip || 'Unknown'
      details.value.country = '局域网外'
      details.value.isp = '未知运营商'
      details.value.status = 'success'
    } catch (err) {
      details.value.ip = '连接失败'
      details.value.status = 'error'
    }
  }

  // Perform latency diagnostics
  const [baidu, cf, github] = await Promise.all([
    testLatency('https://www.baidu.com/favicon.ico'),
    testLatency('https://1.1.1.1/cdn-cgi/trace'),
    testLatency('https://github.com/favicon.ico'),
  ])

  details.value.baiduLatency = baidu
  details.value.cfLatency = cf
  details.value.githubLatency = github

  isRefreshing.value = false
}

// Drag safety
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

  // Prevent trigger if clicking refresh button
  if ((event.target as HTMLElement).closest('.refresh-ip-btn')) {
    return
  }

  showDetailPanel.value = true
  // Trigger diagnostics refresh when opening drawer
  fetchIpInfo()
}

onMounted(() => {
  fetchIpInfo()
  detectLocalIp()
})

const overallLatencyText = computed(() => {
  if (details.value.baiduLatency === null) return '--'
  return `${details.value.baiduLatency}ms`
})

const latencyClass = computed(() => {
  const l = details.value.baiduLatency
  if (l === null) return 'unknown'
  if (l < 50) return 'good'
  if (l < 150) return 'normal'
  return 'bad'
})

const locationText = computed(() => {
  if (details.value.status === 'loading') return '探测中...'
  if (details.value.status === 'error') return '获取位置失败'
  const parts = [details.value.country, details.value.region, details.value.city].filter(Boolean)
  return parts.join(' • ') || '未知地理位置'
})

const browserInfo = computed(() => {
  const ua = navigator.userAgent
  let browser = '未知浏览器'
  let os = '未知系统'

  if (ua.includes('Firefox')) browser = 'Firefox'
  else if (ua.includes('Chrome')) browser = 'Chrome'
  else if (ua.includes('Safari')) browser = 'Safari'
  else if (ua.includes('Edge')) browser = 'Edge'

  if (ua.includes('Windows')) os = 'Windows'
  else if (ua.includes('Macintosh')) os = 'macOS'
  else if (ua.includes('Linux')) os = 'Linux'
  else if (ua.includes('Android')) os = 'Android'
  else if (ua.includes('iPhone')) os = 'iOS'

  return `${browser} on ${os}`
})
</script>

<template>
  <div class="ip-widget-shell" :class="`ip-widget-shell-${layoutSize}`">
    <!-- Main IP Card -->
    <article
      class="ip-widget"
      :class="[`ip-widget-${layoutSize}`]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointercancel="handlePointerCancel"
      @dblclick.stop="openDetailPanel"
    >
      <!-- Layout 2x4 -->
      <div v-if="layoutSize === '2x4'" class="layout-body-2x4">
        <!-- Left: Public IP & Location -->
        <div class="ip-left-info">
          <header class="ip-card-header">
            <span class="pulse-dot" :class="latencyClass"></span>
            <span>公网 IP 地址</span>
          </header>
          <main class="ip-main-val">
            <span class="ip-address-text">{{ details.ip }}</span>
          </main>
          <footer class="ip-card-footer">
            <span class="isp-label">{{ details.isp || '载入中...' }}</span>
            <span class="geo-label">{{ locationText }}</span>
          </footer>
        </div>

        <!-- Right: Diagnostic stats -->
        <div class="ip-right-diagnostic">
          <h4 class="diagnostic-title">网络连接诊断</h4>
          <div class="diagnostic-grid">
            <div class="diag-item">
              <span class="diag-label">百度延迟</span>
              <span class="diag-val" :class="latencyClass">{{ overallLatencyText }}</span>
            </div>
            <div class="diag-item">
              <span class="diag-label">内网 IP</span>
              <span class="diag-val mono">{{ localIp }}</span>
            </div>
            <div class="diag-item">
              <span class="diag-label">Cloudflare</span>
              <span class="diag-val">{{
                details.cfLatency ? `${details.cfLatency}ms` : '--'
              }}</span>
            </div>
            <div class="diag-item">
              <span class="diag-label">系统环境</span>
              <span class="diag-val truncate" :title="browserInfo">{{ browserInfo }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Layout 2x2 -->
      <div v-else-if="layoutSize === '2x2'" class="layout-body-standard">
        <header class="ip-card-header">
          <span class="pulse-dot" :class="latencyClass"></span>
          <span>公网 IP 地址</span>
        </header>
        <main class="ip-main-val">
          <span class="ip-address-text">{{ details.ip }}</span>
        </main>
        <footer class="ip-card-footer">
          <span class="isp-label">{{ details.isp || '载入中...' }}</span>
          <span class="geo-label">{{ locationText }}</span>
        </footer>
        <div class="bottom-latency-bar">
          <span class="latency-label"
            >延迟: <b :class="latencyClass">{{ overallLatencyText }}</b></span
          >
          <button
            class="refresh-ip-btn"
            type="button"
            @click.stop="fetchIpInfo"
            :disabled="isRefreshing"
          >
            <span class="material-symbols-outlined refresh-icon" :class="{ rotating: isRefreshing }"
              >refresh</span
            >
          </button>
        </div>
      </div>

      <!-- Layout 1x2 (horizontal card) -->
      <div v-else-if="layoutSize === '1x2'" class="layout-body-1x2">
        <div class="ip-1x2-left">
          <span class="pulse-dot" :class="latencyClass"></span>
          <span class="ip-1x2-title">我的 IP</span>
        </div>
        <span class="ip-1x2-val mono">{{ details.ip }}</span>
      </div>

      <!-- Layout 2x1 (vertical card) -->
      <div v-else-if="layoutSize === '2x1'" class="layout-body-2x1">
        <span class="pulse-dot" :class="latencyClass"></span>
        <span class="ip-2x1-title">公网 IP</span>
        <span class="ip-2x1-val mono">{{
          details.ip.split('.').slice(0, 2).join('.') + '.*.*'
        }}</span>
        <span class="ip-2x1-geo">{{ details.city || '探测中' }}</span>
      </div>

      <!-- Layout 1x1 (small tile) -->
      <div v-else class="layout-body-1x1">
        <span class="material-symbols-outlined ip-icon-large">dns</span>
        <span class="ip-1x1-label">{{ overallLatencyText }}</span>
      </div>
    </article>

    <!-- Desktop card label -->
    <span class="ip-widget-label">IP地址</span>

    <!-- Web Diagnostic Detail Drawer -->
    <Teleport to="body">
      <Transition name="panel-fade">
        <div v-if="showDetailPanel" class="ip-detail-overlay" @click.self="showDetailPanel = false">
          <div class="ip-detail-drawer">
            <!-- Close Button -->
            <button class="close-drawer-btn" type="button" @click="showDetailPanel = false">
              <span class="material-symbols-outlined">close</span>
            </button>

            <header class="drawer-header">
              <h2>网络深度诊断</h2>
              <p>实时分析公网及本机的路由、延迟与环境指标</p>
            </header>

            <main class="drawer-content">
              <!-- Network Connection Status -->
              <section class="diag-card primary-diag-card">
                <div class="diag-status-row">
                  <div class="status-indicator">
                    <span class="pulse-dot large-dot" :class="latencyClass"></span>
                    <span class="status-title">{{
                      details.status === 'success' ? '连接良好' : '检测中...'
                    }}</span>
                  </div>
                  <button
                    class="retest-btn"
                    type="button"
                    @click="fetchIpInfo"
                    :disabled="isRefreshing"
                  >
                    <span
                      class="material-symbols-outlined btn-refresh-icon"
                      :class="{ rotating: isRefreshing }"
                      >refresh</span
                    >
                    <span>重新测试</span>
                  </button>
                </div>

                <div class="main-ip-display">
                  <span class="diag-ip-val">{{ details.ip }}</span>
                  <span class="diag-isp-val">{{ details.isp }} · {{ details.asn }}</span>
                </div>
              </section>

              <!-- Diagnostic Stats Group -->
              <section class="metrics-grid">
                <div class="metric-card">
                  <span class="material-symbols-outlined metric-icon">location_on</span>
                  <span class="metric-label">地理位置</span>
                  <span class="metric-val">{{ locationText }}</span>
                </div>
                <div class="metric-card">
                  <span class="material-symbols-outlined metric-icon">lan</span>
                  <span class="metric-label">本地局域网 IP</span>
                  <span class="metric-val mono">{{ localIp }}</span>
                </div>
                <div class="metric-card">
                  <span class="material-symbols-outlined metric-icon">speed</span>
                  <span class="metric-label">网络延时 (百度)</span>
                  <span class="metric-val" :class="latencyClass">{{ overallLatencyText }}</span>
                </div>
                <div class="metric-card">
                  <span class="material-symbols-outlined metric-icon">devices</span>
                  <span class="metric-label">操作系统与内核</span>
                  <span class="metric-val">{{ browserInfo }}</span>
                </div>
              </section>

              <!-- Detailed Latency Ping test results -->
              <section class="latency-list-section">
                <h3 class="section-title">分流测速与诊断</h3>
                <div class="latency-list">
                  <div class="latency-row">
                    <span class="target-name">国内骨干网 (Baidu)</span>
                    <div class="bar-wrapper">
                      <div
                        class="speed-bar"
                        :style="{ width: `${Math.min(100, (details.baiduLatency || 0) / 3)}%` }"
                        :class="latencyClass"
                      ></div>
                    </div>
                    <span class="target-ms">{{
                      details.baiduLatency !== null ? `${details.baiduLatency}ms` : '测试中'
                    }}</span>
                  </div>
                  <div class="latency-row">
                    <span class="target-name">国际联络节点 (Cloudflare)</span>
                    <div class="bar-wrapper">
                      <div
                        class="speed-bar"
                        :style="{ width: `${Math.min(100, (details.cfLatency || 0) / 5)}%` }"
                        :class="details.cfLatency && details.cfLatency < 120 ? 'good' : 'normal'"
                      ></div>
                    </div>
                    <span class="target-ms">{{
                      details.cfLatency !== null ? `${details.cfLatency}ms` : '测试中'
                    }}</span>
                  </div>
                  <div class="latency-row">
                    <span class="target-name">开发者社区 (GitHub)</span>
                    <div class="bar-wrapper">
                      <div
                        class="speed-bar"
                        :style="{ width: `${Math.min(100, (details.githubLatency || 0) / 10)}%` }"
                        :class="
                          details.githubLatency && details.githubLatency < 250 ? 'normal' : 'bad'
                        "
                      ></div>
                    </div>
                    <span class="target-ms">{{
                      details.githubLatency !== null ? `${details.githubLatency}ms` : '测试中'
                    }}</span>
                  </div>
                </div>
              </section>
            </main>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.ip-widget-shell {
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
  --widget-h-4: calc(3 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));
}

.ip-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}

.ip-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.ip-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.ip-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.ip-widget {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  border: 0;
  border-radius: var(--widget-radius-2x2, 32px);
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
  color: #ffffff;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.15),
    0 20px 48px rgba(0, 0, 0, 0.2);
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

.ip-widget:hover {
  filter: saturate(1.05) brightness(1.05);
  transform: scale(1.02);
}

.ip-widget-1x1 {
  width: var(--icon-w) !important;
  min-width: var(--icon-w);
  height: var(--icon-w) !important;
  min-height: var(--icon-w);
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
  padding: 8px;
}

.ip-widget-1x2 {
  width: var(--widget-w-2) !important;
  height: var(--icon-w) !important;
  border-radius: var(--widget-radius-1x2, 28px) !important;
  padding: 0 16px;
}

.ip-widget-2x1 {
  width: var(--icon-w) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x1, 30px) !important;
  padding: 16px 12px;
}

.ip-widget-2x2 {
  width: var(--widget-w-2) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x2, 32px) !important;
}

.ip-widget-2x4 {
  width: var(--widget-w-4) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

/* Layouts inside card */
.layout-body-standard {
  display: flex;
  flex-direction: column;
  height: 100%;
  justify-content: space-between;
  width: 100%;
}

.layout-body-2x4 {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  height: 100%;
  width: 100%;
}

.ip-left-info {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding-right: 16px;
  height: 100%;
}

.ip-right-diagnostic {
  display: flex;
  flex-direction: column;
  padding-left: 16px;
  height: 100%;
  box-sizing: border-box;
}

.diagnostic-title {
  margin: 0 0 12px 0;
  font-size: 13px;
  font-weight: 700;
  opacity: 0.6;
}

.diagnostic-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px 10px;
}

.diag-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.diag-label {
  font-size: 10px;
  opacity: 0.5;
}

.diag-val {
  font-size: 12px;
  font-weight: 700;
}

.diag-val.good {
  color: #10b981;
}
.diag-val.normal {
  color: #f59e0b;
}
.diag-val.bad {
  color: #ef4444;
}

.mono {
  font-family: 'Courier New', Courier, monospace;
}

/* Header & Footer styling */
.ip-card-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  opacity: 0.7;
  font-weight: 600;
}

.pulse-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #cbd5e1;
}

.pulse-dot.good {
  background: #10b981;
  box-shadow: 0 0 8px #10b981;
}

.pulse-dot.normal {
  background: #f59e0b;
  box-shadow: 0 0 8px #f59e0b;
}

.pulse-dot.bad {
  background: #ef4444;
  box-shadow: 0 0 8px #ef4444;
}

.ip-main-val {
  margin: 8px 0;
}

.ip-address-text {
  font-size: 24px;
  font-weight: 900;
  font-family: 'Consolas', monospace;
  letter-spacing: -0.5px;
}

.ip-card-footer {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.isp-label {
  font-size: 13px;
  font-weight: 700;
  color: #38bdf8;
}

.geo-label {
  font-size: 11px;
  opacity: 0.6;
}

.bottom-latency-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  padding-top: 8px;
  margin-top: 8px;
  font-size: 11px;
}

.latency-label b.good {
  color: #10b981;
}
.latency-label b.normal {
  color: #f59e0b;
}
.latency-label b.bad {
  color: #ef4444;
}

.refresh-ip-btn {
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.refresh-ip-btn:hover {
  color: #fff;
}

.refresh-icon {
  font-size: 14px !important;
}

.rotating {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

/* 1x2 Layout */
.layout-body-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 100%;
}

.ip-1x2-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ip-1x2-title {
  font-size: 13px;
  font-weight: 700;
  opacity: 0.7;
}

.ip-1x2-val {
  font-size: 14px;
  font-weight: 800;
  color: #38bdf8;
}

/* 2x1 Layout */
.layout-body-2x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  align-items: center;
  text-align: center;
}

.ip-2x1-title {
  font-size: 12px;
  font-weight: 700;
  opacity: 0.6;
}

.ip-2x1-val {
  font-size: 13px;
  font-weight: 800;
  color: #38bdf8;
}

.ip-2x1-geo {
  font-size: 11px;
  opacity: 0.6;
}

/* 1x1 Layout */
.layout-body-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  width: 100%;
  gap: 4px;
}

.ip-icon-large {
  font-size: 28px !important;
  color: #38bdf8;
}

.ip-1x1-label {
  font-size: 11px;
  font-weight: 700;
  opacity: 0.8;
}

.ip-widget-label {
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

/* Diagnostic Drawer Styling */
.ip-detail-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(8px);
  z-index: 10000;
  display: flex;
  justify-content: flex-end;
  animation: fadeIn 250ms ease-out;
}

.ip-detail-drawer {
  width: 460px;
  max-width: 90vw;
  height: 100%;
  background: #0b1324;
  box-shadow: -10px 0 30px rgba(0, 0, 0, 0.3);
  animation: slideIn 300ms cubic-bezier(0.16, 1, 0.3, 1);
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
  background: rgba(255, 255, 255, 0.08);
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

.drawer-header {
  padding: 24px 20px 12px;
}

.drawer-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
}

.drawer-header p {
  margin: 4px 0 0 0;
  font-size: 12px;
  opacity: 0.6;
}

.drawer-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px 20px 40px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* Custom sleek scrollbar for diagnostics drawer */
.drawer-content::-webkit-scrollbar {
  width: 4px;
}
.drawer-content::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 99px;
}

.diag-card {
  border-radius: 20px;
  padding: 20px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.primary-diag-card {
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.diag-status-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
}

.large-dot {
  width: 10px;
  height: 10px;
}

.status-title {
  font-size: 14px;
  font-weight: 700;
}

.retest-btn {
  background: rgba(255, 255, 255, 0.08);
  border: 0;
  color: #fff;
  border-radius: 10px;
  padding: 6px 14px;
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.retest-btn:hover:not(:disabled) {
  background: #3b82f6;
}

.btn-refresh-icon {
  font-size: 16px !important;
}

.main-ip-display {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.diag-ip-val {
  font-size: 28px;
  font-weight: 900;
  font-family: 'Consolas', monospace;
  color: #38bdf8;
}

.diag-isp-val {
  font-size: 13px;
  opacity: 0.6;
}

/* Metrics Grid */
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.metric-card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 16px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.metric-icon {
  font-size: 20px !important;
  color: #38bdf8;
  opacity: 0.9;
}

.metric-label {
  font-size: 11px;
  opacity: 0.5;
}

.metric-val {
  font-size: 13px;
  font-weight: 700;
}

.metric-val.good {
  color: #10b981;
}
.metric-val.normal {
  color: #f59e0b;
}
.metric-val.bad {
  color: #ef4444;
}

/* Latency Test List */
.latency-list-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.section-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  opacity: 0.7;
}

.latency-list {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 18px;
  padding: 8px 16px;
}

.latency-row {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.latency-row:last-child {
  border-bottom: 0;
}

.target-name {
  font-size: 12px;
  font-weight: 600;
  width: 130px;
  opacity: 0.9;
}

.bar-wrapper {
  flex: 1;
  height: 6px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 99px;
  overflow: hidden;
  margin: 0 16px;
}

.speed-bar {
  height: 100%;
  border-radius: 99px;
  transition: width 0.4s ease;
}

.speed-bar.good {
  background: #10b981;
}
.speed-bar.normal {
  background: #f59e0b;
}
.speed-bar.bad {
  background: #ef4444;
}

.target-ms {
  font-size: 12px;
  font-weight: 700;
  width: 50px;
  text-align: right;
  font-family: 'Consolas', monospace;
}

/* Animation */
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slideIn {
  from {
    transform: translateX(100%);
  }
  to {
    transform: translateX(0);
  }
}

.panel-fade-enter-active,
.panel-fade-leave-active {
  transition: opacity 250ms;
}
.panel-fade-enter-active .ip-detail-drawer,
.panel-fade-leave-active .ip-detail-drawer {
  transition: transform 300ms cubic-bezier(0.16, 1, 0.3, 1);
}

.panel-fade-enter-from,
.panel-fade-leave-to {
  opacity: 0;
}
.panel-fade-enter-from .ip-detail-drawer {
  transform: translateX(100%);
}
.panel-fade-leave-to .ip-detail-drawer {
  transform: translateX(100%);
}
</style>
