<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useDialogFocus } from '../../components/itab/useDialogFocus'
import {
  buildFallbackPosterSvg,
  getMovieDateInfo,
  getMovieForDate,
  getRatingStars,
  type MovieCalendarEntry,
} from './movieCalendarEngine'

defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '电影日历'
const now = ref(new Date())
const showDetail = ref(false)
const isFullscreen = ref(false)
const posterLoadFailed = ref(false)
const { dialogRef, handleDialogKeydown } = useDialogFocus(showDetail)
let dateSyncTimer: ReturnType<typeof setInterval> | undefined

const dateInfo = computed(() => getMovieDateInfo(now.value))
const movie = computed<MovieCalendarEntry>(() => getMovieForDate(now.value))
const ratingText = computed(() => movie.value.rating.toFixed(1))
const genresText = computed(() => movie.value.genres.join(' / '))
const ratingStars = computed(() => getRatingStars(movie.value.rating))
const fallbackPoster = computed(() => buildFallbackPosterSvg(movie.value))
const posterSrc = computed(() => {
  if (!posterLoadFailed.value && movie.value.posterUrl) {
    return movie.value.posterUrl
  }
  return fallbackPoster.value
})

function handlePosterError() {
  posterLoadFailed.value = true
}

function openDetail() {
  showDetail.value = true
}

function closeDetail() {
  showDetail.value = false
  isFullscreen.value = false
}

function toggleFullscreen() {
  isFullscreen.value = !isFullscreen.value
}

function openMovieSource() {
  if (!movie.value.sourceUrl) return
  window.open(movie.value.sourceUrl, '_blank', 'noopener,noreferrer')
}

onMounted(() => {
  dateSyncTimer = setInterval(() => {
    const next = new Date()
    if (getMovieDateInfo(next).dateKey !== dateInfo.value.dateKey) {
      now.value = next
      posterLoadFailed.value = false
    }
  }, 60_000)
})

