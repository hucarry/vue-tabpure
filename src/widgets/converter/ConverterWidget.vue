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
const pageIndex = ref(0) // For 2x2 layout page switching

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
  } else if (char === '大写') {
    openTool('uppercase')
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
          <div class="layout-body-1x1">
            <span class="material-symbols-outlined widget-icon-large">calculate</span>
            <span class="widget-name-1x1">换算器</span>
          </div>
        </template>

        <!-- 1x2 Horizontal Layout -->
        <template #1x2>
          <div class="tile-title-block">
            <span class="material-symbols-outlined tile-icon">calculate</span>
            <span class="tile-title">换算器</span>
          </div>
          <div class="tile-buttons-row">
            <button class="converter-shortcut-btn-mini" type="button" @click.stop="openTool('calculator')">
              <span class="material-symbols-outlined text-sky-400">calculate</span>
              <span>计算器</span>
            </button>
            <button class="converter-shortcut-btn-mini" type="button" @click.stop="openTool('length')">
              <span class="material-symbols-outlined text-emerald-400">straighten</span>
              <span>长度</span>
            </button>
          </div>
        </template>

        <!-- 2x1 Vertical Layout -->
        <template #2x1>
          <div class="converter-widget-2x1-container">
            <header class="widget-2x1-header">换算器</header>
            <div class="grid-body-2x1">
              <button class="converter-shortcut-btn" type="button" @click.stop="openTool('calculator')">
                <span class="material-symbols-outlined text-sky-400">calculate</span>
                <span>计算器</span>
              </button>
              <button class="converter-shortcut-btn" type="button" @click.stop="openTool('length')">
                <span class="material-symbols-outlined text-emerald-400">straighten</span>
                <span>长度</span>
              </button>
            </div>
          </div>
        </template>

        <!-- 2x2 Standard Grid Layout (Default) -->
        <template #2x2>
          <div class="layout-body-2x2">
            <header class="widget-header-row">
              <button
                class="nav-arrow"
                type="button"
                aria-label="上一页"
                @click.stop="pageIndex = pageIndex === 0 ? 1 : 0"
              >
                <span class="material-symbols-outlined">chevron_left</span>
              </button>
              <h3>换算器</h3>
              <button
                class="nav-arrow"
                type="button"
                aria-label="下一页"
                @click.stop="pageIndex = pageIndex === 0 ? 1 : 0"
              >
                <span class="material-symbols-outlined">chevron_right</span>
              </button>
            </header>

            <!-- Page 1 Grid -->
            <div v-if="pageIndex === 0" class="shortcut-grid">
              <button
                v-for="tool in quickToolsPage0"
                :key="tool.id"
                class="converter-shortcut-btn"
                type="button"
                @click.stop="openTool(tool.id)"
              >
                <span class="material-symbols-outlined icon-color-sky">{{ tool.icon }}</span>
                <span>{{ tool.name }}</span>
              </button>
            </div>

            <!-- Page 2 Grid -->
            <div v-else class="shortcut-grid">
              <button
                v-for="tool in quickToolsPage1"
                :key="tool.id"
                class="converter-shortcut-btn"
                type="button"
                @click.stop="openTool(tool.id)"
              >
                <span class="material-symbols-outlined icon-color-rose">{{ tool.icon }}</span>
                <span>{{ tool.name }}</span>
              </button>
            </div>
          </div>
        </template>

        <!-- 2x4 Wide Grid Layout -->
        <template #2x4>
          <div class="layout-2x4-split">
            <!-- Left: Quick tools grid -->
            <div class="left-tools-grid">
              <button
                v-for="tool in [...quickToolsPage0, ...quickToolsPage1]"
                :key="tool.id"
                class="converter-shortcut-btn"
                type="button"
                @click.stop="openTool(tool.id)"
              >
                <span class="material-symbols-outlined icon-color-sky">{{ tool.icon }}</span>
                <span>{{ tool.name }}</span>
              </button>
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
                <button type="button" class="btn-op" @click.stop="handleCalcInput('-')">-</button>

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
  background: rgba(30, 41, 59, 0.75);
  backdrop-filter: blur(20px);
  color: #ffffff;
  padding: 12px;
}

/* 1x1 size styles */
.layout-body-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.widget-icon-large {
  font-size: 28px !important;
  color: #38bdf8;
}

.widget-name-1x1 {
  font-size: 11px;
  font-weight: 700;
  opacity: 0.8;
}

/* 1x2 size styles */
.converter-widget-1x2 :deep(.widget-layout) {
  padding: 0 !important;
  gap: 8px !important;
}

.tile-title-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-width: 44px;
}

.tile-title-block .tile-icon {
  font-size: 20px !important;
  color: #38bdf8;
}

