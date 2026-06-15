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
      <p class="promo-desc">{{ description }} (预览尺寸: {{ currentSize }})</p>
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
/* Styles are inherited from parent AddIconModal.vue */
</style>
