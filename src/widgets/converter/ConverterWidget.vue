<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import ConverterModal from './components/ConverterModal.vue'
import { quickToolsPage0, quickToolsPage1 } from './converters/tools'
import { evaluateExpression } from './converters/calculator'

defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const showDetailPanel = ref(false)
const activeTab = ref('calculator')
const pageIndex = ref(0)

// Quick calculator for 2x4
const calcExpression = ref('')
const calcResult = ref('0')

function handleCalcInput(char: string) {
  if (calcResult.value === '错误') {
    calcExpression.value = ''
    calcResult.value = '0'
  }

  if (char === 'AC') {
    calcExpression.value = ''
    calcResult.value = '0'
  } else if (char === 'DEL') {
    calcExpression.value = calcExpression.value.slice(0, -1)
  } else if (char === '=') {
    calcResult.value = evaluateExpression(calcExpression.value)
  } else {
    calcExpression.value += char
  }
}

function openTool(toolId: string) {
  activeTab.value = toolId
  showDetailPanel.value = true
}

function onWidgetClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  if (
    target.closest('button') ||
    target.closest('input') ||
    target.closest('select') ||
    target.closest('textarea')
  ) {
    return
  }
  showDetailPanel.value = true
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" title="换算器" @dblclick="onWidgetClick">
    <article class="converter-widget" :class="[`converter-widget-${layoutSize}`]">
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 Minimal Layout -->
        <template #1x1>
          <div
            class="layout-body-1x1"
            role="button"
            tabindex="0"
            aria-label="打开计算器"
            @click.stop="openTool('calculator')"
            @keydown.enter.stop.prevent="openTool('calculator')"
            @keydown.space.stop.prevent="openTool('calculator')"
          >
            <div class="icon-glow-badge">
              <span class="material-symbols-outlined main-calc-icon">calculate</span>
            </div>
            <div class="calc-symbols-pill">
              <span>+</span>
              <span>−</span>
              <span>×</span>
              <span>÷</span>
            </div>
          </div>
        </template>

        <!-- 1x2 Horizontal Layout -->
        <template #1x2>
          <div class="layout-body-1x2">
            <div
              class="tile-brand-badge"
              role="button"
              tabindex="0"
              aria-label="打开换算器详情"
              @click.stop="showDetailPanel = true"
              @keydown.enter.stop.prevent="showDetailPanel = true"
              @keydown.space.stop.prevent="showDetailPanel = true"
            >
              <div class="mini-brand-icon">
                <span class="material-symbols-outlined">calculate</span>
              </div>
              <div class="brand-text-col">
                <span class="brand-title">换算器</span>
                <span class="brand-sub">快捷工具</span>
              </div>
            </div>
            <div class="tile-buttons-row">
              <button
                class="converter-glass-pill"
                type="button"
                @click.stop="openTool('calculator')"
              >
                <span class="mini-icon-circle bg-sky">
                  <span class="material-symbols-outlined">calculate</span>
                </span>
                <span>计算器</span>
              </button>
              <button
                class="converter-glass-pill"
                type="button"
                @click.stop="openTool('length')"
              >
                <span class="mini-icon-circle bg-purple">
                  <span class="material-symbols-outlined">straighten</span>
                </span>
                <span>长度</span>
              </button>
            </div>
          </div>
        </template>

        <!-- 2x1 Vertical Layout -->
        <template #2x1>
          <div class="layout-body-2x1">
            <header class="widget-2x1-top">
              <div class="mini-brand-icon">
                <span class="material-symbols-outlined">calculate</span>
              </div>
              <span class="brand-title-2x1">全能换算</span>
            </header>
            <div class="grid-body-2x1">
              <button
                class="converter-v-pill"
                type="button"
                @click.stop="openTool('calculator')"
              >
                <span class="pill-badge bg-sky">
                  <span class="material-symbols-outlined">calculate</span>
                </span>
                <span class="pill-name">计算器</span>
              </button>
              <button
                class="converter-v-pill"
                type="button"
                @click.stop="openTool('length')"
              >
                <span class="pill-badge bg-purple">
                  <span class="material-symbols-outlined">straighten</span>
                </span>
                <span class="pill-name">单位换算</span>
              </button>
              <button
                class="converter-v-pill"
                type="button"
                @click.stop="openTool('exchange')"
              >
                <span class="pill-badge bg-pink">
                  <span class="material-symbols-outlined">currency_exchange</span>
                </span>
                <span class="pill-name">货币汇率</span>
              </button>
            </div>
          </div>
        </template>

        <!-- 2x2 Standard Grid Layout -->
        <template #2x2>
          <div class="layout-body-2x2">
            <header class="widget-header-row">
              <div class="header-left">
                <span class="material-symbols-outlined header-icon">calculate</span>
                <h3>{{ pageIndex === 0 ? '常用工具' : '金融与健康' }}</h3>
              </div>
              <div class="page-switcher-tabs">
                <button
                  class="page-dot"
                  :class="{ active: pageIndex === 0 }"
                  type="button"
                  aria-label="常用工具"
                  @click.stop="pageIndex = 0"
                ></button>
                <button
                  class="page-dot"
                  :class="{ active: pageIndex === 1 }"
                  type="button"
                  aria-label="更多工具"
                  @click.stop="pageIndex = 1"
                ></button>
              </div>
            </header>

            <!-- Page 1 Grid -->
            <div v-if="pageIndex === 0" class="shortcut-grid">
              <button
                v-for="tool in quickToolsPage0"
                :key="tool.id"
                class="converter-tool-card"
                type="button"
                @click.stop="openTool(tool.id)"
              >
                <div class="tool-icon-wrapper" :style="{ background: tool.gradient }">
                  <span class="material-symbols-outlined">{{ tool.icon }}</span>
                </div>
                <span class="tool-title">{{ tool.name }}</span>
              </button>
            </div>

            <!-- Page 2 Grid -->
            <div v-else class="shortcut-grid">
              <button
                v-for="tool in quickToolsPage1"
                :key="tool.id"
                class="converter-tool-card"
                type="button"
                @click.stop="openTool(tool.id)"
              >
                <div class="tool-icon-wrapper" :style="{ background: tool.gradient }">
                  <span class="material-symbols-outlined">{{ tool.icon }}</span>
                </div>
                <span class="tool-title">{{ tool.name }}</span>
              </button>
            </div>
          </div>
        </template>

        <!-- 2x4 Wide Grid Layout -->
        <template #2x4>
          <div class="layout-2x4-split">
            <!-- Left: 6 Clean Tool Cards -->
            <div class="left-tools-section">
              <div class="left-tools-grid">
                <button
                  v-for="tool in [
                    ...quickToolsPage0,
                    quickToolsPage1[0]!,
                    quickToolsPage1[2]!,
                  ]"
                  :key="tool.id"
                  class="wide-tool-btn"
                  type="button"
                  @click.stop="openTool(tool.id)"
                >
                  <div class="wide-icon-box" :style="{ background: tool.gradient }">
                    <span class="material-symbols-outlined">{{ tool.icon }}</span>
                  </div>
                  <span class="wide-tool-label">{{ tool.name }}</span>
                </button>
              </div>
            </div>

            <!-- Right: Mini Quick Calculator panel -->
            <div class="right-quick-calc">
              <div class="quick-calc-screen">
                <div class="quick-calc-expr">{{ calcExpression || '0' }}</div>
                <div class="quick-calc-val">{{ calcResult }}</div>
              </div>
              <div class="quick-calc-keypad">
                <button type="button" class="btn-ctrl" @click.stop="handleCalcInput('AC')">AC</button>
                <button type="button" class="btn-ctrl" @click.stop="handleCalcInput('DEL')">DEL</button>
                <button type="button" class="btn-op" @click.stop="handleCalcInput('÷')">÷</button>
                <button type="button" class="btn-op" @click.stop="handleCalcInput('×')">×</button>

                <button type="button" class="btn-num" @click.stop="handleCalcInput('7')">7</button>
                <button type="button" class="btn-num" @click.stop="handleCalcInput('8')">8</button>
                <button type="button" class="btn-num" @click.stop="handleCalcInput('9')">9</button>
                <button type="button" class="btn-op" @click.stop="handleCalcInput('-')">−</button>

                <button type="button" class="btn-num" @click.stop="handleCalcInput('4')">4</button>
                <button type="button" class="btn-num" @click.stop="handleCalcInput('5')">5</button>
                <button type="button" class="btn-num" @click.stop="handleCalcInput('6')">6</button>
                <button type="button" class="btn-op" @click.stop="handleCalcInput('+')">+</button>

                <button type="button" class="btn-num" @click.stop="handleCalcInput('1')">1</button>
                <button type="button" class="btn-num" @click.stop="handleCalcInput('2')">2</button>
                <button type="button" class="btn-num" @click.stop="handleCalcInput('3')">3</button>
                <button type="button" class="btn-eq" @click.stop="handleCalcInput('=')">=</button>
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- Detail Tools Modal Panel -->
    <ConverterModal
      v-if="showDetailPanel"
      v-model:show="showDetailPanel"
      :initial-tab="activeTab"
    />
  </WidgetShell>
