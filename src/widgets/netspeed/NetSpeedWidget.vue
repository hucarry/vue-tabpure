<script setup lang="ts">
import { ref, computed } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useWidgetStorage } from '../../composables/useWidgetStorage'
import { defaultSettings, type UserSettings } from './types'
import { useNetworkEngine } from './composables/useNetworkEngine'
import NetSpeedDrawer from './components/NetSpeedDrawer.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const settings = useWidgetStorage<UserSettings>('itab:netspeed:settings', defaultSettings, {
  widgetId: props.widgetId,
  debounce: 300,
})

const {
  downloadSpeed,
  uploadSpeed,
  latency,
  jitter,
  isTesting,
  testProgress,
  isRefreshing,
  history,
  nodes,
  diagnostics,
  speedDisplay,
  uploadDisplay,
  speedQuality,
  speedQualityText,
  connectionType,
  getLatencyClass,
  testAllNodes,
  runDiagnostics,
  startSpeedTest,
} = useNetworkEngine(settings)

const showDetailDrawer = ref(false)

function onWidgetClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  if (
    target.closest('.action-btn') ||
    target.closest('.no-trigger') ||
    target.closest('button') ||
    target.closest('input') ||
    target.closest('select')
  ) {
    return
  }
  showDetailDrawer.value = true
  runDiagnostics()
  testAllNodes()
}

const currentThemeClass = computed(() => `theme-${settings.value.theme}`)
</script>

<template>
  <WidgetShell
    :layout-size="layoutSize"
    title="网速诊断"
    :class="[currentThemeClass]"
    @dblclick="onWidgetClick"
  >
    <article class="netspeed-widget" :class="[`netspeed-widget-${layoutSize}`]">
      <WidgetLayout :layout-size="layoutSize">
        <!-- ================= 1x1 Layout ================= -->
        <template #1x1>
          <div class="layout-body-1x1">
            <span class="material-symbols-outlined metric-main-icon">speed</span>
            <div class="minimal-speed-wrap">
              <span class="val">{{ speedDisplay }}</span>
              <span class="unit">{{ settings.unit }}</span>
            </div>
            <span class="indicator-dot" :class="speedQuality"></span>
          </div>
        </template>

        <!-- ================= 1x2 Layout ================= -->
        <template #1x2>
          <div class="layout-body-1x2">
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
        </template>

        <!-- ================= 2x1 Layout ================= -->
        <template #2x1>
          <div class="layout-body-2x1">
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
        </template>

        <!-- ================= 2x2 Layout ================= -->
        <template #2x2>
          <div class="layout-body-2x2">
            <header class="widget-header no-trigger">
              <span class="title">网络测速</span>
              <button
                class="action-btn test-trigger"
                :disabled="isTesting"
                type="button"
                @click.stop="startSpeedTest"
              >
                <span class="material-symbols-outlined" :class="{ spinning: isTesting }">
                  {{ isTesting ? 'sync' : 'play_arrow' }}
                </span>
                <span>{{ isTesting ? '测速中...' : '开始测速' }}</span>
              </button>
            </header>

            <div class="gauge-container">
              <svg viewBox="0 0 100 100" class="gauge-svg">
                <path
                  d="M 15 80 A 45 45 0 1 1 85 80"
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  stroke-width="7"
                  stroke-linecap="round"
                />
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
                <span class="val-mono text-glow"
                  >{{ latency }}<span class="unit-small">ms</span></span
                >
              </div>
            </footer>
          </div>
        </template>

        <!-- ================= 2x4 Layout ================= -->
        <template #2x4>
          <div class="layout-body-2x4">
            <div class="pane-left">
              <header class="widget-header no-trigger">
                <span class="title">网络核心诊断</span>
                <button
                  class="action-btn test-trigger"
                  :disabled="isTesting"
                  type="button"
                  @click.stop="startSpeedTest"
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

            <div class="pane-right no-trigger">
              <div class="quick-header">
                <span>核心网站时延</span>
                <button
                  class="icon-action-btn"
                  type="button"
                  title="重新测试延迟"
                  @click.stop="testAllNodes"
                >
                  <span class="material-symbols-outlined" style="font-size: 13px">refresh</span>
                </button>
              </div>

              <div class="mini-node-grid">
                <div v-for="node in nodes.slice(0, 4)" :key="node.id" class="node-badge">
                  <span class="node-dot" :class="getLatencyClass(node.latency)"></span>
                  <span class="node-name">{{ node.label }}</span>
                  <span class="node-ms">{{
                    node.latency !== null ? `${node.latency}ms` : '--'
                  }}</span>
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
        </template>
      </WidgetLayout>
    </article>

    <!-- Side Diagnostic & Detail Drawer -->
    <NetSpeedDrawer
      v-if="showDetailDrawer"
      v-model:show="showDetailDrawer"
      :settings="settings"
      :download-speed="downloadSpeed"
      :upload-speed="uploadSpeed"
      :latency="latency"
      :jitter="jitter"
      :is-testing="isTesting"
      :test-progress="testProgress"
      :is-refreshing="isRefreshing"
      :speed-display="speedDisplay"
      :upload-display="uploadDisplay"
      :speed-quality="speedQuality"
      :speed-quality-text="speedQualityText"
      :connection-type="connectionType"
      :nodes="nodes"
      :diagnostics="diagnostics"
      :get-latency-class="getLatencyClass"
      @start-speed-test="startSpeedTest"
      @test-all-nodes="testAllNodes"
      @run-diagnostics="runDiagnostics"
    />
  </WidgetShell>
