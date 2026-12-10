<script setup lang="ts">
import { computed, ref } from 'vue'
import WidgetDialog from '../../../components/itab/WidgetDialog.vue'
import type { LayoutSize } from '../../../types/itab'
import {
  offworkBgPresets,
  offworkFontColorPresets,
  offworkFontOptions,
  type OffworkConfig,
} from '../types'
import OffworkCardContent from './OffworkCardContent.vue'

const props = defineProps<{
  show: boolean
  config: OffworkConfig
  countdown: { text: string; hours: string; mins: string; secs: string; status: string }
  daysToPayday: number
  daysToFriday: number
  nextHoliday: { name: string; days: number }
  todayIncome: string
  toggleWorkday: (day: number) => void
  setStandardWorkdays: () => void
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
}>()

const previewSizes: LayoutSize[] = ['1x1', '1x2', '2x1', '2x2', '2x4']
const previewIndex = ref(4) // 默认展示 2x4 完整效果
const currentPreviewSize = computed(() => previewSizes[previewIndex.value] ?? '2x4')

const previewBoxStyle = computed(() => {
  const map: Record<LayoutSize, { width: string; height: string; borderRadius: string; transform?: string }> = {
    '1x1': { width: '92px', height: '92px', borderRadius: '20px' },
    '1x2': { width: '216px', height: '92px', borderRadius: '24px' },
    '2x1': { width: '92px', height: '206px', borderRadius: '46px' },
    '2x2': { width: '198px', height: '198px', borderRadius: '28px' },
    '2x4': { width: '430px', height: '196px', borderRadius: '28px', transform: 'scale(0.84)' },
  }
  return map[currentPreviewSize.value]
})

function prevPreview() {
  previewIndex.value = (previewIndex.value - 1 + previewSizes.length) % previewSizes.length
}

function nextPreview() {
  previewIndex.value = (previewIndex.value + 1) % previewSizes.length
}

function adjustIncome(delta: number) {
  props.config.dailyIncome = Math.max(0, props.config.dailyIncome + delta)
}

const isStandardWorkdays = computed(() => {
  const sorted = [...props.config.workdays].sort((a, b) => a - b)
  return sorted.length === 5 && sorted.every((v, i) => v === i + 1)
})

const colonFormatLabel = computed(() => {
  if (props.config.timePrecision === 'h') return '00'
  if (props.config.timePrecision === 'hm') return '00:00'
  return '00:00:00'
})

const chineseFormatLabel = computed(() => {
  if (props.config.timePrecision === 'h') return '00时'
  if (props.config.timePrecision === 'hm') return '00时00分'
  return '00时00分00秒'
})

function close() {
  emit('update:show', false)
}
</script>

