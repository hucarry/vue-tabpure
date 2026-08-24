<script setup lang="ts">
import { useSettingsBindings } from '../../composables/useSettingsBindings'
import { useWallpaperSettings } from '../../composables/useWallpaperSettings'

const {
  darkMode,
  followSystem,
  themeColor,
  wallpaperMask,
  wallpaperBlur,
  autoWallpaper,
  showWallpaperSwitch,
  wallpaperAuthor,
  wallpaperAuthorUrl,
} = useSettingsBindings()
const {
  wallpaperFileInputRef,
  wallpaperStatus,
  isFetchingWallpaper,
  wallpaperPreviewUrl,
  openWallpaperFilePicker,
  handleWallpaperFileChange,
  fetchOnlineWallpaper,
  downloadWallpaper,
} = useWallpaperSettings()

const themeColors = [
  '#3b82f6',
  '#f59e0b',
  '#ef4444',
  '#10b981',
  '#06b6d4',
  '#8b5cf6',
  '#eab308',
  '#f97316',
  '#dc2626',
]
</script>

<template>
  <div class="settings-group-stack">
    <div class="settings-card p-5 flex flex-col gap-6">
      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px] text-gray-800">深色模式</span>
        <label class="switch-toggle">
          <input v-model="darkMode" type="checkbox" aria-label="深色模式" />
          <span class="switch-slider"></span>
        </label>
      </div>
      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px] text-gray-800">跟随系统</span>
        <label class="switch-toggle">
          <input v-model="followSystem" type="checkbox" aria-label="跟随系统主题" />
          <span class="switch-slider"></span>
        </label>
      </div>
      <div class="card-inner-divider"></div>
      <div class="flex flex-col gap-2">
        <span class="text-xs text-gray-500 font-medium">主题色</span>
        <div class="color-palette-horizontal">
          <button
            v-for="c in themeColors"
            :key="c"
            class="color-swatch-item"
            type="button"
            :style="{ background: c }"
            :aria-label="`选择主题色 ${c}`"
            :aria-pressed="themeColor === c"
            @click="themeColor = c"
          >
            <span v-if="themeColor === c" class="material-symbols-outlined">done</span>
          </button>
        </div>
      </div>
    </div>

    <div class="settings-card p-5 flex flex-col gap-5">
      <span class="font-medium text-[14px] text-gray-800">壁纸</span>
      <div class="wallpaper-preview">
        <img :src="wallpaperPreviewUrl" alt="Wallpaper Preview" />
        <div class="preview-mask"></div>
        <input
          ref="wallpaperFileInputRef"
          type="file"
          accept="image/*"
          class="hidden"
          @change="handleWallpaperFileChange"
        />
        <div class="preview-actions">
          <button type="button" @click="openWallpaperFilePicker">更换壁纸</button>
          <button type="button" :disabled="isFetchingWallpaper" @click="fetchOnlineWallpaper">
            {{ isFetchingWallpaper ? '获取中' : '在线壁纸' }}
          </button>
          <button type="button" @click="downloadWallpaper">下载壁纸</button>
        </div>
      </div>
      <div v-if="wallpaperStatus || wallpaperAuthor" class="text-xs text-gray-400">
        <a
          v-if="wallpaperAuthor && wallpaperAuthorUrl"
          :href="wallpaperAuthorUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="hover:text-blue-500"
        >
          {{ wallpaperStatus || `来自 ${wallpaperAuthor}` }}
        </a>
        <span v-else>{{ wallpaperStatus }}</span>
      </div>
      <div class="card-inner-divider"></div>
      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">遮罩浓度</span>
          <span class="slider-val">{{ (wallpaperMask * 100).toFixed(0) }} %</span>
        </div>
        <input
          v-model="wallpaperMask"
          type="range"
          min="0"
          max="1"
          step="0.05"
          class="settings-range-slider"
        />
      </div>
      <div class="slider-row-item">
        <div class="slider-meta">
          <span class="slider-title">模糊度</span>
          <span class="slider-val">{{ wallpaperBlur }} %</span>
        </div>
        <input
          v-model="wallpaperBlur"
          type="range"
          min="0"
          max="20"
          class="settings-range-slider"
        />
      </div>
      <div class="card-inner-divider"></div>
      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px] text-gray-800">自动壁纸</span>
        <select v-model="autoWallpaper" class="select-control">
          <option value="none">不自动切换</option>
          <option value="daily">每日切换</option>
          <option value="hourly">每小时切换</option>
        </select>
      </div>
      <div class="card-inner-divider"></div>
      <div class="flex justify-between items-center">
        <span class="font-medium text-[14px] text-gray-800">桌面显示壁纸切换按钮</span>
        <label class="switch-toggle">
          <input v-model="showWallpaperSwitch" type="checkbox" aria-label="桌面显示壁纸切换按钮" />
          <span class="switch-slider"></span>
        </label>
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

.card-inner-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.05);
}

.wallpaper-preview {
  position: relative;
  display: flex;
  width: 100%;
  height: 180px;
  flex-direction: column;
  justify-content: flex-end;
  overflow: hidden;
  border: 1px solid rgba(229, 231, 235, 0.8);
  border-radius: 12px;
  background: #0f172a;
  padding: 16px;
}

.wallpaper-preview img,
.preview-mask {
  position: absolute;
  inset: 0;
}

.wallpaper-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-mask {
  background: rgba(0, 0, 0, 0.2);
}

.preview-actions {
  position: relative;
  z-index: 1;
  display: flex;
  gap: 12px;
}

.preview-actions button {
  flex: 1;
  border: 0;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.95);
  color: #1f2937;
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
  padding: 8px;
}

.preview-actions button:disabled {
  cursor: not-allowed;
  opacity: 0.6;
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
