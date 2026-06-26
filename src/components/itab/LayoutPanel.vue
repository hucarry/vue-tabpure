<script setup lang="ts">
import type { ItabSettings } from '../../types/itab'
import SettingsSwitch from './SettingsSwitch.vue'

const layoutMode = defineModel<ItabSettings['layoutMode']>('layoutMode', { required: true })
const showQuote = defineModel<boolean>('showQuote', { required: true })
</script>

<template>
  <div class="settings-group-stack">
    <div class="settings-card p-5 flex flex-col gap-6">
      <span class="text-xs text-gray-500 font-semibold text-center mb-1"
        >点击桌面时间也可以快速切换极简模式</span
      >

      <div class="flex gap-2">
        <button
          class="flex-1 flex flex-col items-center gap-3 p-2 rounded-xl border transition-all bg-gray-50/50 min-w-0"
          :class="
            layoutMode === 'widget'
              ? 'border-blue-500 bg-blue-50/20 text-blue-600'
              : 'border-gray-200 text-gray-500 hover:bg-gray-100/30'
          "
          type="button"
          @click="layoutMode = 'widget'"
        >
          <div
            class="w-full h-20 rounded-lg bg-gray-200/50 flex flex-col items-center justify-center gap-1.5 p-2"
          >
            <div class="w-12 h-3 bg-gray-400/30 rounded"></div>
            <div class="grid grid-cols-4 gap-1 w-full mt-1 px-0.5">
              <div v-for="n in 8" :key="n" class="h-3 bg-gray-400/40 rounded-sm"></div>
            </div>
          </div>
          <span
            class="px-4 py-1 text-xs font-semibold rounded-full"
            :class="
              layoutMode === 'widget' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-600'
            "
            >组件</span
          >
        </button>

        <button
          class="flex-1 flex flex-col items-center gap-3 p-2 rounded-xl border transition-all bg-gray-50/50 min-w-0"
          :class="
            layoutMode === 'simple'
              ? 'border-blue-500 bg-blue-50/20 text-blue-600'
              : 'border-gray-200 text-gray-500 hover:bg-gray-100/30'
          "
          type="button"
          @click="layoutMode = 'simple'"
        >
          <div
            class="w-full h-20 rounded-lg bg-gray-200/50 flex flex-col items-center justify-center p-2"
          >
            <div class="w-16 h-4.5 bg-gray-400/40 rounded mb-1.5"></div>
            <div class="w-20 h-0.5 bg-gray-400/30 rounded mt-1"></div>
          </div>
          <span
            class="px-4 py-1 text-xs font-semibold rounded-full"
            :class="
              layoutMode === 'simple' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-600'
            "
            >极简</span
          >
        </button>
      </div>

      <div class="card-inner-divider my-2"></div>

      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px]">底部显示一言</span>
        <SettingsSwitch v-model="showQuote" />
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
</style>