</template>

<style scoped>
.converter-widget {
  width: 100%;
  height: 100%;
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  background: rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.12);
  color: #ffffff;
  padding: 12px;
  border-radius: 16px;
  user-select: none;
}

/* 1x1 Minimal Styles */
.layout-body-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 8px;
  cursor: pointer;
}
.icon-glow-badge {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: linear-gradient(135deg, #0ea5e9 0%, #3b82f6 50%, #6366f1 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 14px rgba(59, 130, 246, 0.4);
  transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.layout-body-1x1:hover .icon-glow-badge {
  transform: scale(1.08);
}
.main-calc-icon {
  font-size: 26px !important;
  color: #ffffff;
}
.calc-symbols-pill {
  display: flex;
  gap: 4px;
  font-size: 11px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.15);
  padding: 2px 8px;
  border-radius: 99px;
  letter-spacing: 1px;
}

/* 1x2 Horizontal Styles */
.layout-body-1x2 {
  display: flex;
  align-items: center;
  height: 100%;
  gap: 10px;
  padding: 0 4px;
}
.tile-brand-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 10px;
  transition: background 0.2s;
  flex-shrink: 0;
}
.tile-brand-badge:hover {
  background: rgba(255, 255, 255, 0.1);
}
.mini-brand-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}
.mini-brand-icon .material-symbols-outlined {
  font-size: 20px !important;
}
.brand-text-col {
  display: flex;
  flex-direction: column;
}
.brand-title {
  font-size: 12px;
  font-weight: 700;
  color: #ffffff;
  line-height: 1.2;
}
.brand-sub {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.7);
  line-height: 1.2;
}
.tile-buttons-row {
  display: flex;
  flex: 1;
  gap: 8px;
}
.converter-glass-pill {
  flex: 1;
  height: 38px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  padding: 0 10px;
}
.converter-glass-pill:hover {
  background: rgba(255, 255, 255, 0.22);
  transform: translateY(-1px);
}
.mini-icon-circle {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}
.mini-icon-circle .material-symbols-outlined {
  font-size: 14px !important;
}

