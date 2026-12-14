<script setup lang="ts">
import WidgetState from '../../../components/itab/WidgetState.vue'
import { useNetwork } from '@vueuse/core'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  customSolidColors,
  officialTagFilters,
  solidHueFilters,
  type OfficialTag,
  type SolidHue,
  type WallpaperCategory,
  type WallpaperItem,
} from '../types'
import { isCssWallpaper, isWallpaperFavorite } from '../composables/useWallpaperLibrary'

const { isOnline } = useNetwork()
const props = defineProps<{
  category: WallpaperCategory
  items: readonly WallpaperItem[]
  favorites: readonly WallpaperItem[]
  currentWallpaperUrl: string
  isLoadingBing: boolean
  bingError: string
  autoWallpaper: string
}>()

const emit = defineEmits<{
  apply: [item: WallpaperItem]
  toggleFavorite: [item: WallpaperItem]
  download: [item: WallpaperItem]
  retryBing: []
  toggleDailyBing: []
  uploadLocal: [file: File]
  addUrl: [url: string]
  removeCustom: [id: string]
}>()

const fileInputRef = ref<HTMLInputElement | null>(null)
const customUrlInput = ref('')
const activeHue = ref<SolidHue>('all')
const activeOfficialTag = ref<OfficialTag>('all')
const officialSort = ref<'latest' | 'hot'>('latest')
const shuffleSeed = ref(0)
const customColorPickerValue = ref('#3b82f6')
const officialPageSize = ref(12)
const isLoadingMoreOfficial = ref(false)
const loadMoreSentinelRef = ref<HTMLElement | null>(null)
let loadMoreObserver: IntersectionObserver | null = null

const filteredOfficialItems = computed(() => {
  const filtered =
    activeOfficialTag.value === 'all'
      ? [...props.items]
      : props.items.filter((item) => item.tag === activeOfficialTag.value)

  if (officialSort.value === 'hot') {
    filtered.sort((a, b) => (b.hotScore ?? 0) - (a.hotScore ?? 0))
  }

  if (shuffleSeed.value > 0) {
    const offset = shuffleSeed.value % Math.max(1, filtered.length)
    return [...filtered.slice(offset), ...filtered.slice(0, offset)]
  }
  return filtered
})

const hasMoreOfficial = computed(
  () =>
    (props.category === 'official' || props.category === 'bing') &&
    officialPageSize.value <
      (props.category === 'official' ? filteredOfficialItems.value.length : props.items.length),
)

const displayItems = computed(() => {
  if (props.category === 'solid') {
    if (activeHue.value === 'all') return props.items
    return props.items.filter((item) => item.hue === activeHue.value)
  }

  if (props.category === 'official') {
    return filteredOfficialItems.value.slice(0, officialPageSize.value)
  }

  if (props.category === 'bing') {
    return props.items.slice(0, officialPageSize.value)
  }

  return props.items
})

function loadMoreOfficial() {
  if (!hasMoreOfficial.value || isLoadingMoreOfficial.value) return
  isLoadingMoreOfficial.value = true
  const total =
    props.category === 'official' ? filteredOfficialItems.value.length : props.items.length
  window.setTimeout(() => {
    officialPageSize.value = Math.min(total, officialPageSize.value + 12)
    isLoadingMoreOfficial.value = false
  }, 180)
}

function handleShuffleOfficial() {
  shuffleSeed.value++
  officialPageSize.value = 12
}

watch([() => props.category, activeOfficialTag, officialSort], () => {
  officialPageSize.value = 12
})

onMounted(() => {
  if (typeof window === 'undefined' || typeof window.IntersectionObserver !== 'function') {
    return
  }
  loadMoreObserver = new window.IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) {
        loadMoreOfficial()
      }
    },
    { rootMargin: '160px 0px' },
  )
  if (loadMoreSentinelRef.value) {
    loadMoreObserver.observe(loadMoreSentinelRef.value)
  }
})

watch(loadMoreSentinelRef, (el, oldEl) => {
  if (oldEl) loadMoreObserver?.unobserve(oldEl)
  if (el) loadMoreObserver?.observe(el)
})

