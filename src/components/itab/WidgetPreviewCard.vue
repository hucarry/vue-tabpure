<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LayoutSize, WidgetId } from '../../types/itab'

const props = defineProps<{
  widgetId: WidgetId
  title: string
  description: string
  widgetComponent: any
  sizes: LayoutSize[]
  initialSizeIndex?: number
  hotCount?: string
  getWidgetStyle: (size: LayoutSize) => Record<string, string>
}>()

const emit = defineEmits<{
  add: [widgetId: WidgetId]
}>()

const sizeIndex = ref(props.initialSizeIndex ?? 3)

const currentSize = computed(() => props.sizes[sizeIndex.value] as LayoutSize)

function cycleSize(currentIndex: number, direction: number): number {
  const next = currentIndex + direction
  return (next + props.sizes.length) % props.sizes.length
}

function handlePrevSize() {
  sizeIndex.value = cycleSize(sizeIndex.value, -1)
}

function handleNextSize() {
  sizeIndex.value = cycleSize(sizeIndex.value, 1)
}

function handleDotClick(index: number) {
  sizeIndex.value = index
}

function handleAdd() {
  emit('add', props.widgetId)
}
</script>

<template>
  <div class="widget-promo-card">
    <div class="promo-card-info">
      <h4 class="promo-title">{{ title }}</h4>
      <p class="promo-desc">{{ description }}</p>
    </div>

    <div class="promo-card-preview-area">
      <button
        class="arrow-btn left-arrow"
        type="button"
        @click="handlePrevSize"
      >
        <span class="material-symbols-outlined">chevron_left</span>
      </button>

      <div class="preview-device-mock live-widget-preview">
        <span class="plus-overlay-badge">
          <span class="material-symbols-outlined">add</span>
        </span>
        <div class="live-widget-wrapper">
          <div class="live-widget-inner" :style="getWidgetStyle(currentSize)">
            <component
              :is="widgetComponent"
              :layout-size="currentSize"
            />
          </div>
        </div>
      </div>

      <button
        class="arrow-btn right-arrow"
        type="button"
        @click="handleNextSize"
      >
        <span class="material-symbols-outlined">chevron_right</span>
      </button>
    </div>

    <div class="carousel-dots">
      <span
        v-for="(sz, idx) in sizes"
        :key="sz"
        class="dot"
        :class="{ active: sizeIndex === idx }"
        @click="handleDotClick(idx)"
        :title="sz"
        style="cursor: pointer"
      ></span>
    </div>

    <div class="promo-footer">
      <span class="fire-hot">
        <span class="material-symbols-outlined fire-icon">local_fire_department</span>
        <span>{{ hotCount ?? '999+' }}</span>
      </span>
      <button
        class="add-widget-promo-btn"
        type="button"
        @click="handleAdd"
      >
        添加
      </button>
    </div>
  </div>
</template>

<style scoped>
/* =============================================
   Widget Preview Card — iOS Frosted Glass Style
   ============================================= */

.widget-promo-card {
  box-sizing: border-box;
  height: 100%;
  min-height: 0;
  background:
    radial-gradient(ellipse at 20% 0%, rgba(255, 255, 255, 0.18), transparent 60%),
    linear-gradient(160deg, rgba(235, 238, 242, 0.92), rgba(215, 220, 228, 0.85));
  border: 1px solid rgba(255, 255, 255, 0.55);
  border-radius: 18px;
  padding: 16px 20px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: all 250ms ease;
  overflow: hidden;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.65),
    0 8px 32px rgba(0, 0, 0, 0.10),
    0 2px 8px rgba(0, 0, 0, 0.06);
}

.widget-promo-card:hover {
  border-color: rgba(255, 255, 255, 0.72);
  transform: translateY(-2px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.72),
    0 12px 40px rgba(0, 0, 0, 0.14),
    0 4px 12px rgba(0, 0, 0, 0.08);
}

/* Title & Description */
.promo-card-info {
  display: flex;
  flex: 0 0 50px;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
  align-items: center;
  text-align: center;
}

.promo-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: #1a1f26;
  line-height: 1.3;
  letter-spacing: -0.01em;
}