.tile-title-block .tile-title {
  font-size: 10px;
  font-weight: 700;
  opacity: 0.8;
  white-space: nowrap;
}

.tile-buttons-row {
  display: flex;
  flex: 1;
  gap: 6px;
  align-items: center;
}

.converter-shortcut-btn-mini {
  flex: 1;
  height: 38px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  padding: 0 4px;
  min-width: 0;
}

.converter-shortcut-btn-mini:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.1);
}

.converter-shortcut-btn-mini .material-symbols-outlined {
  font-size: 16px !important;
}

/* 2x1 size styles */
.converter-widget-2x1 {
  padding: 8px 6px !important;
}

.converter-widget-2x1-container {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  width: 100%;
}

.converter-widget-2x1 :deep(.widget-layout) {
  padding: 4px 0 !important;
  gap: 4px !important;
}

.converter-widget-2x1 .converter-shortcut-btn {
  padding: 4px 2px;
  height: 42px;
  border-radius: 8px;
  font-size: 11px;
}

.converter-widget-2x1 .converter-shortcut-btn .material-symbols-outlined {
  font-size: 18px !important;
}

.widget-2x1-header {
  font-size: 12px;
  font-weight: 700;
  text-align: center;
  opacity: 0.7;
  line-height: 1.2;
}

.grid-body-2x1 {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* 2x2 standard grid styles */
.converter-widget-2x2 {
  padding: 10px !important;
}

.converter-widget-2x2 :deep(.widget-layout) {
  padding: 0 !important;
  gap: 8px !important;
}

.converter-widget-2x2 .shortcut-grid {
  gap: 6px !important;
}

.converter-widget-2x2 .converter-shortcut-btn {
  padding: 6px 4px;
  height: 100%;
}

.layout-body-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
}

.widget-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding-bottom: 6px;
  margin-bottom: 6px;
}

.widget-header-row h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.nav-arrow {
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-arrow:hover {
  color: #ffffff;
}

.shortcut-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-template-rows: repeat(2, 1fr);
  gap: 8px;
  flex: 1;
}

.converter-shortcut-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  padding: 8px 4px;
}

.converter-shortcut-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.1);
  transform: translateY(-1px);
}

.converter-shortcut-btn .material-symbols-outlined {
  font-size: 24px;
}

.icon-color-sky {
  color: #38bdf8;
}

.icon-color-rose {
  color: #fb7185;
}

/* 2x4 styles */
.converter-widget-2x4 {
  padding: 8px !important;
}

.converter-widget-2x4 :deep(.widget-layout) {
  padding: 0 !important;
  gap: 0 !important;
}

.converter-widget-2x4 .converter-shortcut-btn {
  padding: 4px 2px;
  border-radius: 8px;
  height: 100%;
}

.converter-widget-2x4 .converter-shortcut-btn .material-symbols-outlined {
  font-size: 20px !important;
}

.converter-widget-2x4 .layout-2x4-split {
  gap: 8px !important;
}

.converter-widget-2x4 .left-tools-grid {
  gap: 4px !important;
}

.converter-widget-2x4 .right-quick-calc {
  padding: 6px !important;
  border-radius: 12px;
  gap: 4px;
}

.converter-widget-2x4 .quick-calc-screen {
  padding: 2px 6px !important;
  border-radius: 8px;
}

.converter-widget-2x4 .quick-calc-expr {
  font-size: 10px !important;
  height: 12px !important;
}

.converter-widget-2x4 .quick-calc-val {
  font-size: 15px !important;
  line-height: 1.2 !important;
}

.converter-widget-2x4 .quick-calc-keypad {
  gap: 3px !important;
}

.converter-widget-2x4 .quick-calc-keypad button {
  height: 20px !important;
  font-size: 10px !important;
  border-radius: 4px !important;
}

.layout-2x4-split {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  height: 100%;
  gap: 12px;
}

.left-tools-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: repeat(2, 1fr);
  gap: 6px;
}

.right-quick-calc {
  background: rgba(15, 23, 42, 0.45);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.04);
  padding: 8px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.quick-calc-screen {
  background: rgba(0, 0, 0, 0.25);
  border-radius: 10px;
  padding: 4px 8px;
  text-align: right;
}

.quick-calc-expr {
  font-size: 11px;
  opacity: 0.6;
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
}

.quick-calc-keypad {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
}

.quick-calc-keypad button {
  height: 28px;
  border-radius: 6px;
  border: 0;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: opacity 0.15s;
}

.quick-calc-keypad button:hover {
  opacity: 0.85;
}

.btn-ctrl {
  background: #475569;
  color: #fff;
}

.btn-op {
  background: #38bdf8;
  color: #fff;
}

.btn-num {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.btn-eq {
  background: #2563eb;
  color: #fff;
  grid-row: span 2;
  height: 100% !important;
}
</style>