onBeforeUnmount(() => {
  loadMoreObserver?.disconnect()
  loadMoreObserver = null
})

function applySolidColor(color: string) {
  emit('apply', {
    id: `solid:color:${color}`,
    url: color,
    title: `纯色 ${color.toUpperCase()}`,
    author: '自定义纯色',
    source: 'solid',
  })
}

function handleColorPickerInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  customColorPickerValue.value = value
  applySolidColor(value)
}

function getCardPreviewStyle(item: WallpaperItem) {
  if (isCssWallpaper(item.url)) {
    return { background: item.url }
  }
  const src = item.thumbUrl || item.url
  return {
    backgroundImage: `url("${src}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }
}

function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    emit('uploadLocal', file)
    input.value = ''
  }
}

function submitCustomUrl() {
  const url = customUrlInput.value.trim()
  if (!url) return
  emit('addUrl', url)
  customUrlInput.value = ''
}
</script>

<template>
  <div class="wp-grid-pane">
    <!-- 精选壁纸顶部：分类标签 + 最新/最热/换一批 -->
    <div v-if="category === 'official'" class="wp-official-toolbar">
      <div class="wp-official-tags">
        <button
          v-for="tag in officialTagFilters"
          :key="tag.id"
          type="button"
          class="wp-tag-pill"
          :class="{ 'is-active': activeOfficialTag === tag.id }"
          @click="activeOfficialTag = tag.id"
        >
          <span class="material-symbols-outlined wp-tag-icon">{{ tag.icon }}</span>
          <span>{{ tag.label }}</span>
        </button>
      </div>

      <div class="wp-official-sort">
        <button
          type="button"
          class="wp-sort-btn"
          :class="{ 'is-active': officialSort === 'latest' }"
          @click="officialSort = 'latest'"
        >
          最新
        </button>
        <button
          type="button"
          class="wp-sort-btn"
          :class="{ 'is-active': officialSort === 'hot' }"
          @click="officialSort = 'hot'"
        >
          最热
        </button>
        <button type="button" class="wp-sort-btn wp-shuffle-btn" @click="handleShuffleOfficial">
          <span class="material-symbols-outlined">refresh</span>
          <span>换一批</span>
        </button>
      </div>
    </div>

    <!-- 纯色顶部：自定义颜色圆点 + 渐变色系筛选 -->
    <div v-if="category === 'solid'" class="wp-solid-toolbar">
      <div class="wp-solid-color-row">
        <span class="wp-solid-label">自定义颜色</span>
        <div class="wp-solid-swatches">
          <button
            v-for="color in customSolidColors"
            :key="color"
            type="button"
            class="wp-color-dot"
            :class="{ 'is-active': currentWallpaperUrl.toLowerCase() === color.toLowerCase() }"
            :style="{ backgroundColor: color }"
            :title="color"
            @click="applySolidColor(color)"
          ></button>
          <label class="wp-color-picker-dot" title="选择任意纯色">
            <input
              type="color"
              :value="customColorPickerValue"
              class="wp-hidden-color-input"
              @input="handleColorPickerInput"
            />
          </label>
        </div>
      </div>

      <div class="wp-hue-filters">
        <button
          v-for="hue in solidHueFilters"
          :key="hue.id"
          type="button"
          class="wp-hue-chip"
          :class="{ 'is-active': activeHue === hue.id }"
          :title="hue.label"
          @click="activeHue = hue.id"
        >
          <span class="wp-hue-dot" :style="{ background: hue.swatch }"></span>
        </button>
      </div>
    </div>

    <!-- Bing 顶部焦点横幅 -->
    <div v-if="category === 'bing' && items.length > 0" class="wp-bing-hero">
      <div
        class="wp-bing-hero-thumb"
        :style="getCardPreviewStyle(items[0]!)"
        @click="$emit('apply', items[0]!)"
      >
        <span v-if="currentWallpaperUrl === items[0]!.url" class="wp-active-badge">
          <span class="material-symbols-outlined">check</span>
        </span>
      </div>
      <div class="wp-bing-hero-info">
        <p class="wp-bing-copyright">{{ items[0]!.copyright || items[0]!.title }}</p>
        <p class="wp-bing-hint">选中必应壁纸可开启每日自动更新</p>
        <div class="wp-bing-actions">
          <button
            type="button"
            class="wp-chip-btn"
            :class="{ 'is-active': autoWallpaper === 'daily' }"
            @click="$emit('toggleDailyBing')"
          >
            {{ autoWallpaper === 'daily' ? '已开启每日更新' : '开启每日更新' }}
          </button>
          <button type="button" class="wp-chip-btn" @click="$emit('download', items[0]!)">
            下载 4K 高清壁纸
          </button>
        </div>
      </div>
    </div>

    <!-- 自定义壁纸上传栏 -->
    <div v-if="category === 'custom'" class="wp-custom-bar">
      <input
        ref="fileInputRef"
        type="file"
        accept="image/*"
        class="wp-hidden-input"
        @change="handleFileChange"
      />
      <button type="button" class="wp-primary-btn" @click="fileInputRef?.click()">
        <span class="material-symbols-outlined">upload</span>
        <span>选择本地图片</span>
      </button>
      <form class="wp-url-form" @submit.prevent="submitCustomUrl">
        <input
          v-model="customUrlInput"
          type="url"
          class="wp-url-input"
          placeholder="粘贴在线图片 URL，回车应用并收藏..."
        />
        <button type="submit" class="wp-chip-btn" :disabled="!customUrlInput.trim()">应用</button>
      </form>
    </div>

    <!-- 加载 / 错误 / 空状态 -->
    <div v-if="category === 'bing' && !isOnline" class="wp-state-box">
      <WidgetState title="当前处于离线状态" message="本地与纯色壁纸仍可使用，联网后请重试" />
    </div>
    <div v-else-if="category === 'bing' && isLoadingBing" class="wp-state-box">
      <WidgetState title="正在加载必应每日壁纸…" />
    </div>
    <div v-else-if="category === 'bing' && bingError" class="wp-state-box">
      <WidgetState title="壁纸加载失败" :message="bingError" :retry="() => emit('retryBing')" />
    </div>

    <div v-else-if="displayItems.length === 0" class="wp-state-box">
      <span class="material-symbols-outlined wp-empty-icon">
        {{ category === 'favorites' ? 'favorite_border' : 'wallpaper' }}
      </span>
      <span>
        {{
          category === 'favorites'
            ? '还没有收藏任何壁纸，悬停任意壁纸点击红心即可收藏'
            : '暂无自定义壁纸，点击上方按钮上传本地图片或输入 URL'
        }}
      </span>
    </div>

    <!-- 4列壁纸网格 -->
    <div v-else class="wp-grid">
      <div
        v-for="item in displayItems"
        :key="item.id"
        class="wp-card"
        :class="{ 'is-active': currentWallpaperUrl === item.url }"
        @click="$emit('apply', item)"
      >
        <div class="wp-card-media" :style="getCardPreviewStyle(item)"></div>

        <div v-if="currentWallpaperUrl === item.url" class="wp-active-badge" title="当前壁纸">
          <span class="material-symbols-outlined">check</span>
        </div>

        <div class="wp-card-overlay">
          <span class="wp-card-title" :title="item.title">{{ item.title }}</span>
          <div class="wp-card-actions">
            <button
              type="button"
              class="wp-icon-btn"
              :class="{ 'is-favorited': isWallpaperFavorite(favorites, item.url) }"
              :title="isWallpaperFavorite(favorites, item.url) ? '取消收藏' : '收藏壁纸'"
              @click.stop="$emit('toggleFavorite', item)"
            >
              <span class="material-symbols-outlined">
                {{ isWallpaperFavorite(favorites, item.url) ? 'favorite' : 'favorite_border' }}
              </span>
            </button>
            <button
              v-if="item.downloadUrl && !isCssWallpaper(item.url)"
              type="button"
              class="wp-icon-btn"
              title="下载壁纸"
              @click.stop="$emit('download', item)"
            >
              <span class="material-symbols-outlined">download</span>
            </button>
            <button
              v-if="category === 'custom'"
              type="button"
              class="wp-icon-btn"
              title="删除记录"
              @click.stop="$emit('removeCustom', item.id)"
            >
              <span class="material-symbols-outlined">delete_outline</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 向下滑动加载更多哨兵 -->
    <div
      v-if="(category === 'official' || category === 'bing') && displayItems.length > 0"
      ref="loadMoreSentinelRef"
      class="wp-load-more-footer"
    >
      <template v-if="isLoadingMoreOfficial">
        <span class="material-symbols-outlined wp-spin-sm">autorenew</span>
        <span>正在加载更多壁纸...</span>
      </template>
      <span v-else-if="hasMoreOfficial" class="wp-load-more-hint" @click="loadMoreOfficial">
        向下滑动或点击加载更多壁纸
      </span>
      <span v-else class="wp-load-more-hint">
        {{ category === 'bing' ? '已展示全部必应壁纸' : '已展示全部精选壁纸' }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.wp-grid-pane {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.wp-official-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.wp-official-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.wp-tag-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 10px;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  color: var(--app-text-primary, #f8fafc);
  font-size: 12px;
  cursor: pointer;
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.wp-tag-pill:hover {
  background: rgba(255, 255, 255, 0.2);
}

.wp-tag-pill.is-active {
  background: var(--theme-accent, #3b82f6);
  color: #ffffff;
}

.wp-tag-icon {
  font-size: 14px;
}

.wp-official-sort {
  display: flex;
  align-items: center;
  gap: 4px;
}

.wp-sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 5px 10px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--app-text-secondary, rgba(248, 250, 252, 0.72));
  font-size: 12px;
  cursor: pointer;
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.wp-sort-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--app-text-primary, #f8fafc);
}

.wp-sort-btn.is-active {
  background: var(--theme-accent, #3b82f6);
  color: #ffffff;
}

.wp-shuffle-btn .material-symbols-outlined {
  font-size: 14px;
}

.wp-solid-toolbar {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.wp-solid-color-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.wp-solid-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--app-text-primary, #f8fafc);
}

.wp-solid-swatches {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px;
}

.wp-color-dot {
  position: relative;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  cursor: pointer;
  transition: transform 150ms ease;
}

.wp-color-dot:hover {
  transform: scale(1.12);
}

.wp-color-dot.is-active::after {
  content: '';
  position: absolute;
  inset: 5px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 0 0 1px rgba(15, 23, 42, 0.35);
}

.wp-color-picker-dot {
  position: relative;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  background: conic-gradient(#ef4444, #eab308, #22c55e, #3b82f6, #a855f7, #ef4444);
  border: 1px solid rgba(255, 255, 255, 0.3);
  cursor: pointer;
  overflow: hidden;
  transition: transform 150ms ease;
}

.wp-color-picker-dot:hover {
  transform: scale(1.12);
}

.wp-hidden-color-input {
  position: absolute;
  inset: 0;
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}

.wp-hue-filters {
  display: flex;
  align-items: center;
  gap: 8px;
}

.wp-hue-chip {
  width: 30px;
  height: 30px;
  padding: 0;
  border-radius: 8px;
  border: 2px solid transparent;
  background: rgba(255, 255, 255, 0.12);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition:
    border-color 150ms ease,
    transform 150ms ease;
}

.wp-hue-chip:hover {
  transform: translateY(-1px);
}

.wp-hue-chip.is-active {
  border-color: var(--theme-accent, #3b82f6);
  background: rgba(255, 255, 255, 0.2);
}

.wp-hue-dot {
  width: 16px;
  height: 16px;
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.08);
}

.wp-bing-hero {
  display: flex;
  gap: 16px;
  padding: 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.wp-bing-hero-thumb {
  position: relative;
  width: 210px;
  height: 118px;
  flex-shrink: 0;
  border-radius: 10px;
  overflow: hidden;
  cursor: pointer;
}

.wp-bing-hero-info {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  min-width: 0;
}

.wp-bing-copyright {
  margin: 0;
  font-size: 13px;
  font-weight: 500;
  color: var(--app-text-primary, #f8fafc);
}

.wp-bing-hint {
  margin: 0;
  font-size: 12px;
  color: var(--app-text-secondary, rgba(248, 250, 252, 0.65));
}

.wp-bing-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.wp-custom-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.wp-hidden-input {
  display: none;
}

.wp-primary-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 0;
  border-radius: 10px;
  background: var(--theme-accent, #3b82f6);
  color: #ffffff;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.wp-primary-btn .material-symbols-outlined {
  font-size: 17px;
}

.wp-url-form {
  flex: 1;
  min-width: 220px;
  display: flex;
  gap: 8px;
}

.wp-url-input {
  flex: 1;
  min-width: 0;
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: var(--app-text-primary, #f8fafc);
  font-size: 13px;
  outline: none;
}

.wp-url-input::placeholder {
  color: rgba(248, 250, 252, 0.45);
}

.wp-chip-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.08);
  color: var(--app-text-primary, #f8fafc);
  font-size: 12px;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.wp-chip-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.16);
}

.wp-chip-btn.is-active {
  background: var(--theme-accent, #3b82f6);
  border-color: transparent;
  color: #ffffff;
}

.wp-chip-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.wp-state-box {
  min-height: 220px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--app-text-secondary, rgba(248, 250, 252, 0.68));
  font-size: 13px;
  text-align: center;
}

.wp-empty-icon {
  font-size: 36px;
  opacity: 0.6;
}

.wp-spin {
  font-size: 28px;
  animation: wp-rotate 1s linear infinite;
}

@keyframes wp-rotate {
  to {
    transform: rotate(360deg);
  }
}

.wp-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.wp-card {
  position: relative;
  aspect-ratio: 16 / 10;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid transparent;
  background: rgba(148, 163, 184, 0.18);
  transition:
    transform 180ms ease,
    border-color 180ms ease;
}

.wp-load-more-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 0 4px;
  font-size: 12px;
  color: var(--app-text-secondary, rgba(248, 250, 252, 0.65));
}

.wp-load-more-hint {
  cursor: pointer;
}

.wp-spin-sm {
  font-size: 16px;
  animation: wp-rotate 1s linear infinite;
}

.wp-card:hover {
  transform: translateY(-2px);
}

.wp-card.is-active {
  border-color: var(--theme-accent, #3b82f6);
}

.wp-card-media {
  width: 100%;
  height: 100%;
}

.wp-active-badge {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 34px;
  height: 34px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  background: rgba(15, 23, 42, 0.68);
  backdrop-filter: blur(8px);
  color: #ffffff;
  pointer-events: none;
}

.wp-active-badge .material-symbols-outlined {
  font-size: 20px;
}

.wp-card-overlay {
  position: absolute;
  inset: auto 0 0 0;
  padding: 20px 8px 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.72), transparent);
  opacity: 0;
  transition: opacity 160ms ease;
}

.wp-card:hover .wp-card-overlay,
.wp-card.is-active .wp-card-overlay {
  opacity: 1;
}

.wp-card-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.92);
}

.wp-card-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.wp-icon-btn {
  width: 26px;
  height: 26px;
  border: 0;
  border-radius: 999px;
  display: grid;
  place-items: center;
  background: rgba(15, 23, 42, 0.56);
  color: rgba(255, 255, 255, 0.9);
  cursor: pointer;
  transition:
    background-color 150ms ease,
    transform 150ms ease;
}

.wp-icon-btn:hover {
  background: rgba(15, 23, 42, 0.85);
  transform: scale(1.08);
}

.wp-icon-btn.is-favorited {
  color: #fb7185;
}

.wp-icon-btn .material-symbols-outlined {
  font-size: 15px;
}

@media (max-width: 960px) {
  .wp-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .wp-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .wp-bing-hero {
    flex-direction: column;
  }

  .wp-bing-hero-thumb {
    width: 100%;
    height: 140px;
  }
}
</style>
