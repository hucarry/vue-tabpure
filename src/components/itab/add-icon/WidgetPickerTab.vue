<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { LayoutSize, WidgetId } from '../../../types/itab'
import {
  widgetDefinitions,
  widgetDefinitionsById,
  widgetComponentRegistry,
} from '../../../widgets/registry'
import WidgetPreviewCard from '../WidgetPreviewCard.vue'

const props = defineProps<{
  searchQuery: string
}>()

const emit = defineEmits<{
  'add-widget': [widgetId: WidgetId]
}>()

const selectedWidgetCategory = ref('探索')
const widgetCategories = ['探索', '全部', '效率', '工具', '开发', '设计', '创意', '娱乐', '其他']

const sizes: LayoutSize[] = ['1x1', '1x2', '2x1', '2x2', '2x4']

function resetTiltPreview(preview: HTMLElement) {
  preview.style.setProperty('--preview-tilt-rotate-x', '0deg')
  preview.style.setProperty('--preview-tilt-rotate-y', '0deg')
}

function resetTiltPreviews() {
  document.querySelectorAll<HTMLElement>('.live-widget-inner').forEach(resetTiltPreview)
}

function getTiltPreviewFromEvent(event: PointerEvent) {
  const target = event.target
  if (!(target instanceof Element)) return null
  return target.closest<HTMLElement>('.live-widget-inner')
}

let reducedMotionCache: boolean | null = null
function prefersReducedMotion() {
  if (reducedMotionCache === null) {
    reducedMotionCache = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }
  return reducedMotionCache
}

function handleTiltPointerMove(event: PointerEvent) {
  if (prefersReducedMotion()) return

  const preview = getTiltPreviewFromEvent(event)
  if (!preview) return

  const rect = preview.getBoundingClientRect()
  const offsetX = (event.clientX - rect.left) / rect.width - 0.5
  const offsetY = (event.clientY - rect.top) / rect.height - 0.5
  const maxRotate = 9

  preview.style.setProperty('--preview-tilt-rotate-x', `${(-offsetY * maxRotate).toFixed(2)}deg`)
  preview.style.setProperty('--preview-tilt-rotate-y', `${(offsetX * maxRotate).toFixed(2)}deg`)
}

function handleTiltPointerOut(event: PointerEvent) {
  const preview = getTiltPreviewFromEvent(event)
  if (!preview) return
  if (event.relatedTarget instanceof Node && preview.contains(event.relatedTarget)) return

  resetTiltPreview(preview)
}

onMounted(() => {
  if (typeof document !== 'undefined' && !prefersReducedMotion()) {
    document.addEventListener('pointermove', handleTiltPointerMove)
    document.addEventListener('pointerout', handleTiltPointerOut)
  }
})

onUnmounted(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('pointermove', handleTiltPointerMove)
    document.removeEventListener('pointerout', handleTiltPointerOut)
    resetTiltPreviews()
  }
})

const filteredWidgets = computed(() => {
  if (!props.searchQuery) return widgetDefinitions
  const query = props.searchQuery.toLowerCase()
  return widgetDefinitions.filter(
    (w) => w.title.toLowerCase().includes(query) || w.description.toLowerCase().includes(query),
  )
})

function getWidgetStyle(size: LayoutSize) {
  const widgetDimensions: Record<LayoutSize, { w: number; h: number }> = {
    '1x1': { w: 79.2, h: 79.2 },
    '1x2': { w: 199.2, h: 79.2 },
    '2x1': { w: 79.2, h: 199.2 },
    '2x2': { w: 199.2, h: 199.2 },
    '2x4': { w: 439.2, h: 199.2 },
  }

  const previewBounds: Record<LayoutSize, { width: number; height: number }> = {
    '1x1': { width: 66, height: 66 },
    '1x2': { width: 170, height: 66 },
    '2x1': { width: 78, height: 140 },
    '2x2': { width: 140, height: 140 },
    '2x4': { width: 340, height: 140 },
  }

  const { w, h } = widgetDimensions[size]
  const { width: maxW, height: maxH } = previewBounds[size]
  const scale = Math.min(maxW / w, maxH / h)

  return {
    width: `${w}px`,
    height: `${h}px`,
    transform: `rotateX(var(--preview-tilt-rotate-x, 0deg)) rotateY(var(--preview-tilt-rotate-y, 0deg)) scale(${scale}) translateZ(0)`,
    transformOrigin: 'center center',
  }
}

function handleAdd(widgetId: WidgetId) {
  if (widgetDefinitionsById[widgetId]?.status === 'unreleased') return
  emit('add-widget', widgetId)
}
</script>

<template>
  <div class="widget-picker-tab">
    <!-- Horizontal navigation filter bar -->
    <nav class="categories-bar">
      <button
        v-for="cat in widgetCategories"
        :key="cat"
        class="category-btn"
        :class="{ active: selectedWidgetCategory === cat }"
        type="button"
        @click="selectedWidgetCategory = cat"
      >
        {{ cat }}
      </button>
    </nav>

    <!-- Main section divider / Title -->
    <div class="section-title-row">
      <span class="title-primary">今日推荐</span>
      <span class="title-secondary">最近更新</span>
      <span class="title-secondary">最受欢迎</span>
      <button class="refresh-btn" type="button">
        <span class="material-symbols-outlined refresh-icon">refresh</span>
        <span>换一批</span>
      </button>
    </div>

    <!-- Scrollable widgets grid -->
    <main class="modal-content-area">
      <div class="widgets-cards-grid">
        <WidgetPreviewCard
          v-for="widget in filteredWidgets"
          :key="widget.id"
          :widget-id="widget.id"
          :title="widget.title"
          :description="widget.description"
          :widget-component="widgetComponentRegistry[widget.id]"
          :sizes="sizes"
          :status="widget.status"
          :get-widget-style="getWidgetStyle"
          @add="handleAdd"
        />
      </div>
    </main>
  </div>
</template>

<style scoped>
.widget-picker-tab {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.categories-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 32px 16px;
  overflow-x: auto;
  scrollbar-width: none;
}

.categories-bar::-webkit-scrollbar {
  display: none;
}

.category-btn {
  padding: 6px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.03);
  border-radius: 999px;
  color: rgba(255, 255, 255, 0.75);
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color 150ms ease,
    border-color 150ms ease,
    color 150ms ease;
}

.category-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.category-btn.active {
  background: #3b82f6;
  border-color: #2563eb;
  color: #fff;
  box-shadow: 0 4px 14px rgba(59, 130, 246, 0.35);
}

.section-title-row {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 8px 32px 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.title-primary {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
}

.title-secondary {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.45);
  cursor: pointer;
  transition: color 150ms ease;
}

.title-secondary:hover {
  color: rgba(255, 255, 255, 0.85);
}

.refresh-btn {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
  cursor: pointer;
  transition: color 150ms;
}

.refresh-btn:hover {
  color: #fff;
}

.refresh-icon {
  font-size: 18px;
}

.modal-content-area {
  flex: 1;
  padding: 24px 32px;
  overflow-y: auto;
  overflow-x: hidden;
}

.widgets-cards-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-auto-rows: 290px;
  align-items: stretch;
  gap: 24px;
}

@media (max-width: 720px) {
  .categories-bar,
  .section-title-row {
    padding-inline: 14px;
  }

  .category-btn,
  .refresh-btn {
    min-height: 44px;
  }

  .title-secondary {
    display: none;
  }

  .modal-content-area {
    padding: 16px 14px 24px;
  }

  .widgets-cards-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
}
</style>
