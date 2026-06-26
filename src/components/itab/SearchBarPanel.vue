<script setup lang="ts">
import { useSettingsBindings } from '../../composables/useSettingsBindings'
import { useItabStore } from '../../stores/itab'
import SettingsSwitch from './SettingsSwitch.vue'

const itabStore = useItabStore()
const {
  showSearch,
  searchHeight,
  searchRadius,
  searchOpacity,
  searchHistory,
  autoTranslate,
  searchSuggestion,
} = useSettingsBindings()
</script>

<template>
  <div class="settings-group-stack">
    <div class="settings-card p-5 flex flex-col gap-6">
      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px] text-gray-800">显示搜索栏</span>
        <SettingsSwitch v-model="showSearch" />
      </div>

      <div class="card-inner-divider"></div>

      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">搜索栏高度</span>
          <span class="slider-val">{{ searchHeight }} px</span>
        </div>
        <input
          v-model.number="searchHeight"
          type="range"
          min="30"
          max="80"
          class="settings-range-slider"
        />
      </div>

      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">搜索栏圆角</span>
          <span class="slider-val">{{ searchRadius }} px</span>
        </div>
        <input
          v-model.number="searchRadius"
          type="range"
          min="0"
          max="40"
          class="settings-range-slider"
        />
      </div>

      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">搜索栏透明度</span>
          <span class="slider-val">{{ parseFloat(String(searchOpacity)).toFixed(2) }}</span>
        </div>
        <input
          v-model.number="searchOpacity"
          type="range"
          min="0"
          max="1"
          step="0.05"
          class="settings-range-slider"
        />
      </div>

      <div class="card-inner-divider"></div>

      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px] text-gray-800">搜索历史</span>
        <SettingsSwitch v-model="searchHistory" />
      </div>

      <div class="card-inner-divider"></div>

      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px] text-gray-800">关闭翻译</span>
        <SettingsSwitch v-model="autoTranslate" />
      </div>

      <div class="card-inner-divider"></div>

      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px] text-gray-800">开启搜索建议</span>
        <button
          class="bg-blue-500 text-white font-semibold text-xs px-4 py-1.5 rounded-lg hover:bg-blue-600 transition-colors"
          :class="{ 'bg-gray-400 hover:bg-gray-400': searchSuggestion }"
          type="button"
          @click="searchSuggestion = !searchSuggestion"
        >
          {{ searchSuggestion ? '已开启' : '开启' }}
        </button>
      </div>

      <div class="card-inner-divider"></div>

      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px] text-gray-800">默认翻译</span>
        <div class="select-box-mock">
          <span>Select</span>
          <span class="material-symbols-outlined text-[18px] opacity-40">expand_more</span>
        </div>
      </div>
    </div>

    <button
      class="settings-card p-5 flex justify-between items-center text-left hover:bg-gray-50 transition-colors"
      type="button"
      @click="itabStore.resetSearchBarSettings"
    >
      <span class="font-medium text-[14px] text-gray-800">恢复默认布局</span>
      <span class="material-symbols-outlined text-gray-400">restart_alt</span>
    </button>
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

.select-box-mock {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100px;
  height: 28px;
  background: rgba(0, 0, 0, 0.04);
  border: 1px solid rgba(0, 0, 0, 0.03);
  border-radius: 6px;
  padding: 0 10px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.7);
  cursor: pointer;
}
</style>