/* 2x1 Vertical Styles */
.layout-body-2x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 6px 4px;
}
.widget-2x1-top {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}
.brand-title-2x1 {
  font-size: 13px;
  font-weight: 700;
  color: #ffffff;
}
.grid-body-2x1 {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  justify-content: space-around;
  margin-top: 6px;
}
.converter-v-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  padding: 6px 10px;
  color: #ffffff;
  cursor: pointer;
  transition: all 0.2s;
}
.converter-v-pill:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateX(2px);
}
.pill-badge {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}
.pill-badge .material-symbols-outlined {
  font-size: 16px !important;
}
.pill-name {
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

/* 2x2 Standard Styles */
.layout-body-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 8px;
}
.widget-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  padding-bottom: 6px;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 6px;
}
.header-icon {
  font-size: 18px !important;
  color: #38bdf8;
}
.widget-header-row h3 {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  color: #ffffff;
}
.page-switcher-tabs {
  display: flex;
  gap: 6px;
  align-items: center;
}
.page-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  border: 0;
  cursor: pointer;
  padding: 0;
  transition: all 0.2s;
}
.page-dot.active {
  width: 18px;
  border-radius: 99px;
  background: #38bdf8;
}
.shortcut-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-template-rows: repeat(2, 1fr);
  gap: 8px;
  flex: 1;
}
.converter-tool-card {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #ffffff;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  padding: 8px 4px;
}
.converter-tool-card:hover {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.3);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}
.tool-icon-wrapper {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}
.tool-icon-wrapper .material-symbols-outlined {
  font-size: 22px !important;
}
.tool-title {
  font-size: 12px;
  font-weight: 600;
  color: #ffffff;
}

/* 2x4 Wide Layout Styles */
.layout-2x4-split {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  height: 100%;
  gap: 12px;
}
.left-tools-section {
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.left-tools-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(2, 1fr);
  gap: 8px;
  height: 100%;
}
.wide-tool-btn {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #ffffff;
  cursor: pointer;
  transition: all 0.2s;
  padding: 6px 4px;
}
.wide-tool-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}
.wide-icon-box {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}
.wide-icon-box .material-symbols-outlined {
  font-size: 18px !important;
}
.wide-tool-label {
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

/* Mini Calculator Section */
.right-quick-calc {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 8px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
}
.quick-calc-screen {
  background: rgba(0, 0, 0, 0.35);
  border-radius: 8px;
  padding: 4px 8px;
  text-align: right;
}
.quick-calc-expr {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.6);
  height: 14px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.quick-calc-val {
  font-size: 18px;
  font-weight: 700;
  color: #38bdf8;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  line-height: 1.2;
}
.quick-calc-keypad {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
}
.quick-calc-keypad button {
  height: 24px;
  border-radius: 6px;
  border: 0;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
}
.quick-calc-keypad button:hover {
  filter: brightness(1.2);
}
.quick-calc-keypad button:active {
  transform: scale(0.94);
}

.btn-ctrl {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}
.btn-op {
  background: #0284c7;
  color: #fff;
}
.btn-num {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}
.btn-eq {
  background: #2563eb;
  color: #fff;
}

/* Color Presets */
.bg-sky {
  background: linear-gradient(135deg, #38bdf8 0%, #2563eb 100%);
}
.bg-purple {
  background: linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%);
}
.bg-pink {
  background: linear-gradient(135deg, #f472b6 0%, #db2777 100%);
}
</style>