onBeforeUnmount(() => {
  if (dateSyncTimer) clearInterval(dateSyncTimer)
})
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @click="openDetail">
    <article
      class="movie-calendar-card"
      :class="`movie-size-${layoutSize}`"
      :aria-label="`${title}：${movie.title}，豆瓣 ${ratingText}`"
    >
      <img
        class="movie-card-bg"
        :src="posterSrc"
        :alt="movie.title"
        loading="lazy"
        @error="handlePosterError"
      />
      <div class="movie-card-scrim" aria-hidden="true" />

      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 极简日历图标 + 当日日期 -->
        <template #1x1>
          <div class="movie-tile-1x1">
            <div class="movie-cal-glyph" aria-hidden="true">
              <span class="movie-cal-tabs">
                <i class="movie-cal-tab" />
                <i class="movie-cal-tab" />
              </span>
              <span class="movie-cal-top" />
              <span class="movie-cal-body">{{ dateInfo.day }}</span>
            </div>
          </div>
        </template>

        <!-- 1x2 横向片名 + 豆瓣评分 -->
        <template #1x2>
          <div class="movie-tile-1x2">
            <h3 class="movie-title-inline" :title="movie.title">《{{ movie.title }}》</h3>
            <span class="movie-rating-pill">豆瓣 {{ ratingText }}</span>
          </div>
        </template>

        <!-- 2x1 竖排片名 + 豆瓣评分 -->
        <template #2x1>
          <div class="movie-tile-2x1">
            <div class="movie-vertical-stack">
              <span class="movie-rating-pill movie-rating-vertical">豆瓣 {{ ratingText }}</span>
              <h3 class="movie-title-vertical" :title="movie.title">{{ movie.title }}</h3>
            </div>
          </div>
        </template>

        <!-- 2x2 右上日期 + 左下片名评分台词 -->
        <template #2x2>
          <div class="movie-tile-2x2">
            <div class="movie-date-corner">
              <span class="movie-day-lg">{{ dateInfo.day }}</span>
              <span class="movie-month-week">{{ dateInfo.month }}月/{{ dateInfo.weekday }}</span>
            </div>
            <div class="movie-bottom-info">
              <h3 class="movie-title-inline" :title="movie.title">《{{ movie.title }}》</h3>
              <span class="movie-rating-pill">豆瓣 {{ ratingText }}</span>
              <p class="movie-quote-2x2">{{ movie.quote }}</p>
            </div>
          </div>
        </template>

        <!-- 2x4 左侧日期 + 右侧片名评分及完整台词 -->
        <template #2x4>
          <div class="movie-tile-2x4">
            <div class="movie-date-left">
              <span class="movie-day-lg">{{ dateInfo.day }}</span>
              <span class="movie-month-week">{{ dateInfo.month }}月/{{ dateInfo.weekday }}</span>
            </div>
            <div class="movie-content-right">
              <div class="movie-header-row">
                <h3 class="movie-title-inline" :title="movie.title">《{{ movie.title }}》</h3>
                <span class="movie-rating-pill">豆瓣 {{ ratingText }}</span>
              </div>
              <p class="movie-quote-2x4">{{ movie.quote }}</p>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- 电影详情弹窗 -->
    <Teleport to="body">
      <Transition name="movie-modal-fade">
        <div
          v-if="showDetail"
          class="movie-modal-overlay"
          @click.self="closeDetail"
          @keydown.esc.stop="closeDetail"
          @keydown="handleDialogKeydown"
        >
          <section
            ref="dialogRef"
            class="movie-modal-stage"
            :class="{ 'is-fullscreen': isFullscreen }"
            role="dialog"
            aria-modal="true"
            :aria-label="`每日电影：${movie.title}`"
            tabindex="-1"
          >
            <img
              class="movie-modal-backdrop-img"
              :src="posterSrc"
              alt=""
              aria-hidden="true"
              @error="handlePosterError"
            />
            <div class="movie-modal-backdrop-scrim" aria-hidden="true" />

            <header class="movie-modal-header">
              <div class="movie-modal-date-bar">
                <span class="material-symbols-outlined movie-header-icon" aria-hidden="true">
                  calendar_today
                </span>
                <span>
                  每日电影 | {{ dateInfo.month }}月{{ dateInfo.day }}日 {{ dateInfo.weekday }}
                </span>
              </div>
              <div class="movie-modal-actions">
                <button
                  type="button"
                  class="movie-modal-icon-btn"
                  :aria-label="isFullscreen ? '退出全屏' : '全屏查看'"
                  :title="isFullscreen ? '退出全屏' : '全屏查看'"
                  @click="toggleFullscreen"
                >
                  <span class="material-symbols-outlined">
                    {{ isFullscreen ? 'fullscreen_exit' : 'fullscreen' }}
                  </span>
                </button>
                <button
                  type="button"
                  class="movie-modal-icon-btn"
                  aria-label="关闭弹窗"
                  data-dialog-initial-focus
                  @click="closeDetail"
                >
                  <span class="material-symbols-outlined">close</span>
                </button>
              </div>
            </header>

            <div class="movie-modal-body">
              <div class="movie-modal-info">
                <h2 class="movie-detail-title">{{ movie.title }}</h2>

                <div class="movie-detail-rating">
                  <div class="movie-stars" :aria-label="`豆瓣评分 ${ratingText}`">
                    <span
                      v-for="(star, idx) in ratingStars"
                      :key="idx"
                      class="material-symbols-outlined movie-star-icon"
                      :class="`is-${star}`"
                      aria-hidden="true"
                    >
                      {{ star === 'half' ? 'star_half' : 'star' }}
                    </span>
                  </div>
                  <span class="movie-rating-score">{{ ratingText }}</span>
                  <span class="movie-rating-divider">|</span>
                  <span class="movie-rating-source">豆瓣评分</span>
                </div>

                <div class="movie-detail-tags">
                  <span class="movie-meta-pill">
                    <span class="material-symbols-outlined" aria-hidden="true">theaters</span>
                    <span>{{ genresText }}</span>
                  </span>
                  <span class="movie-meta-pill">
                    <span class="material-symbols-outlined" aria-hidden="true">calendar_month</span>
                    <span>{{ movie.year }}</span>
                  </span>
                  <span class="movie-meta-pill">
                    <span class="material-symbols-outlined" aria-hidden="true">public</span>
                    <span>{{ movie.region }}</span>
                  </span>
                </div>

                <p class="movie-detail-director">
                  <span class="material-symbols-outlined" aria-hidden="true">person</span>
                  <span>导演：{{ movie.director }}</span>
                </p>

                <div class="movie-detail-quote-box">
                  <span class="movie-quote-mark mark-open" aria-hidden="true">66</span>
                  <p class="movie-detail-quote-text">{{ movie.quote }}</p>
                  <span class="movie-quote-mark mark-close" aria-hidden="true">99</span>
                </div>

                <div class="movie-detail-synopsis-box">
                  <div class="movie-synopsis-label">
                    <span class="material-symbols-outlined" aria-hidden="true">description</span>
                    <span>剧情简介</span>
                  </div>
                  <p class="movie-synopsis-text">{{ movie.synopsis }}</p>
                </div>

                <div class="movie-detail-footer-actions">
                  <button type="button" class="movie-source-btn" @click="openMovieSource">
                    <span class="material-symbols-outlined" aria-hidden="true">play_arrow</span>
                    <span>查看电影源</span>
                  </button>
                </div>
              </div>

              <div class="movie-modal-poster-wrap">
                <img
                  class="movie-modal-poster"
                  :src="posterSrc"
                  :alt="`${movie.title} 海报`"
                  @error="handlePosterError"
                />
              </div>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </WidgetShell>
