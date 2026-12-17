<script setup lang="ts">
import { ref, toRef } from 'vue'
import type { IpDetails, LatencyLevel } from '../types'
import { useDialogFocus } from '../../../components/itab/useDialogFocus'

const props = defineProps<{
  show: boolean
  details: IpDetails
  localIp: string
  locationText: string
  overallLatencyText: string
  latencyClass: LatencyLevel
  browserInfo: string
  isRefreshing: boolean
  lookupResult?: {
    ip: string
    location: string
    isp: string
    asn: string
  } | null
  lookupLoading?: boolean
  lookupError?: string
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
  refresh: []
  lookup: [ip: string]
}>()

const queryIp = ref('')
const copied = ref(false)
const { dialogRef, handleDialogKeydown } = useDialogFocus(toRef(props, 'show'))

function submitLookup() {
  emit('lookup', queryIp.value)
}

function quickLookup(ip: string) {
  queryIp.value = ip
  emit('lookup', ip)
}

async function copyPublicIp() {
  if (!props.details.ip || props.details.ip === '加载中...') return
  try {
    await navigator.clipboard?.writeText(props.details.ip)
    copied.value = true
    window.setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    // Ignore clipboard errors in restricted environments
  }
}

function close() {
  emit('update:show', false)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="panel-fade">
      <div
        v-if="show"
        class="ip-detail-overlay"
        @click.self="close"
        @keydown.esc.stop="close"
        @keydown="handleDialogKeydown"
      >
        <div
          ref="dialogRef"
          class="ip-detail-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="IP查询与网络诊断"
          tabindex="-1"
        >
          <!-- Close Button -->
          <button
            class="close-drawer-btn"
            type="button"
            aria-label="关闭弹窗"
            data-dialog-initial-focus
            @click="close"
          >
            <span class="material-symbols-outlined">close</span>
          </button>

          <header class="drawer-header">
            <h2>IP 查询与网络诊断</h2>
            <p>支持任意 IP 归属地查询，以及本机公网与延迟诊断</p>
          </header>

          <main class="drawer-content">
            <!-- Custom IP Lookup -->
            <section class="diag-card lookup-card">
              <form class="lookup-form" @submit.prevent="submitLookup">
                <input
                  v-model="queryIp"
                  type="text"
                  class="lookup-input mono"
                  placeholder="输入 IPv4 / IPv6 地址查询归属地，如 8.8.8.8"
                  aria-label="查询IP地址"
                />
                <button
                  type="submit"
                  class="lookup-btn"
                  :disabled="lookupLoading"
                >
                  {{ lookupLoading ? '查询中' : '查询' }}
                </button>
              </form>
              <div class="lookup-chips">
                <button
                  v-for="preset in ['8.8.8.8', '1.1.1.1', '114.114.114.114']"
                  :key="preset"
                  type="button"
                  class="lookup-chip mono"
                  @click="quickLookup(preset)"
                >
                  {{ preset }}
                </button>
              </div>
              <p v-if="lookupError" class="lookup-error">{{ lookupError }}</p>
              <div v-if="lookupResult" class="lookup-result">
                <div class="lookup-result-row">
                  <span class="mono lookup-res-ip">{{ lookupResult.ip }}</span>
                  <span class="lookup-res-asn">{{ lookupResult.asn }}</span>
                </div>
                <div class="lookup-result-meta">
                  <span>{{ lookupResult.location }}</span>
                  <span>·</span>
                  <span>{{ lookupResult.isp }}</span>
                </div>
              </div>
            </section>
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
                  @click="emit('refresh')"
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
                <div class="diag-ip-row">
                  <span class="diag-ip-val">{{ details.ip }}</span>
                  <button
                    type="button"
                    class="copy-ip-btn"
                    :title="copied ? '已复制' : '复制公网 IP'"
                    @click="copyPublicIp"
                  >
                    {{ copied ? '已复制' : '复制' }}
                  </button>
                </div>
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
</template>

<style scoped>
.ip-detail-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  display: flex;
  justify-content: flex-end;
  z-index: 9999;
}

.ip-detail-drawer {
  width: 440px;
  max-width: 90vw;
  height: 100%;
  background: #111827;
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  box-shadow: -8px 0 32px rgba(0, 0, 0, 0.5);
  position: relative;
  overflow-y: auto;
  border-left: 1px solid rgba(255, 255, 255, 0.08);
}