<template>
  <WidgetDialog
    :model-value="show"
    size="xl"
    :show-header="false"
    aria-label="下班倒计时设置"
    panel-class="offwork-dialog-panel"
    @update:model-value="emit('update:show', $event)"
  >
    <div class="offwork-modal-grid">
      <!-- 左侧：实时预览 -->
      <aside class="preview-pane">
        <div class="preview-header">
          <span class="preview-title">实时预览</span>
          <span class="preview-underline"></span>
        </div>

        <div class="preview-stage">
          <button
            class="preview-arrow"
            type="button"
            aria-label="上一个尺寸"
            @click="prevPreview"
          >
            <span class="material-symbols-outlined">chevron_left</span>
          </button>

          <div class="preview-card-shadow" :style="previewBoxStyle">
            <OffworkCardContent
              :layout-size="currentPreviewSize"
              :config="config"
              :countdown="countdown"
              :days-to-payday="daysToPayday"
              :days-to-friday="daysToFriday"
              :next-holiday="nextHoliday"
              :today-income="todayIncome"
            />
          </div>

          <button
            class="preview-arrow"
            type="button"
            aria-label="下一个尺寸"
            @click="nextPreview"
          >
            <span class="material-symbols-outlined">chevron_right</span>
          </button>
        </div>

        <div class="preview-dots">
          <button
            v-for="(sz, idx) in previewSizes"
            :key="sz"
            type="button"
            class="preview-dot"
            :class="{ active: idx === previewIndex }"
            :title="sz"
            @click="previewIndex = idx"
          ></button>
        </div>
      </aside>

      <!-- 右侧：设置表单 -->
      <main class="settings-pane">
        <div class="top-actions">
          <button
            class="circle-icon-btn"
            type="button"
            aria-label="关闭弹窗"
            data-dialog-initial-focus
            @click="close"
          >
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <div class="form-scroll">
          <!-- 工作日 -->
          <div class="pill-row">
            <span class="row-label">工作日</span>
            <div class="day-chips">
              <button
                v-for="day in 7"
                :key="day"
                type="button"
                class="chip-btn"
                :class="{ active: config.workdays.includes(day) }"
                @click="toggleWorkday(day)"
              >
                周{{ ['一', '二', '三', '四', '五', '六', '日'][day - 1] }}
              </button>
              <button
                type="button"
                class="chip-btn preset-chip"
                :class="{ active: isStandardWorkdays }"
                @click="setStandardWorkdays"
              >
                工作日
              </button>
            </div>
          </div>

          <!-- 工作时间 -->
          <div class="pill-row">
            <span class="row-label">工作时间</span>
            <div class="time-range-pill">
              <span class="material-symbols-outlined clock-icon">schedule</span>
              <input v-model="config.workTimeStart" type="time" class="time-input" />
              <span class="time-sep">至</span>
              <input v-model="config.workTimeEnd" type="time" class="time-input" />
            </div>
          </div>

          <!-- 显示粒度 -->
          <div class="pill-row">
            <span class="row-label">显示粒度</span>
            <div class="day-chips">
              <button
                type="button"
                class="chip-btn"
                :class="{ active: config.timePrecision === 'h' }"
                @click="config.timePrecision = 'h'"
              >
                仅小时
              </button>
              <button
                type="button"
                class="chip-btn"
                :class="{ active: config.timePrecision === 'hm' }"
                @click="config.timePrecision = 'hm'"
              >
                时分
              </button>
              <button
                type="button"
                class="chip-btn"
                :class="{ active: config.timePrecision === 'hms' }"
                @click="config.timePrecision = 'hms'"
              >
                时分秒
              </button>
            </div>
          </div>

          <!-- 倒计时格式 -->
          <div class="pill-row">
            <span class="row-label">倒计时格式</span>
            <div class="day-chips">
              <button
                type="button"
                class="chip-btn"
                :class="{ active: config.timeFormat === 'colon' }"
                @click="config.timeFormat = 'colon'"
              >
                {{ colonFormatLabel }}
              </button>
              <button
                type="button"
                class="chip-btn"
                :class="{ active: config.timeFormat === 'chinese' }"
                @click="config.timeFormat = 'chinese'"
              >
                {{ chineseFormatLabel }}
              </button>
            </div>
          </div>

          <!-- 背景 -->
          <div class="pill-block">
            <div class="block-head">
              <span class="row-label">背景</span>
              <div class="mode-tabs">
                <button
                  type="button"
                  class="mode-tab"
                  :class="{ active: config.bgType === 'color' }"
                  @click="config.bgType = 'color'"
                >
                  颜色
                </button>
                <button
                  type="button"
                  class="mode-tab"
                  :class="{ active: config.bgType === 'image' }"
                  @click="config.bgType = 'image'"
                >
                  图片
                </button>
              </div>
            </div>
            <div v-if="config.bgType === 'color'" class="swatch-row">
              <button
                v-for="bg in offworkBgPresets"
                :key="bg"
                type="button"
                class="swatch-dot"
                :class="{ active: config.bgColor === bg }"
                :style="{ background: bg }"
                @click="config.bgColor = bg"
              ></button>
              <label class="swatch-picker" title="自定义背景颜色">
                <input v-model="config.bgColor" type="color" class="sr-color-input" />
              </label>
            </div>
            <div v-else class="image-url-row">
              <input
                v-model="config.bgImage"
                type="url"
                class="pill-text-input"
                placeholder="输入背景图片 URL（留空使用纯色）"
              />
            </div>
          </div>

          <!-- 字体颜色 -->
          <div class="pill-row">
            <span class="row-label">字体颜色</span>
            <div class="swatch-row compact">
              <button
                v-for="color in offworkFontColorPresets"
                :key="color"
                type="button"
                class="swatch-dot"
                :class="{ active: config.fontColor === color }"
                :style="{ backgroundColor: color }"
                @click="config.fontColor = color"
              ></button>
              <label class="swatch-picker" title="自定义字体颜色">
                <input v-model="config.fontColor" type="color" class="sr-color-input" />
              </label>
            </div>
          </div>

          <!-- 字体 -->
          <div class="pill-row">
            <span class="row-label">字体</span>
            <select v-model="config.fontFamily" class="pill-select">
              <option v-for="opt in offworkFontOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </div>

          <!-- 显示更多 -->
          <div class="pill-row">
            <span class="row-label">显示更多</span>
            <div class="day-chips">
              <button
                type="button"
                class="chip-btn"
                :class="{ active: config.showPayday }"
                @click="config.showPayday = !config.showPayday"
              >
                发薪日
              </button>
              <button
                type="button"
                class="chip-btn"
                :class="{ active: config.showFriday }"
                @click="config.showFriday = !config.showFriday"
              >
                距离周五
              </button>
              <button
                type="button"
                class="chip-btn"
                :class="{ active: config.showHoliday }"
                @click="config.showHoliday = !config.showHoliday"
              >
                下一个节日
              </button>
              <button
                type="button"
                class="chip-btn"
                :class="{ active: config.showIncome }"
                @click="config.showIncome = !config.showIncome"
              >
                今天收入
              </button>
            </div>
          </div>

          <!-- 发薪日 -->
          <div class="pill-row">
            <span class="row-label">发薪日</span>
            <div class="payday-inline">
              <span>每月</span>
              <select v-model.number="config.payday" class="mini-select">
                <option v-for="d in 31" :key="d" :value="d">{{ d }}</option>
              </select>
              <span>日</span>
            </div>
          </div>

          <!-- 每天的收入 -->
          <div class="pill-row">
            <span class="row-label">每天的收入</span>
            <div class="stepper-pill">
              <button type="button" class="stepper-btn" @click="adjustIncome(-100)">-</button>
              <input v-model.number="config.dailyIncome" type="number" min="0" class="stepper-input" />
              <button type="button" class="stepper-btn" @click="adjustIncome(100)">+</button>
            </div>
          </div>
        </div>

        <button class="done-btn" type="button" @click="close">完成</button>
      </main>
    </div>
  </WidgetDialog>
