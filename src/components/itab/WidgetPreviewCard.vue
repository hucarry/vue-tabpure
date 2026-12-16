<script setup lang="ts">
import { provideWidgetContext } from '../../composables/useWidgetRuntime'
import { computed, ref, watch } from 'vue'
import type {
  LayoutSize,
  WidgetId,
  WidgetReleaseStatus,
  WidgetCategory,
  WidgetNetwork,
} from '../../types/itab'

import { widgetCategoryLabels, widgetNetworkLabels } from '../../widgets/metadata'

provideWidgetContext({ preview: true })
const props = withDefaults(
  defineProps<{
    widgetId: WidgetId
    title: string
    description: string
    widgetComponent: any
    sizes: LayoutSize[]
    status?: WidgetReleaseStatus
    available?: boolean
    category?: WidgetCategory
    network?: WidgetNetwork
    initialSizeIndex?: number
    hotCount?: string
    getWidgetStyle: (size: LayoutSize) => Record<string, string>
  }>(),
  {
    status: 'published',
    available: undefined,
  },
)

const emit = defineEmits<{
  add: [widgetId: WidgetId, size?: LayoutSize]
}>()

const sizeIndex = ref(Math.min(props.initialSizeIndex ?? 0, Math.max(0, props.sizes.length - 1)))
watch(
  () => props.sizes,
  () => {
    sizeIndex.value = Math.min(sizeIndex.value, Math.max(0, props.sizes.length - 1))
  },
)
const canAdd = computed(() => props.available ?? props.status === 'published')

const isUnreleased = computed(() => props.status === 'unreleased')
const currentSize = computed(() => props.sizes[sizeIndex.value] ?? '2x2')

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
  if (!canAdd.value) return
  emit('add', props.widgetId, currentSize.value)
}
</script>

<template>
  <div class="widget-promo-card" :class="{ 'is-unreleased': isUnreleased }">
    <div class="promo-card-info">
      <div class="promo-title-row">
        <h4 class="promo-title">{{ title }}</h4>
        <span v-if="status === 'experimental'" class="unreleased-badge">实验性</span>
        <span v-if="isUnreleased" class="unreleased-badge">未发布</span>
      </div>
      <small class="widget-metadata"
        >{{ category ? widgetCategoryLabels[category] : '工具' }} ·
        {{ network ? widgetNetworkLabels[network] : '网络能力未声明' }}</small
      >
      <p class="promo-desc">{{ description }}</p>
    </div>

    <div class="promo-card-preview-area">
      <button class="arrow-btn left-arrow" type="button" @click="handlePrevSize">
        <span class="material-symbols-outlined">chevron_left</span>
      </button>

      <div class="preview-device-mock live-widget-preview">
        <span v-if="!isUnreleased" class="plus-overlay-badge">
          <span class="material-symbols-outlined">add</span>
        </span>
        <div class="live-widget-wrapper">
          <div
            v-if="widgetComponent"
            class="live-widget-inner"
            inert
            :style="getWidgetStyle(currentSize)"
          >
            <component :is="widgetComponent" :layout-size="currentSize" :preview="true" />
          </div>
          <div v-else class="unreleased-placeholder">
            <span class="material-symbols-outlined">construction</span>
            <span>{{
              status === 'experimental'
                ? canAdd
                  ? '实验组件，添加后体验'
                  : '启用实验性开关后可添加'
                : '开发中，敬请期待'
            }}</span>
          </div>
        </div>
      </div>

      <button class="arrow-btn right-arrow" type="button" @click="handleNextSize">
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
      <span v-if="hotCount" class="fire-hot">
        <span class="material-symbols-outlined fire-icon">local_fire_department</span>
        <span>{{ hotCount }}</span>
      </span>
      <span v-else class="fire-hot">{{ currentSize }}</span>
      <button class="add-widget-promo-btn" type="button" :disabled="!canAdd" @click="handleAdd">
        {{ canAdd ? '添加' : status === 'experimental' ? '未启用' : '未发布' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.widget-metadata {
  font-size: 11px;
  color: #475569;
}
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
    0 8px 32px rgba(0, 0, 0, 0.1),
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
  transition:
    transform 180ms ease,
    box-shadow 180ms ease;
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
  transition:
    background 200ms ease,
    transform 200ms ease;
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
.live-widget-inner :deep(.widget-shell) {
  --col-w: 88px !important;
  --widget-w-2: 199.2px !important;
  --widget-w-4: 439.2px !important;
  --widget-h-2: 199.2px !important;
  --widget-h-4: 439.2px !important;
  --tile-w: 100% !important;
  --tile-h: 100% !important;
}

/* Hide desktop labels below widgets in preview */
.live-widget-inner :deep(.widget-shell-label) {
  display: none !important;
}

.promo-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.unreleased-badge {
  flex-shrink: 0;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: #b45309;
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid rgba(245, 158, 11, 0.35);
}

.widget-promo-card.is-unreleased {
  opacity: 0.88;
}

.add-widget-promo-btn:disabled {
  background: rgba(148, 163, 184, 0.35);
  color: rgba(51, 65, 85, 0.8);
  cursor: not-allowed;
  box-shadow: none;
  transform: none;
}

.unreleased-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: rgba(71, 85, 105, 0.85);
  font-size: 12px;
  font-weight: 500;
}
</style>