.promo-desc {
  margin: 2px 0 0;
  max-width: 380px;
  font-size: 12px;
  color: rgba(60, 68, 80, 0.65);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Preview Area */
.promo-card-preview-area {
  flex: 1 1 auto;
  background: transparent;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 36px;
  position: relative;
  min-height: 0;
  overflow: visible;
}

.preview-device-mock {
  flex: 1;
  min-width: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  overflow: visible;
}

/* Green "+" Badge */
.plus-overlay-badge {
  position: absolute;
  top: 6px;
  left: 6px;
  z-index: 15;
  background: linear-gradient(135deg, #34d058, #22c55e);
  border-radius: 50%;
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  border: 2px solid #fff;
  box-shadow: 0 2px 8px rgba(34, 197, 94, 0.4);
  cursor: pointer;
  transition: transform 180ms ease, box-shadow 180ms ease;
}

.plus-overlay-badge:hover {
  transform: scale(1.1);
  box-shadow: 0 3px 12px rgba(34, 197, 94, 0.55);
}

.plus-overlay-badge .material-symbols-outlined {
  font-size: 14px;
  font-weight: bold;
}

/* Arrows */
.arrow-btn {
  background: rgba(0, 0, 0, 0.06);
  border: 0;
  color: rgba(40, 50, 60, 0.65);
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 150ms;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 10;
  backdrop-filter: blur(4px);
}

.arrow-btn .material-symbols-outlined {
  font-size: 20px !important;
}

.left-arrow {
  left: 2px;
}

.right-arrow {
  right: 2px;
}

.arrow-btn:hover {
  background: rgba(0, 0, 0, 0.12);
  color: rgba(30, 40, 50, 0.9);
  transform: translateY(-50%) scale(1.08);
}

/* Carousel Dots */
.carousel-dots {
  display: flex;
  flex: 0 0 10px;
  justify-content: center;
  gap: 6px;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.15);
  transition: background 200ms ease, transform 200ms ease;
}

.dot.active {
  background: rgba(30, 35, 45, 0.72);
  transform: scale(1.15);
}

/* Footer */
.promo-footer {
  display: flex;
  flex: 0 0 28px;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
}

.fire-hot {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  color: rgba(30, 38, 48, 0.75);
  font-weight: 500;
}

.fire-icon {
  font-size: 18px;
  color: #f97316;
}

.add-widget-promo-btn {
  min-width: 52px;
  padding: 5px 16px;
  background: linear-gradient(135deg, #34d058, #22c55e);
  border: 0;
  border-radius: 8px;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 180ms ease;
  box-shadow: 0 2px 8px rgba(34, 197, 94, 0.3);
  letter-spacing: 0.02em;
}

.add-widget-promo-btn:hover {
  background: linear-gradient(135deg, #2bb84a, #16a34a);
  transform: scale(1.04);
  box-shadow: 0 4px 14px rgba(34, 197, 94, 0.45);
}

/* =============================================
   Live Widget Preview Scaling
   ============================================= */

.live-widget-preview {
  display: flex !important;
  justify-content: center !important;
  align-items: center !important;
  height: 100% !important;
  width: 100% !important;
  overflow: visible !important;
  position: relative;
}

.live-widget-wrapper {
  --icon-unit-size: 88px;
  --grid-row-gap: 32px;
  --col-w: 88px;
  --col-num: 12;
  --icon-base-w: 88px;
  --icon-w: 79.2px;
  --widget-w-2: 199.2px;
  --widget-w-4: 439.2px;
  --widget-h-2: 199.2px;
  --widget-h-4: 439.2px;
  --tile-scale: 0.9;

  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
  flex-shrink: 0;
  perspective: 900px;
}

.live-widget-inner {
  --preview-tilt-rotate-x: 0deg;
  --preview-tilt-rotate-y: 0deg;

  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transform-style: preserve-3d;
  transition: transform 160ms ease-out;
  will-change: transform;
}

.live-widget-inner:hover {
  transition-duration: 80ms;
}

.live-widget-inner > :deep(*) {
  width: 100% !important;
  height: 100% !important;
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .live-widget-inner {
    transition: none;
    will-change: auto;
  }
}

/* Force static dimensions inside widget shells */
.live-widget-inner :deep(.weather-widget-shell),
.live-widget-inner :deep(.note-widget-shell),
.live-widget-inner :deep(.countdown-widget-shell),
.live-widget-inner :deep(.converter-widget-shell),
.live-widget-inner :deep(.bookmarks-widget-shell),
.live-widget-inner :deep(.finance-widget-shell),
.live-widget-inner :deep(.poem-widget-shell),
.live-widget-inner :deep(.quote-widget-shell),
.live-widget-inner :deep(.todo-widget-shell),
.live-widget-inner :deep(.offwork-widget-shell),
.live-widget-inner :deep(.netspeed-widget-shell),
.live-widget-inner :deep(.clipboard-widget-shell),
.live-widget-inner :deep(.answers-widget-shell),
.live-widget-inner :deep(.hotlist-widget-shell),
.live-widget-inner :deep(.translator-widget-shell),
.live-widget-inner :deep(.soundscape-widget-shell),
.live-widget-inner :deep(.woodenfish-widget-shell),
.live-widget-inner :deep(.music-widget-shell),
.live-widget-inner :deep(.ip-widget-shell),
.live-widget-inner :deep(.pomodoro-widget-shell) {
  --col-w: 88px !important;
  --widget-w-2: 199.2px !important;
  --widget-w-4: 439.2px !important;
  --widget-h-2: 199.2px !important;
  --widget-h-4: 439.2px !important;
  --tile-w: 100% !important;
  --tile-h: 100% !important;
}

/* Hide desktop labels below widgets in preview */
.live-widget-inner :deep(.note-widget-label),
.live-widget-inner :deep(.weather-widget-label),
.live-widget-inner :deep(.countdown-widget-label),
.live-widget-inner :deep(.converter-widget-label),
.live-widget-inner :deep(.bookmarks-widget-label),
.live-widget-inner :deep(.finance-widget-label),
.live-widget-inner :deep(.poem-widget-label),
.live-widget-inner :deep(.quote-widget-label),
.live-widget-inner :deep(.todo-widget-label),
.live-widget-inner :deep(.offwork-widget-label),
.live-widget-inner :deep(.clipboard-widget-label),
.live-widget-inner :deep(.netspeed-widget-label),
.live-widget-inner :deep(.answers-widget-label),
.live-widget-inner :deep(.hotlist-widget-label),
.live-widget-inner :deep(.translator-widget-label),
.live-widget-inner :deep(.soundscape-widget-label),
.live-widget-inner :deep(.woodenfish-widget-label),
.live-widget-inner :deep(.music-widget-label),
.live-widget-inner :deep(.ip-widget-label),
.live-widget-inner :deep(.pomodoro-widget-label) {
  display: none !important;
}
</style>
