<script setup lang="ts">
import type { ItabSettings } from '../../types/itab'
import SettingsSwitch from './SettingsSwitch.vue'

const sidebarPosition = defineModel<ItabSettings['sidebarPosition']>('sidebarPosition', {
  required: true,
})
const sidebarAutoHide = defineModel<boolean>('sidebarAutoHide', { required: true })
const sidebarRememberGroup = defineModel<boolean>('sidebarRememberGroup', { required: true })
const sidebarScrollGroup = defineModel<boolean>('sidebarScrollGroup', { required: true })
const sidebarOpacity = defineModel<number>('sidebarOpacity', { required: true })
const sidebarWidth = defineModel<number>('sidebarWidth', { required: true })
</script>

<template>
  <div class="settings-group-stack">
    <div class="settings-card p-5 flex flex-col gap-6">
      <div class="flex gap-4">
        <button
          class="flex-1 flex flex-col items-center gap-3 p-4 rounded-xl border transition-all bg-gray-50/50"
          :class="
            sidebarPosition === 'left'
              ? 'border-blue-500 bg-blue-50/20 text-blue-600'
              : 'border-gray-200 text-gray-500 hover:bg-gray-100/30'
          "
          type="button"
          @click="sidebarPosition = 'left'"
        >
          <div class="w-full h-20 rounded-lg bg-gray-200/50 flex p-1.5 gap-2.5">
            <div
              class="w-3.5 h-full bg-blue-500/70 rounded-sm flex flex-col gap-1.5 p-1 items-center"
            >
              <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
              <div class="w-1.5 h-1.5 rounded-full bg-white/60"></div>
              <div class="w-1.5 h-1.5 rounded-full bg-white/60"></div>
            </div>
            <div class="flex-1 h-full bg-gray-400/20 rounded-sm"></div>
          </div>
          <span
            class="px-5 py-1 text-xs font-semibold rounded-full"
            :class="
              sidebarPosition === 'left' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-600'
            "
            >左侧</span
          >
        </button>

        <button
          class="flex-1 flex flex-col items-center gap-3 p-4 rounded-xl border transition-all bg-gray-50/50"
          :class="
            sidebarPosition === 'right'
              ? 'border-blue-500 bg-blue-50/20 text-blue-600'
              : 'border-gray-200 text-gray-500 hover:bg-gray-100/30'
          "
          type="button"
          @click="sidebarPosition = 'right'"
        >
          <div class="w-full h-20 rounded-lg bg-gray-200/50 flex p-1.5 gap-2.5">
            <div class="flex-1 h-full bg-gray-400/20 rounded-sm"></div>
            <div
              class="w-3.5 h-full bg-blue-500/70 rounded-sm flex flex-col gap-1.5 p-1 items-center"
            >
              <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
              <div class="w-1.5 h-1.5 rounded-full bg-white/60"></div>
              <div class="w-1.5 h-1.5 rounded-full bg-white/60"></div>
            </div>
          </div>
          <span
            class="px-5 py-1 text-xs font-semibold rounded-full"
            :class="
              sidebarPosition === 'right' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-600'
            "
            >右侧</span
          >
        </button>
      </div>

      <div class="card-inner-divider my-1"></div>

      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px]">自动隐藏</span>
        <SettingsSwitch v-model="sidebarAutoHide" />
      </div>

      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px]">记住上次分组</span>
        <SettingsSwitch v-model="sidebarRememberGroup" />
      </div>

      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px]">鼠标滚轮滚动分组</span>
        <SettingsSwitch v-model="sidebarScrollGroup" />
      </div>

      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">透明度</span>
          <span class="slider-val">{{ parseFloat(String(sidebarOpacity)).toFixed(2) }}</span>
        </div>
        <input
          v-model.number="sidebarOpacity"
          type="range"
          min="0.05"
          max="0.9"
          step="0.05"
          class="settings-range-slider"
        />
      </div>

      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">宽度</span>
          <span class="slider-val">{{ sidebarWidth }} px</span>
        </div>
        <input
          v-model.number="sidebarWidth"
          type="range"
          min="30"
          max="80"
          class="settings-range-slider"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings-group-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.settings-card {
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
  color: #1f2937;
}

.card-inner-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.05);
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
  -webkit-appearance: none;
  width: 100%;
  height: 4px;
  border-radius: 2px;
  background: rgba(0, 0, 0, 0.08);
  outline: none;
}

.settings-range-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #3b82f6;
  cursor: pointer;
  box-shadow: 0 1px 4px rgba(59, 130, 246, 0.3);
}
</style>
