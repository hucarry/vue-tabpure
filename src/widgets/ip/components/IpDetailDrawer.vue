<script setup lang="ts">
import type { IpDetails, LatencyLevel } from '../types'

defineProps<{
  show: boolean
  details: IpDetails
  localIp: string
  locationText: string
  overallLatencyText: string
  latencyClass: LatencyLevel
  browserInfo: string
  isRefreshing: boolean
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
  refresh: []
}>()

function close() {
  emit('update:show', false)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="panel-fade">
      <div v-if="show" class="ip-detail-overlay" @click.self="close">
        <div class="ip-detail-drawer">
          <!-- Close Button -->
          <button class="close-drawer-btn" type="button" @click="close">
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
</style>