</template>

<style scoped>
:global(.offwork-dialog-panel) {
  background: #f5f6f8;
  color: #1f2937;
  border: 0;
}

.offwork-modal-grid {
  display: grid;
  grid-template-columns: 0.95fr 1.25fr;
  width: 100%;
  height: 100%;
  flex: 1;
  min-height: 0;
  background: #f5f6f8;
}

/* 左侧预览区 */
.preview-pane {
  background: #ffffff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  gap: 20px;
}

.preview-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.preview-title {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

.preview-underline {
  width: 24px;
  height: 2px;
  border-radius: 2px;
  background: #475569;
}

.preview-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 220px;
  position: relative;
}

.preview-arrow {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 0;
  background: #f1f5f9;
  color: #64748b;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}
.preview-arrow:hover {
  background: #e2e8f0;
  color: #1e293b;
}

.preview-card-shadow {
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.1);
  overflow: hidden;
  transition: all 0.22s ease;
  flex-shrink: 0;
}

.preview-dots {
  display: flex;
  align-items: center;
  gap: 8px;
}

.preview-dot {
  width: 6px;
  height: 6px;
  padding: 0;
  border-radius: 50%;
  border: 0;
  background: #cbd5e1;
  cursor: pointer;
}
.preview-dot.active {
  background: #64748b;
  transform: scale(1.25);
}

