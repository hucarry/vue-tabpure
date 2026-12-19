<script setup lang="ts">
import { useSettingsBindings } from '../../composables/useSettingsBindings'
import { useItabStore } from '../../stores/itab'

const itabStore = useItabStore()
const {
  iconStyle,
  iconSize,
  iconRadius,
  iconOpacity,
  syncSpacing,
  iconSpacing,
  showIconName,
  iconTextSize,
  iconLabelGap,
  iconNameColor,
  iconUnit,
  iconMaxWidth,
} = useSettingsBindings()

const iconColors = [
  '#ffffff',
  '#22c55e',
  '#06b6d4',
  '#a855f7',
  '#eab308',
  '#f97316',
  '#ef4444',
  'linear-gradient(135deg, #f43f5e, #10b981)',
]
</script>

<template>
  <div class="settings-group-stack icon-settings-panel">
    <div class="settings-card p-5 flex flex-col gap-6">
      <div class="flex gap-4">
        <button
          class="icon-layout-option flex-1 flex items-center justify-center gap-2 p-2 rounded-xl border"
          :class="{ active: iconStyle === 'default' }"
          type="button"
          @click="iconStyle = 'default'"
        >
          <div class="preview-box rounded-xl">
            <span class="material-symbols-outlined">widgets</span>
          </div>
          <span class="text-xs font-semibold">默认</span>
        </button>
        <button
          class="icon-layout-option flex-1 flex items-center justify-center gap-2 p-2 rounded-xl border"
          :class="{ active: iconStyle === 'circle' }"
          type="button"
          @click="iconStyle = 'circle'"
        >
          <div class="preview-box rounded-full">
            <span class="material-symbols-outlined">widgets</span>
          </div>
          <span class="text-xs font-semibold">圆形</span>
        </button>
      </div>

      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">图标大小</span>
          <span class="slider-val">{{ iconSize }} px</span>
        </div>
        <input v-model="iconSize" type="range" min="40" max="96" class="settings-range-slider" />
      </div>

      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">图标圆角</span>
          <span class="slider-val">{{ iconRadius }} px</span>
        </div>
        <input v-model="iconRadius" type="range" min="0" max="48" class="settings-range-slider" />
      </div>

      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">不透明度</span>
          <span class="slider-val">{{ Number(iconOpacity).toFixed(2) }}</span>
        </div>
        <input
          v-model="iconOpacity"
          type="range"
          min="0.1"
          max="1"
          step="0.05"
          class="settings-range-slider"
        />
      </div>
    </div>

    <div class="settings-card p-5 flex flex-col gap-6">
      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px]">间距</span>
        <label class="switch-toggle">
          <input v-model="syncSpacing" type="checkbox" />
          <span class="switch-slider"></span>
        </label>
      </div>
      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">图标间距</span>
          <span class="slider-val">{{ iconSpacing }} px</span>
        </div>
        <input v-model="iconSpacing" type="range" min="10" max="64" class="settings-range-slider" />
      </div>
    </div>

    <div class="settings-card p-5 flex flex-col gap-6">
      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px]">图标名称</span>
        <label class="switch-toggle">
          <input v-model="showIconName" type="checkbox" />
          <span class="switch-slider"></span>
        </label>
      </div>
      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">文字大小</span>
          <span class="slider-val">{{ iconTextSize }} px</span>
        </div>
        <input
          v-model="iconTextSize"
          type="range"
          min="10"
          max="24"
          class="settings-range-slider"
        />
      </div>
      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">标签间距</span>
          <span class="slider-val">{{ iconLabelGap }} px</span>
        </div>
        <input v-model="iconLabelGap" type="range" min="0" max="24" class="settings-range-slider" />
      </div>
      <div class="flex flex-col gap-2">
        <span class="text-xs text-gray-500 font-medium">名称颜色</span>
        <div class="color-palette-horizontal">
          <button
            v-for="c in iconColors"
            :key="c"
            class="color-swatch-item"
            type="button"
            :style="{ background: c }"
            @click="iconNameColor = c"
          >
            <span v-if="iconNameColor === c" class="material-symbols-outlined">done</span>
          </button>
        </div>
      </div>
    </div>

    <div class="settings-card p-5 flex flex-col gap-6">
      <span class="font-medium text-[14px]">图标最大宽度</span>
      <div class="flex items-center justify-between">
        <span class="text-xs text-gray-500">单位</span>
        <div class="toggle-unit-bar">
          <button
            class="unit-btn"
            :class="{ active: iconUnit === 'px' }"
            type="button"
            @click="iconUnit = 'px'"
          >
            px
          </button>
          <button
            class="unit-btn"
            :class="{ active: iconUnit === '%' }"
            type="button"
            @click="iconUnit = '%'"
          >
            %
          </button>
        </div>
      </div>
      <input
        v-model="iconMaxWidth"
        type="range"
        :min="iconUnit === '%' ? 50 : 600"
        :max="iconUnit === '%' ? 100 : 2400"
        :step="iconUnit === '%' ? 5 : 50"
        class="settings-range-slider"
      />
      <span class="text-xs text-gray-500">{{ iconMaxWidth }} {{ iconUnit }}</span>
    </div>

    <button class="settings-card reset-card" type="button" @click="itabStore.resetIconSettings">
      重置图标布局
    </button>
  </div>
</template>

<style scoped>
.settings-group-stack {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 12px;
}

.settings-card {
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
  color: #1f2937;
}

.preview-box {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  background: rgba(59, 130, 246, 0.1);
  color: #2563eb;
}

.icon-layout-option {
  border-color: rgba(0, 0, 0, 0.05);
  background: rgba(0, 0, 0, 0.02);
  color: #4b5563;
  cursor: pointer;
  transition: all 180ms;
}

.icon-layout-option.active {
  border-color: #3b82f6;
  background: rgba(59, 130, 246, 0.08);
  color: #3b82f6;
}

.slider-row-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.slider-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 500;
}

.slider-title {
  color: rgba(31, 41, 55, 0.85);
}

.slider-val {
  color: rgba(31, 41, 55, 0.5);
}

.settings-range-slider {
  width: 100%;
  height: 4px;
}

.switch-toggle {
  position: relative;
  display: inline-block;
  width: 40px;
  height: 22px;
}

.switch-toggle input {
  width: 0;
  height: 0;
  opacity: 0;
}

.switch-slider {
  position: absolute;
  inset: 0;
  border-radius: 22px;
  background: rgba(0, 0, 0, 0.08);
  cursor: pointer;
  transition: 0.2s;
}

.switch-slider::before {
  position: absolute;
  bottom: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
  content: '';
  transition: 0.2s;
}

input:checked + .switch-slider {
  background: #3b82f6;
}

input:checked + .switch-slider::before {
  transform: translateX(18px);
}

.color-palette-horizontal {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.color-swatch-item {
  display: grid;
  width: 22px;
  height: 22px;
  place-items: center;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 50%;
  cursor: pointer;
}

.color-swatch-item .material-symbols-outlined {
  color: white;
  font-size: 14px;
}

.toggle-unit-bar {
  display: flex;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.05);
  padding: 2px;
}

.unit-btn {
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: rgba(0, 0, 0, 0.5);
  cursor: pointer;
  font-size: 10px;
  font-weight: 600;
  padding: 3px 10px;
}

.unit-btn.active {
  background: #fff;
  color: #111827;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.reset-card {
  border: 0;
  color: #ef4444;
  cursor: pointer;
  font-weight: 700;
  padding: 18px;
}
</style>
