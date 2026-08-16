<script setup lang="ts">
import { ref } from 'vue'
import type { UserSettings, LatencyNode, DiagItem } from '../types'

const props = defineProps<{
  show: boolean
  settings: UserSettings
  downloadSpeed: number
  uploadSpeed: number
  latency: number
  jitter: number
  isTesting: boolean
  testProgress: number
  isRefreshing: boolean
  speedDisplay: string
  uploadDisplay: string
  speedQuality: string
  speedQualityText: string
  connectionType: string
  nodes: LatencyNode[]
  diagnostics: DiagItem[]
  getLatencyClass: (val: number | null) => string
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
  (e: 'start-speed-test'): void
  (e: 'test-all-nodes'): void
  (e: 'run-diagnostics'): void
}>()

const activeTab = ref<'speed' | 'diagnostic' | 'settings'>('speed')
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer-fade">
      <div
        v-if="props.show"
        class="netspeed-drawer-overlay"
        @click.self="emit('update:show', false)"
      >
        <div class="netspeed-drawer-card">
          <!-- Close Button -->
          <button
            class="close-drawer-btn"
            type="button"
            title="关闭"
            @click="emit('update:show', false)"
          >
            <span class="material-symbols-outlined">close</span>
          </button>

          <!-- Tabs -->
          <div class="drawer-nav">
            <button
              class="nav-tab-btn"
              :class="{ active: activeTab === 'speed' }"
              type="button"
              @click="activeTab = 'speed'"
            >
              <span class="material-symbols-outlined">speed</span>
              <span>网速测试</span>
            </button>
            <button
              class="nav-tab-btn"
              :class="{ active: activeTab === 'diagnostic' }"
              type="button"
              @click="activeTab = 'diagnostic'"
            >
              <span class="material-symbols-outlined">network_check</span>
              <span>深度诊断</span>
            </button>
            <button
              class="nav-tab-btn"
              :class="{ active: activeTab === 'settings' }"
              type="button"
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
                  <span class="quality-tag" :class="props.speedQuality">{{
                    props.speedQualityText
                  }}</span>
                  <span class="value-large">{{ props.speedDisplay }}</span>
                  <span class="unit-large">{{ props.settings.unit }}</span>
                </div>

                <div class="speed-grid-specs">
                  <div class="spec-card">
                    <span class="label">下载带宽</span>
                    <span class="val"
                      >{{ props.speedDisplay }}
                      <span class="unit-sub">{{ props.settings.unit }}</span></span
                    >
                  </div>
                  <div class="spec-card">
                    <span class="label">上传带宽</span>
                    <span class="val"
                      >{{ props.uploadDisplay }}
                      <span class="unit-sub">{{ props.settings.unit }}</span></span
                    >
                  </div>
                  <div class="spec-card">
                    <span class="label">Ping 延时</span>
                    <span class="val">{{ props.latency }} <span class="unit-sub">ms</span></span>
                  </div>
                  <div class="spec-card">
                    <span class="label">抖动</span>
                    <span class="val">{{ props.jitter }} <span class="unit-sub">ms</span></span>
                  </div>
                </div>

                <button
                  class="action-btn-large test-run-btn"
                  type="button"
                  :disabled="props.isTesting"
                  @click="emit('start-speed-test')"
                >
                  <span class="material-symbols-outlined" :class="{ spinning: props.isTesting }">
                    {{ props.isTesting ? 'sync' : 'network_check' }}
                  </span>
                  <span>{{
                    props.isTesting ? `测试中 (${props.testProgress}%)` : '启动单次带宽压力测速'
                  }}</span>
                </button>
              </div>

              <div class="section-divider"></div>

              <!-- Site Latency testing -->
              <div class="latency-list-box">
                <div class="box-header">
                  <h3>实时测试各主流站点延迟</h3>
                  <button
                    class="mini-icon-btn"
                    type="button"
                    :disabled="props.isRefreshing"
                    @click="emit('test-all-nodes')"
                  >
                    <span class="material-symbols-outlined">refresh</span>
                  </button>
                </div>
                <div class="latency-rows-container">
                  <div v-for="node in props.nodes" :key="node.id" class="latency-node-row">
                    <span class="node-name">{{ node.label }}</span>
                    <span class="node-address">{{ node.url.split('/')[2] }}</span>
                    <div class="latency-bar-track">
                      <div
                        class="latency-bar-fill"
                        :class="props.getLatencyClass(node.latency)"
                        :style="{ width: `${Math.min(100, (node.latency || 0) / 4)}%` }"
                      ></div>
                    </div>
                    <span class="node-ms-val" :class="props.getLatencyClass(node.latency)">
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
                  <button class="run-diag-btn" type="button" @click="emit('run-diagnostics')">
                    <span>重新诊断</span>
                  </button>
                </header>

                <div class="diag-cards-list">
                  <div v-for="item in props.diagnostics" :key="item.key" class="diag-detail-card">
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
                    <span class="val">{{ props.connectionType }}</span>
                  </div>
                  <div class="env-item">
                    <span class="lbl">本地模拟网关:</span>
                    <span class="val">192.168.1.1</span>
                  </div>
                  <div class="env-item">
                    <span class="lbl">当前刷新步长:</span>
                    <span class="val">{{ props.settings.interval }} ms</span>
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
                      :class="{ active: props.settings.unit === 'MB/s' }"
                      @click="props.settings.unit = 'MB/s'"
                    >
                      MB/s (字节/秒)
                    </button>
                    <button
                      type="button"
                      class="toggle-choice"
                      :class="{ active: props.settings.unit === 'Mbps' }"
                      @click="props.settings.unit = 'Mbps'"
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
                      :class="[{ active: props.settings.theme === t }, `theme-btn-${t}`]"
                      @click="props.settings.theme = t"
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
                  <label>拟合最高带宽 ({{ props.settings.bandwidthLevel }} Mbps)</label>
                  <input
                    v-model.number="props.settings.bandwidthLevel"
                    type="range"
                    min="50"
                    max="1000"
                    step="50"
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
                  <label>监控采样周期 ({{ props.settings.interval / 1000 }}秒)</label>
                  <select
                    v-model.number="props.settings.interval"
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
                    v-model="props.settings.customNodeLabel"
                    type="text"
                    placeholder="例如: 我的博客"
                    class="custom-input"
                  />
                  <input
                    v-model="props.settings.customNodeUrl"
                    type="text"
                    placeholder="例如: https://example.com/favicon.ico"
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
</template>

<style scoped>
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
  color: var(--primary-glow, #38bdf8);
  border-bottom-color: var(--primary-glow, #38bdf8);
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
  color: var(--primary-glow, #38bdf8);
  text-shadow: 0 0 16px var(--primary-glow, #38bdf8);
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
  background: var(--primary-glow, #38bdf8);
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
  box-shadow: 0 4px 12px var(--primary-glow, #38bdf8);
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

.spinning {
  animation: spin 1s linear infinite;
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
  color: var(--primary-glow, #38bdf8);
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
  background: var(--primary-glow, #38bdf8);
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
  background: var(--primary-glow, #38bdf8);
  border-color: var(--primary-glow, #38bdf8);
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
  box-shadow: 0 0 10px var(--primary-glow, #38bdf8);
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
  accent-color: var(--primary-glow, #38bdf8);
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
  border-color: var(--primary-glow, #38bdf8);
}
.margin-top-8 {
  margin-top: 8px;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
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