.close-drawer-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  background: rgba(255, 255, 255, 0.06);
  border: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  color: #94a3b8;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}
.close-drawer-btn:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #ffffff;
}

.drawer-header {
  padding: 24px 20px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.drawer-header h2 {
  margin: 0 0 4px 0;
  font-size: 18px;
  font-weight: 700;
}
.drawer-header p {
  margin: 0;
  font-size: 12px;
  color: #64748b;
}

.drawer-content {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.diag-card {
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  padding: 16px;
}
.primary-diag-card {
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
  border: 1px solid rgba(56, 189, 248, 0.2);
}

.diag-status-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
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
  font-size: 13px;
  font-weight: 600;
}

.retest-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #cbd5e1;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 11px;
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  transition: all 0.2s;
}
.retest-btn:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #ffffff;
}

.btn-refresh-icon {
  font-size: 14px;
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

.main-ip-display {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.diag-ip-val {
  font-size: 20px;
  font-weight: 800;
  font-family: 'Courier New', Courier, monospace;
}
.diag-isp-val {
  font-size: 12px;
  color: #94a3b8;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}
.metric-card {
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 10px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.metric-icon {
  font-size: 18px;
  color: #38bdf8;
  margin-bottom: 2px;
}
.metric-label {
  font-size: 10px;
  color: #64748b;
}
.metric-val {
  font-size: 12px;
  font-weight: 700;
}

.section-title {
  font-size: 13px;
  font-weight: 700;
  margin: 0 0 10px 0;
  color: #cbd5e1;
}

.latency-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.latency-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.target-name {
  font-size: 11px;
  width: 130px;
  color: #94a3b8;
  flex-shrink: 0;
}
.bar-wrapper {
  flex-grow: 1;
  height: 6px;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 3px;
  overflow: hidden;
}
.speed-bar {
  height: 100%;
  border-radius: 3px;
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
  font-size: 11px;
  width: 48px;
  text-align: right;
  font-weight: 700;
  color: #cbd5e1;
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

.mono {
  font-family: 'Courier New', Courier, monospace;
}

.panel-fade-enter-active,
.panel-fade-leave-active {
  transition: opacity 0.25s ease;
}
.panel-fade-enter-from,
.panel-fade-leave-to {
  opacity: 0;
}

.panel-fade-enter-active .ip-detail-drawer,
.panel-fade-leave-active .ip-detail-drawer {
  transition: transform 0.25s ease;
}
.panel-fade-enter-from .ip-detail-drawer,
.panel-fade-leave-to .ip-detail-drawer {
  transform: translateX(100%);
}

.lookup-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.lookup-form {
  display: flex;
  gap: 8px;
}

.lookup-input {
  flex: 1;
  min-width: 0;
  height: 36px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(15, 23, 42, 0.65);
  color: #f8fafc;
  font-size: 13px;
}

.lookup-btn {
  padding: 0 14px;
  height: 36px;
  border-radius: 10px;
  border: 1px solid rgba(56, 189, 248, 0.35);
  background: rgba(56, 189, 248, 0.18);
  color: #7dd3fc;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.lookup-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.lookup-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.lookup-chip {
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.05);
  color: rgba(226, 232, 240, 0.8);
  font-size: 11px;
  cursor: pointer;
}

.lookup-chip:hover {
  background: rgba(56, 189, 248, 0.16);
  color: #7dd3fc;
}

.lookup-error {
  margin: 0;
  font-size: 12px;
  color: #fca5a5;
}

.lookup-result {
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(56, 189, 248, 0.08);
  border: 1px solid rgba(56, 189, 248, 0.24);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.lookup-result-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.lookup-res-ip {
  font-size: 15px;
  font-weight: 700;
  color: #f8fafc;
}

.lookup-res-asn {
  font-size: 11.5px;
  color: #7dd3fc;
}

.lookup-result-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 12px;
  color: rgba(203, 213, 225, 0.88);
}

.diag-ip-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.copy-ip-btn {
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.07);
  color: #e2e8f0;
  font-size: 11.5px;
  cursor: pointer;
}

.copy-ip-btn:hover {
  background: rgba(255, 255, 255, 0.14);
}
</style>