/* 右侧表单区 */
.settings-pane {
  padding: 16px 22px 20px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  gap: 12px;
}

.top-actions {
  display: flex;
  justify-content: flex-end;
}

.circle-icon-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 0;
  background: #e2e8f0;
  color: #475569;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.circle-icon-btn:hover {
  background: #cbd5e1;
  color: #0f172a;
}
.circle-icon-btn .material-symbols-outlined {
  font-size: 16px;
}

.form-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 2px;
}

.pill-row,
.pill-block {
  background: #ffffff;
  border-radius: 14px;
  padding: 10px 14px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.pill-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.pill-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.block-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.row-label {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
}

.day-chips {
  display: flex;
  flex-wrap: nowrap;
  gap: 5px;
  justify-content: flex-end;
}

.chip-btn {
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #64748b;
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 11px;
  white-space: nowrap;
  cursor: pointer;
}
.chip-btn.active {
  border-color: #64748b;
  background: #f1f5f9;
  color: #0f172a;
  font-weight: 600;
}

.time-range-pill {
  display: flex;
  align-items: center;
  gap: 6px;
  background: #f1f5f9;
  border-radius: 999px;
  padding: 4px 12px;
}
.clock-icon {
  font-size: 15px;
  color: #94a3b8;
}
.time-input {
  border: 0;
  background: transparent;
  font-size: 12px;
  color: #334155;
  outline: none;
  width: 58px;
  text-align: center;
}
.time-input::-webkit-calendar-picker-indicator {
  display: none;
}
.time-sep {
  font-size: 12px;
  color: #64748b;
}

.mode-tabs {
  display: flex;
  gap: 6px;
}
.mode-tab {
  border: 0;
  background: transparent;
  color: #64748b;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 6px;
  cursor: pointer;
}
.mode-tab.active {
  background: #e2e8f0;
  color: #1e293b;
  font-weight: 600;
}

.swatch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}
.swatch-row.compact {
  justify-content: flex-end;
}

.swatch-dot {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 1px solid #cbd5e1;
  cursor: pointer;
  padding: 0;
}
.swatch-dot.active {
  outline: 2px solid #007aff;
  outline-offset: 2px;
}

.swatch-picker {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: conic-gradient(red, yellow, lime, aqua, blue, magenta, red);
  border: 1px solid rgba(0, 0, 0, 0.12);
  cursor: pointer;
  position: relative;
  overflow: hidden;
}
.sr-color-input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.pill-text-input {
  width: 100%;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12px;
  outline: none;
}

.pill-select {
  flex: 1;
  max-width: 340px;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 12px;
  color: #334155;
  background: #f8fafc;
  outline: none;
}

.payday-inline {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #475569;
}
.mini-select {
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 12px;
  background: #f8fafc;
  outline: none;
}

.stepper-pill {
  display: flex;
  align-items: center;
  background: #f1f5f9;
  border-radius: 999px;
  padding: 2px 6px;
  gap: 4px;
}
.stepper-btn {
  width: 22px;
  height: 22px;
  border: 0;
  background: transparent;
  color: #64748b;
  font-size: 15px;
  cursor: pointer;
}
.stepper-input {
  width: 64px;
  border: 0;
  background: transparent;
  text-align: center;
  font-size: 12px;
  color: #334155;
  outline: none;
  -moz-appearance: textfield;
}
.stepper-input::-webkit-outer-spin-button,
.stepper-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.done-btn {
  width: 100%;
  border: 0;
  border-radius: 999px;
  padding: 10px;
  background: #0084ff;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
}
.done-btn:hover {
  background: #0073e6;
}
</style>