</template>

<style scoped>
.movie-calendar-card {
  position: relative;
  width: 100%;
  height: 100%;
  background: #0a1014;
  color: #f8fafc;
  cursor: pointer;
  user-select: none;
  overflow: hidden;
}

.movie-card-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
  transition: transform 0.35s ease;
}

.movie-calendar-card:hover .movie-card-bg {
  transform: scale(1.04);
}

.movie-card-scrim {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(6, 10, 14, 0.32) 0%,
    rgba(6, 10, 14, 0.48) 55%,
    rgba(6, 10, 14, 0.78) 100%
  );
}

.movie-calendar-card :deep(.widget-layout) {
  position: relative;
  z-index: 1;
}

.movie-calendar-card.movie-size-1x2 :deep(.widget-layout) {
  padding: 12px 14px;
}

.movie-calendar-card.movie-size-2x1 :deep(.widget-layout) {
  padding: 10px 8px;
}

.movie-calendar-card.movie-size-2x2 :deep(.widget-layout) {
  padding: 12px 14px;
}

.movie-calendar-card.movie-size-2x4 :deep(.widget-layout) {
  padding: 14px 18px;
}

/* 1x1 布局 */
.movie-tile-1x1 {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.movie-cal-glyph {
  position: relative;
  width: 48px;
  height: 46px;
  display: flex;
  flex-direction: column;
  align-items: center;
  filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.45));
}

.movie-cal-tabs {
  display: flex;
  justify-content: space-between;
  width: 28px;
  height: 5px;
}

.movie-cal-tab {
  display: block;
  width: 5px;
  height: 6px;
  border-radius: 3px;
  background: #ffffff;
}

.movie-cal-top {
  width: 46px;
  height: 10px;
  border-radius: 7px 7px 0 0;
  background: #ffffff;
  border-bottom: 2px solid rgba(15, 23, 42, 0.65);
}

.movie-cal-body {
  width: 46px;
  height: 30px;
  border-radius: 0 0 8px 8px;
  background: #ffffff;
  color: #1e293b;
  font-size: 21px;
  font-weight: 800;
  line-height: 29px;
  text-align: center;
  letter-spacing: -0.02em;
}

/* 通用标签与标题 */
.movie-title-inline {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.25;
  color: #ffffff;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.65);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.movie-rating-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: fit-content;
  padding: 2px 10px;
  border-radius: 999px;
  background: #f59e0b;
  color: #271502;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.35;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

/* 1x2 布局 */
.movie-tile-1x2 {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  min-width: 0;
}

/* 2x1 布局 */
.movie-tile-2x1 {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  width: 100%;
  height: 100%;
  padding-top: 2px;
}

.movie-vertical-stack {
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  gap: 6px;
  max-height: 100%;
}

.movie-title-vertical {
  margin: 0;
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.2;
  color: #ffffff;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.7);
  max-height: 145px;
  overflow: hidden;
}

.movie-rating-vertical {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  padding: 8px 3px;
  font-size: 11px;
}

/* 2x2 布局 */
.movie-tile-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  min-width: 0;
}

.movie-date-corner {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1;
}

.movie-day-lg {
  font-size: 38px;
  font-weight: 500;
  line-height: 0.95;
  color: #ffffff;
  letter-spacing: -0.02em;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
}

.movie-month-week {
  margin-top: 4px;
  font-size: 12px;
  font-weight: 500;
  color: rgba(248, 250, 252, 0.9);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.6);
}

.movie-bottom-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
  min-width: 0;
}

.movie-quote-2x2 {
  margin: 2px 0 0;
  font-size: 12.5px;
  line-height: 1.4;
  color: rgba(241, 245, 249, 0.92);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
}

/* 2x4 布局 */
.movie-tile-2x4 {
  display: flex;
  align-items: center;
  gap: 18px;
  width: 100%;
  height: 100%;
  min-width: 0;
}

.movie-date-left {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  min-width: 66px;
}

.movie-content-right {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.movie-header-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.movie-quote-2x4 {
  margin: 0;
  font-size: 14px;
  line-height: 1.55;
  color: rgba(248, 250, 252, 0.94);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.65);
}

/* 详情弹窗 */
.movie-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(3, 6, 10, 0.72);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.movie-modal-stage {
  position: relative;
  width: min(940px, 100%);
  max-height: min(640px, 92vh);
  display: flex;
  flex-direction: column;
  border-radius: 18px;
  overflow: hidden;
  background: #0a1014;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 28px 70px rgba(0, 0, 0, 0.65);
  color: #f8fafc;
  outline: none;
}

