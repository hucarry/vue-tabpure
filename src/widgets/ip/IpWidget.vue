<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useIpEngine } from './composables/useIpEngine'
import IpDetailDrawer from './components/IpDetailDrawer.vue'

defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const showDetailPanel = ref(false)

const {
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
} = useIpEngine()

function openDrawer() {
  showDetailPanel.value = true
  fetchIpInfo()
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" title="IP地址" @click="openDrawer">
    <article class="ip-widget" :class="[`ip-widget-${layoutSize}`]">
      <WidgetLayout :layout-size="layoutSize">
        <!-- Layout 1x1 (small tile) -->
        <template #1x1>
          <div class="layout-body-1x1">
            <span class="material-symbols-outlined ip-icon-large">dns</span>
            <span class="ip-1x1-label">{{ overallLatencyText }}</span>
          </div>
        </template>

        <!-- Layout 1x2 (horizontal card) -->
        <template #1x2>
          <div class="layout-body-1x2">
            <div class="ip-1x2-left">
              <span class="pulse-dot" :class="latencyClass"></span>
              <span class="ip-1x2-title">我的 IP</span>
            </div>
            <span class="ip-1x2-val mono">{{ details.ip }}</span>
          </div>
        </template>

        <!-- Layout 2x1 (vertical card) -->
        <template #2x1>
          <div class="layout-body-2x1">
            <span class="pulse-dot" :class="latencyClass"></span>
            <span class="ip-2x1-title">公网 IP</span>
            <span class="ip-2x1-val mono">{{
              details.ip.includes('.')
                ? details.ip.split('.').slice(0, 2).join('.') + '.*.*'
                : details.ip
            }}</span>
            <span class="ip-2x1-geo">{{ details.city || '探测中' }}</span>
          </div>
        </template>

        <!-- Layout 2x2 -->
        <template #2x2>
          <div class="layout-body-standard">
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
                <span
                  class="material-symbols-outlined refresh-icon"
                  :class="{ rotating: isRefreshing }"
                  >refresh</span
                >
              </button>
            </div>
          </div>
        </template>

        <!-- Layout 2x4 -->
        <template #2x4>
          <div class="layout-body-2x4">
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
        </template>
      </WidgetLayout>
    </article>

    <!-- Web Diagnostic Detail Drawer Subcomponent -->
    <IpDetailDrawer
      v-model:show="showDetailPanel"
      :details="details"
      :local-ip="localIp"
      :location-text="locationText"
      :overall-latency-text="overallLatencyText"
      :latency-class="latencyClass"
      :browser-info="browserInfo"
      :is-refreshing="isRefreshing"
      :lookup-result="lookupResult"
      :lookup-loading="lookupLoading"
      :lookup-error="lookupError"
      @refresh="fetchIpInfo"
      @lookup="lookupIp"
    />
  </WidgetShell>
</template>

<style scoped>
.ip-widget {
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
  color: #ffffff;
  padding: 16px;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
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
  margin: 6px 0;
}
.ip-address-text {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.5px;
  word-break: break-all;
  font-family: 'Courier New', Courier, monospace;
}

.ip-card-footer {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.isp-label {
  font-size: 12px;
  font-weight: 600;
}
.geo-label {
  font-size: 11px;
  opacity: 0.5;
}

.bottom-latency-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-top: 8px;
  margin-top: 4px;
}
.latency-label {
  font-size: 11px;
  opacity: 0.8;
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
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s;
}
.refresh-ip-btn:hover {
  color: #ffffff;
}

.refresh-icon {
  font-size: 16px;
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

/* 1x1 Minimal Layout */
.layout-body-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 4px;
}
.ip-icon-large {
  font-size: 28px;
  color: #38bdf8;
}
.ip-1x1-label {
  font-size: 12px;
  font-weight: 700;
}

/* 1x2 Horizontal Layout */
.layout-body-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 4px;
}
.ip-1x2-left {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ip-1x2-title {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.8;
}
.ip-1x2-val {
  font-size: 13px;
  font-weight: 700;
}

/* 2x1 Vertical Layout */
.layout-body-2x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
}
.ip-2x1-title {
  font-size: 11px;
  opacity: 0.6;
}
.ip-2x1-val {
  font-size: 13px;
  font-weight: 700;
  margin: 4px 0;
}
.ip-2x1-geo {
  font-size: 10px;
  opacity: 0.5;
}

.truncate {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