</template>

<style scoped>
:root,
.theme-blue {
  --primary-glow: #38bdf8;
  --accent-color: #0284c7;
  --bg-gradient: linear-gradient(135deg, #0b1329 0%, #1e293b 100%);
}
.theme-cyberpunk {
  --primary-glow: #f43f5e;
  --accent-color: #e11d48;
  --bg-gradient: linear-gradient(135deg, #180518 0%, #2b082b 100%);
}
.theme-green {
  --primary-glow: #10b981;
  --accent-color: #059669;
  --bg-gradient: linear-gradient(135deg, #022c22 0%, #064e3b 100%);
}
.theme-purple {
  --primary-glow: #a855f7;
  --accent-color: #7c3aed;
  --bg-gradient: linear-gradient(135deg, #1e1035 0%, #3b0764 100%);
}

.netspeed-widget {
  width: 100%;
  height: 100%;
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  box-sizing: border-box;
  background: var(--bg-gradient);
  color: #ffffff;
  padding: 16px;
  justify-content: space-between;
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
  opacity: 0.6;
}
.digits {
  display: flex;
  align-items: baseline;
}
.digits .val {
  font-size: 16px;
  font-weight: 800;
  font-family: 'Consolas', monospace;
}
.digits .unit {
  font-size: 9px;
  opacity: 0.6;
  margin-left: 2px;
}
.horiz-divider {
  height: 1px;
  width: 100%;
  background: rgba(255, 255, 255, 0.08);
}
.bottom-ping {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10px;
  opacity: 0.7;
}
.pulse-light {
  width: 6px;
  height: 6px;
  border-radius: 50%;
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
  align-items: center;
  justify-content: space-between;
}
.widget-header .title {
  font-size: 12px;
  font-weight: 700;
  opacity: 0.8;
}
.action-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 99px;
  padding: 3px 8px;
  color: #fff;
  font-size: 10px;
  cursor: pointer;
  transition: all 0.2s;
}
.action-btn:hover {
  background: var(--primary-glow);
}
.action-btn .material-symbols-outlined {
  font-size: 12px !important;
}
.gauge-container {
  position: relative;
  width: 100px;
  height: 60px;
  margin: 0 auto;
}
.gauge-svg {
  width: 100%;
  height: 100%;
}
.gauge-fill {
  transition: stroke-dashoffset 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.gauge-readout {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: baseline;
  justify-content: center;
}
.readout-val {
  font-size: 20px;
  font-weight: 900;
  font-family: 'Consolas', monospace;
  color: var(--primary-glow);
}
.readout-unit {
  font-size: 10px;
  opacity: 0.6;
  margin-left: 2px;
}
.widget-footer-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  background: rgba(0, 0, 0, 0.15);
  border-radius: 8px;
  padding: 4px 8px;
}
.footer-stat {
  display: flex;
  flex-direction: column;
}
.footer-stat .label {
  font-size: 8px;
  opacity: 0.5;
}
.footer-stat .val-mono {
  font-size: 11px;
  font-family: 'Consolas', monospace;
  font-weight: 700;
}
.unit-small {
  font-size: 8px;
  opacity: 0.6;
}
.text-glow {
  color: var(--primary-glow);
}

/* ================= 2x4 CSS ================= */
.layout-body-2x4 {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 16px;
  height: 100%;
  width: 100%;
}
.pane-left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding-right: 12px;
}
.dashboard-gauge-box {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 4px 0;
}
.speed-dial-mini {
  display: flex;
  align-items: baseline;
  justify-content: center;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 12px;
  padding: 8px 12px;
}
.dial-val {
  font-size: 26px;
  font-weight: 900;
  font-family: 'Consolas', monospace;
  color: var(--primary-glow);
}
.dial-unit {
  font-size: 10px;
  margin-left: 2px;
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

.spinning {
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
</style>