.movie-modal-stage.is-fullscreen {
  width: 100%;
  height: 100%;
  max-height: 100%;
  border-radius: 14px;
}

.movie-modal-backdrop-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: blur(42px) saturate(1.25);
  transform: scale(1.18);
  opacity: 0.45;
  pointer-events: none;
}

.movie-modal-backdrop-scrim {
  position: absolute;
  inset: 0;
  background: radial-gradient(
      circle at 22% 28%,
      rgba(20, 26, 20, 0.45) 0%,
      rgba(8, 12, 16, 0.88) 72%
    ),
    linear-gradient(135deg, rgba(12, 16, 22, 0.78) 0%, rgba(6, 9, 12, 0.92) 100%);
  pointer-events: none;
}

.movie-modal-header {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 24px 8px;
}

.movie-modal-date-bar {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: rgba(226, 232, 240, 0.82);
}

.movie-header-icon {
  font-size: 16px;
}

.movie-modal-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.movie-modal-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: rgba(226, 232, 240, 0.85);
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;
}

.movie-modal-icon-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
}

.movie-modal-icon-btn .material-symbols-outlined {
  font-size: 20px;
}

.movie-modal-body {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(220px, 0.9fr);
  gap: 28px;
  padding: 12px 28px 28px;
  overflow-y: auto;
  align-items: start;
}

.movie-modal-info {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.movie-detail-title {
  margin: 0;
  font-size: 32px;
  font-weight: 700;
  line-height: 1.2;
  color: #ffffff;
}

.movie-detail-rating {
  display: flex;
  align-items: center;
  gap: 8px;
}

.movie-stars {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.movie-star-icon {
  font-size: 18px;
  color: rgba(148, 163, 184, 0.35);
}

.movie-star-icon.is-full,
.movie-star-icon.is-half {
  color: #f59e0b;
}

.movie-rating-score {
  font-size: 15px;
  font-weight: 700;
  color: #ffffff;
}

.movie-rating-divider {
  color: rgba(148, 163, 184, 0.4);
}

.movie-rating-source {
  font-size: 13px;
  color: rgba(203, 213, 225, 0.72);
}

.movie-detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.movie-meta-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  font-size: 12.5px;
  color: rgba(241, 245, 249, 0.9);
}

.movie-meta-pill .material-symbols-outlined {
  font-size: 14px;
  opacity: 0.85;
}

.movie-detail-director {
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13.5px;
  color: rgba(226, 232, 240, 0.88);
}

.movie-detail-director .material-symbols-outlined {
  font-size: 16px;
  opacity: 0.8;
}

.movie-detail-quote-box {
  position: relative;
  padding: 16px 26px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.movie-quote-mark {
  position: absolute;
  font-size: 15px;
  font-weight: 800;
  line-height: 1;
  color: #ea580c;
  font-family: Georgia, serif;
}

.movie-quote-mark.mark-open {
  top: 10px;
  left: 14px;
}

.movie-quote-mark.mark-close {
  bottom: 10px;
  right: 14px;
}

.movie-detail-quote-text {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.65;
  text-align: center;
  color: #f8fafc;
}

.movie-detail-synopsis-box {
  padding: 16px 18px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.09);
}

.movie-synopsis-label {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  font-size: 13.5px;
  font-weight: 600;
  color: rgba(241, 245, 249, 0.92);
}

.movie-synopsis-label .material-symbols-outlined {
  font-size: 16px;
  opacity: 0.8;
}

.movie-synopsis-text {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.75;
  color: rgba(203, 213, 225, 0.86);
}

.movie-detail-footer-actions {
  display: flex;
  align-items: center;
  padding-top: 2px;
}

.movie-source-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #f1f5f9;
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s;
}

.movie-source-btn:hover {
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(255, 255, 255, 0.28);
}

.movie-source-btn .material-symbols-outlined {
  font-size: 18px;
}

.movie-modal-poster-wrap {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 8px;
}

.movie-modal-poster {
  width: 100%;
  max-width: 280px;
  aspect-ratio: 2 / 3;
  object-fit: cover;
  border-radius: 14px;
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.movie-modal-fade-enter-active,
.movie-modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.movie-modal-fade-enter-from,
.movie-modal-fade-leave-to {
  opacity: 0;
}

@media (max-width: 720px) {
  .movie-modal-body {
    grid-template-columns: 1fr;
    gap: 20px;
    padding: 12px 18px 22px;
  }

  .movie-modal-poster-wrap {
    order: -1;
    padding-top: 0;
  }

  .movie-modal-poster {
    max-width: 180px;
  }
}
</style>
