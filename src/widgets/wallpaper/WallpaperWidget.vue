<script setup lang="ts">
import { useWidgetEffect } from '../../composables/useWidgetRuntime'
import { computed, ref, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetDialog from '../../components/itab/WidgetDialog.vue'
import { useItabStore } from '../../stores/itab'
import { solidWallpapers, type WallpaperCategory } from './types'
import {
  isCssWallpaper,
  officialWallpaperItems,
  useWallpaperLibrary,
} from './composables/useWallpaperLibrary'
import WallpaperSidebar from './components/WallpaperSidebar.vue'
import WallpaperGrid from './components/WallpaperGrid.vue'

defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '壁纸库'
const store = useItabStore()
const isDialogOpen = ref(false)
const isSettingsOpen = ref(false)
const activeCategory = ref<WallpaperCategory>('official')

const {
  favorites,
  customItems,
  bingItems,
  isLoadingBing,
  bingError,
  currentWallpaperUrl,
  isCurrentFavorited,
  currentWallpaperItem,
  initLibrary,
  applyWallpaper,
  switchRandomWallpaper,
  toggleFavorite,
  toggleCurrentFavorite,
  addCustomWallpaper,
  removeCustomWallpaper,
  loadBingWallpapers,
  downloadWallpaper,
} = useWallpaperLibrary()

useWidgetEffect(() => {
  void initLibrary()
})

watch(isDialogOpen, (open) => {
  if (open) {
    void initLibrary()
    if (activeCategory.value === 'bing') {
      void loadBingWallpapers()
    }
  }
})

watch(activeCategory, (cat) => {
  if (cat === 'bing') {
    void loadBingWallpapers()
  }
})

const tilePreviewStyle = computed(() => {
  const url = currentWallpaperUrl.value
  if (!url) {
    return {
      background: 'linear-gradient(135deg, #1e3a5f 0%, #0d9488 100%)',
    }
  }
  if (isCssWallpaper(url)) {
    return { background: url }
  }
  return {
    backgroundImage: `url("${url}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }
})

const activeItems = computed(() => {
  switch (activeCategory.value) {
    case 'solid':
      return solidWallpapers
    case 'official':
      return officialWallpaperItems
    case 'bing':
      return bingItems.value
    case 'custom':
      return customItems.value
    case 'favorites':
      return favorites.value
    default:
      return officialWallpaperItems
  }
})

function handleCategoryChange(category: WallpaperCategory) {
  activeCategory.value = category
}

function openWallpaperSettings() {
  isDialogOpen.value = false
  isSettingsOpen.value = true
}

function returnToLibrary() {
  isSettingsOpen.value = false
  isDialogOpen.value = true
}

function handleUploadLocal(file: File) {
  const reader = new FileReader()
  reader.onload = () => {
    const result = String(reader.result || '')
    if (result) {
      void addCustomWallpaper(result, file.name.replace(/\.[^.]+$/, '') || '本地壁纸')
    }
  }
  reader.readAsDataURL(file)
}

function handleToggleDailyBing() {
  store.settings.autoWallpaper = store.settings.autoWallpaper === 'daily' ? 'none' : 'daily'
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @click="isDialogOpen = true">
    <article
      class="wallpaper-widget"
      :class="[`wallpaper-widget-${layoutSize}`]"
      :style="tilePreviewStyle"
    >
      <div class="wallpaper-widget-scrim"></div>

      <template v-if="layoutSize === '1x1'">
        <div class="wp-1x1-inner">
          <span class="material-symbols-outlined wp-1x1-icon">wallpaper</span>
        </div>
      </template>

      <template v-else>
        <div class="wp-tile-header">
          <span class="wp-tile-badge">壁纸库</span>
          <button
            type="button"
            class="wp-tile-fav-btn"
            :class="{ 'is-favorited': isCurrentFavorited }"
            :title="isCurrentFavorited ? '取消收藏当前壁纸' : '收藏当前壁纸'"
            @pointerdown.stop
            @click.stop="toggleCurrentFavorite"
          >
            <span class="material-symbols-outlined">
              {{ isCurrentFavorited ? 'favorite' : 'favorite_border' }}
            </span>
          </button>
        </div>

        <div class="wp-tile-footer">
          <span class="wp-tile-author">{{ currentWallpaperItem.author }}</span>
          <button
            type="button"
            class="wp-tile-switch-btn"
            title="随机切换壁纸"
            @pointerdown.stop
            @click.stop="switchRandomWallpaper"
          >
            <span class="material-symbols-outlined">autorenew</span>
            <span>换一张</span>
          </button>
        </div>
      </template>
    </article>

    <WidgetDialog
      v-model="isDialogOpen"
      size="xl"
      aria-label="壁纸库"
      :show-header="false"
      panel-class="wallpaper-library-dialog"
    >
      <div class="wp-library-shell">
        <WallpaperSidebar
          :active-category="activeCategory"
          :favorites-count="favorites.length"
          :show-settings="isSettingsOpen"
          @update:active-category="handleCategoryChange"
          @toggle-settings="openWallpaperSettings"
        />

        <div class="wp-library-main">
          <header class="wp-library-topbar">
            <span class="wp-library-subtitle"> 点击壁纸即可应用到主页，悬停卡片可收藏或下载 </span>
            <div class="wp-topbar-actions">
              <button
                type="button"
                class="wp-topbar-btn"
                :class="{ 'is-favorited': isCurrentFavorited }"
                :title="isCurrentFavorited ? '取消收藏当前壁纸' : '收藏当前壁纸'"
                @click="toggleCurrentFavorite"
              >
                <span class="material-symbols-outlined">
                  {{ isCurrentFavorited ? 'favorite' : 'favorite_border' }}
                </span>
                <span>{{ isCurrentFavorited ? '已收藏当前' : '收藏当前' }}</span>
              </button>
              <button
                type="button"
                class="wp-close-btn"
                aria-label="关闭壁纸库"
                @click="isDialogOpen = false"
              >
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
          </header>

          <div class="wp-library-scroll">
            <WallpaperGrid
              :category="activeCategory"
              :items="activeItems"
              :favorites="favorites"
              :current-wallpaper-url="currentWallpaperUrl"
              :is-loading-bing="isLoadingBing"
              :bing-error="bingError"
              :auto-wallpaper="store.settings.autoWallpaper"
              @apply="applyWallpaper"
              @toggle-favorite="toggleFavorite"
              @download="downloadWallpaper"
              @retry-bing="loadBingWallpapers(true)"
              @toggle-daily-bing="handleToggleDailyBing"
              @upload-local="handleUploadLocal"
              @add-url="addCustomWallpaper($event)"
              @remove-custom="removeCustomWallpaper"
            />
          </div>
        </div>
      </div>
    </WidgetDialog>

    <WidgetDialog
      v-model="isSettingsOpen"
      size="sm"
      aria-label="壁纸参数设置"
      :show-header="false"
      panel-class="wallpaper-settings-mini-dialog"
      overlay-class="wallpaper-settings-mini-overlay"
    >
      <div class="wp-mini-panel">
        <div class="wp-mini-header">
          <button type="button" class="wp-mini-back-btn" @click="returnToLibrary">
            <span class="wp-mini-back-icon">
              <span class="material-symbols-outlined">chevron_left</span>
            </span>
            <span>壁纸</span>
          </button>
          <button type="button" class="wp-mini-done-btn" @click="isSettingsOpen = false">
            <span>完成</span>
            <span class="material-symbols-outlined">chevron_right</span>
          </button>
        </div>

        <label class="wp-mini-row">
          <span class="wp-mini-label">遮罩浓度</span>
          <input
            v-model.number="store.settings.wallpaperMask"
            type="range"
            min="0"
            max="1"
            step="0.01"
            class="wp-mini-slider"
          />
          <span class="wp-mini-value">{{ Math.round(store.settings.wallpaperMask * 100) }} %</span>
        </label>

        <label class="wp-mini-row">
          <span class="wp-mini-label">模糊度</span>
          <input
            v-model.number="store.settings.wallpaperBlur"
            type="range"
            min="0"
            max="20"
            step="1"
            class="wp-mini-slider"
          />
          <span class="wp-mini-value">{{ store.settings.wallpaperBlur }} %</span>
        </label>
      </div>
    </WidgetDialog>
  </WidgetShell>
</template>

<style scoped>
.wallpaper-widget {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 12px;
  cursor: pointer;
  color: #ffffff;
  user-select: none;
}

.wallpaper-widget-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.28) 0%,
    rgba(0, 0, 0, 0.08) 45%,
    rgba(0, 0, 0, 0.56) 100%
  );
  pointer-events: none;
}

.wp-1x1-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
}

.wp-1x1-icon {
  font-size: 28px;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
}

.wp-tile-header,
.wp-tile-footer {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.wp-tile-badge {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.48);
  backdrop-filter: blur(8px);
  font-size: 11px;
  font-weight: 500;
}

.wp-tile-fav-btn {
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 999px;
  display: grid;
  place-items: center;
  background: rgba(15, 23, 42, 0.48);
  backdrop-filter: blur(8px);
  color: rgba(255, 255, 255, 0.9);
  cursor: pointer;
  transition: transform 150ms ease;
}

.wp-tile-fav-btn:hover {
  transform: scale(1.08);
}

.wp-tile-fav-btn.is-favorited {
  color: #fb7185;
}

.wp-tile-fav-btn .material-symbols-outlined {
  font-size: 16px;
}

.wp-tile-author {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.85);
}

.wp-tile-switch-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.52);
  backdrop-filter: blur(10px);
  color: #ffffff;
  font-size: 11px;
  cursor: pointer;
  flex-shrink: 0;
}

.wp-tile-switch-btn .material-symbols-outlined {
  font-size: 14px;
}

.wp-library-shell {
  display: flex;
  height: min(76vh, 660px);
  min-height: 440px;
}

.wp-library-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.wp-library-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.wp-library-subtitle {
  font-size: 12px;
  color: var(--app-text-secondary, rgba(248, 250, 252, 0.68));
}

.wp-topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.wp-topbar-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.08);
  color: var(--app-text-primary, #f8fafc);
  font-size: 12px;
  cursor: pointer;
}

.wp-topbar-btn.is-favorited {
  border-color: rgba(251, 113, 133, 0.45);
  color: #fb7185;
}

.wp-topbar-btn .material-symbols-outlined {
  font-size: 15px;
}

.wp-close-btn {
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 999px;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.08);
  color: var(--app-text-primary, #f8fafc);
  cursor: pointer;
}

.wp-close-btn:hover {
  background: rgba(255, 255, 255, 0.16);
}

.wp-library-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 18px;
}

.wp-mini-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 18px 18px;
}

.wp-mini-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 2px;
}

.wp-mini-back-btn,
.wp-mini-done-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.wp-mini-back-btn {
  color: var(--app-text-primary, #f8fafc);
}

.wp-mini-back-icon {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  display: grid;
  place-items: center;
  background: rgba(148, 163, 184, 0.24);
}

.wp-mini-back-icon .material-symbols-outlined,
.wp-mini-done-btn .material-symbols-outlined {
  font-size: 17px;
}

.wp-mini-done-btn {
  gap: 2px;
  color: var(--theme-accent, #3b82f6);
}

.wp-mini-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(148, 163, 184, 0.14);
  font-size: 13px;
  color: var(--app-text-primary, #f8fafc);
}

.wp-mini-label {
  width: 60px;
  flex-shrink: 0;
  font-weight: 500;
}

.wp-mini-slider {
  flex: 1;
  min-width: 0;
  accent-color: var(--theme-accent, #3b82f6);
  cursor: pointer;
}

.wp-mini-value {
  width: 42px;
  flex-shrink: 0;
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: var(--app-text-secondary, rgba(248, 250, 252, 0.78));
}

@media (max-width: 720px) {
  .wp-library-shell {
    flex-direction: column;
    height: 82vh;
  }
}
</style>

<style>
.wallpaper-library-dialog.widget-dialog-panel,
.wallpaper-settings-mini-dialog.widget-dialog-panel {
  padding: 0 !important;
  overflow: hidden;
}

.wallpaper-settings-mini-overlay.widget-dialog-overlay {
  background: transparent !important;
  backdrop-filter: none !important;
  align-items: flex-end !important;
  padding-bottom: 36px !important;
}

.widget-dialog-fade-enter-active .wallpaper-settings-mini-dialog.widget-dialog-panel,
.widget-dialog-fade-leave-active .wallpaper-settings-mini-dialog.widget-dialog-panel {
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1) !important;
}

.widget-dialog-fade-enter-from .wallpaper-settings-mini-dialog.widget-dialog-panel,
.widget-dialog-fade-leave-to .wallpaper-settings-mini-dialog.widget-dialog-panel {
  transform: translateY(calc(100% + 48px)) !important;
}
</style>
