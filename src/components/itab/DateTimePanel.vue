<script setup lang="ts">
import { useSettingsBindings } from '../../composables/useSettingsBindings'

const { showTime, timeFields, timeSize, timeFont, timeColor, toggleTimeField } =
  useSettingsBindings()

const timeColors = [
  '#ffffff',
  '#93c5fd',
  '#a5b4fc',
  '#fca5a5',
  '#c084fc',
  '#e879f9',
  '#fef08a',
  '#fef9c3',
  '#bbf7d0',
  'linear-gradient(135deg, #ec4899, #3b82f6)',
]
</script>

<template>
  <div class="settings-group-stack">
    <div class="settings-card p-5 flex flex-col gap-6">
      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px]">显示时间</span>
        <label class="switch-toggle">
          <input v-model="showTime" type="checkbox" />
          <span class="switch-slider"></span>
        </label>
      </div>

      <div class="grid grid-cols-3 gap-3 p-4 bg-gray-50/50 rounded-xl">
        <button
          v-for="field in [
            ['date', '月日'],
            ['week', '周'],
            ['lunar', '农历'],
            ['hour24', '24'],
            ['seconds', '秒'],
            ['bold', '粗体'],
          ]"
          :key="field[0]"
          class="field-button"
          :class="{ active: timeFields.includes(field[0]!) }"
          type="button"
          @click="toggleTimeField(field[0]!)"
        >
          {{ field[1] }}
        </button>
      </div>

      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">大小</span>
          <span class="slider-val">{{ timeSize }} px</span>
        </div>
        <input v-model="timeSize" type="range" min="30" max="150" class="settings-range-slider" />
      </div>

      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px]">字体</span>
        <select v-model="timeFont" class="select-control">
          <option value="system-ui">系统默认</option>
          <option value="serif">宋体/衬线</option>
          <option value="monospace">等宽字体</option>
        </select>
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-xs text-gray-500 font-medium">颜色</span>
        <div class="color-palette-horizontal">
          <button
            v-for="c in timeColors"
            :key="c"
            class="color-swatch-item"
            type="button"
            :style="{ background: c }"
            @click="timeColor = c"
          >
            <span v-if="timeColor === c" class="material-symbols-outlined">done</span>
          </button>
        </div>
      </div>
    </div>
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
  border-radius: 16px;
  background: #fff;
  color: #1f2937;
}

.field-button {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #fff;
  color: #374151;
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
  padding: 10px 12px;
}

.field-button.active {
  border-color: #3b82f6;
  background: rgba(59, 130, 246, 0.08);
  color: #2563eb;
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

.select-control {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #f9fafb;
  color: #374151;
  cursor: pointer;
  font-size: 12px;
  padding: 6px 10px;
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
</style>
