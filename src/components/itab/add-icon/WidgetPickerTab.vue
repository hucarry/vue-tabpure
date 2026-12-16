<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { LayoutSize, WidgetId } from '../../../types/itab'
import {
  getWidgetDefinitionId,
  widgetDefinitions,
  widgetDefinitionsById,
  getAvailableWidget,
} from '../../../widgets/registry'
import { useItabStore } from '../../../stores/itab'
import { useWidgetPreferencesStore } from '../../../stores/widgetPreferences'
import { widgetCategoryLabels, widgetNetworkLabels } from '../../../widgets/metadata'
import WidgetPreviewCard from '../WidgetPreviewCard.vue'

const props = defineProps<{
  searchQuery: string
}>()

const emit = defineEmits<{
  'add-widget': [widgetId: WidgetId, size?: LayoutSize]
}>()

const store = useItabStore()
const preferences = useWidgetPreferencesStore()
const selectedWidgetCategory = ref('全部')
const selectedRelease = ref('可用')
const offlineOnly = ref(false)
const widgetCategories = ['全部', ...Object.values(widgetCategoryLabels)]
const releases = ['可用', '已发布', '实验性', '开发中']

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
    reducedMotionCache = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true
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
  const query = props.searchQuery.trim().toLowerCase()
  return widgetDefinitions.value
    .filter((widget) => {
      const available = !!getAvailableWidget(widget.id, preferences.experimentalEnabled)
      if (selectedRelease.value === '可用' && !available) return false
      if (selectedRelease.value === '已发布' && widget.status !== 'published') return false
      if (selectedRelease.value === '实验性' && widget.status !== 'experimental') return false
      if (selectedRelease.value === '开发中' && widget.status !== 'unreleased') return false
      if (
        selectedWidgetCategory.value !== '全部' &&
        widgetCategoryLabels[widget.category ?? 'tools'] !== selectedWidgetCategory.value
      )
        return false
      if (offlineOnly.value && widget.network !== 'offline') return false
      const text = [
        widget.title,
        widget.description,
        widget.id,
        ...(widget.keywords ?? []),
        widgetCategoryLabels[widget.category ?? 'tools'],
        widgetNetworkLabels[widget.network ?? 'required'],
      ]
        .join(' ')
        .toLowerCase()
      return text.includes(query)
    })
    .sort(
      (a, b) =>
        ({ published: 0, experimental: 1, unreleased: 2 })[a.status ?? 'published'] -
        { published: 0, experimental: 1, unreleased: 2 }[b.status ?? 'published'],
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

function handleAdd(widgetId: WidgetId, size?: LayoutSize) {
  if (!getAvailableWidget(widgetId, preferences.experimentalEnabled)) return
  emit('add-widget', widgetId, size)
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

    <div class="widget-filters">
      <label
        >发布状态
        <select v-model="selectedRelease" aria-label="小组件发布状态">
          <option v-for="release in releases" :key="release">{{ release }}</option>
        </select></label
      >
      <label><input v-model="offlineOnly" type="checkbox" />仅离线可用</label>
      <label
        ><input
          v-model="preferences.preferences.experimentalEnabled"
          type="checkbox"
        />启用实验性组件</label
      >
      <small>实验性组件默认关闭；关闭后已有实例保留数据并暂停运行。</small>
    </div>
    <!-- Main section divider / Title -->
    <div class="section-title-row">
      <span class="title-primary">{{
        filteredWidgets.length ? `共 ${filteredWidgets.length} 个小组件` : '没有匹配的小组件'
      }}</span>
    </div>

    <!-- Scrollable widgets grid -->
    <main class="modal-content-area">
      <details v-if="store.removedWidgets.length" class="detached">
        <summary>恢复已移除的组件（{{ store.removedWidgets.length }}）</summary>
        <button
          v-for="(id, index) of store.removedWidgets"
          :key="id"
          type="button"
          @click="emit('add-widget', id)"
        >
          恢复{{ widgetDefinitionsById[getWidgetDefinitionId(id)]?.title }} · {{ index + 1 }}
        </button>
      </details>
      <div class="widgets-cards-grid">
        <WidgetPreviewCard
          v-for="widget in filteredWidgets"
          :key="widget.id"
          :widget-id="widget.id"
          :title="widget.title"
          :description="widget.description"
          :widget-component="widget.status === 'published' ? widget.component : null"
          :initial-size-index="widget.supportedSizes?.indexOf(widget.defaultSize) ?? 0"
          :sizes="widget.supportedSizes ?? [widget.defaultSize]"
          :available="!!getAvailableWidget(widget.id, preferences.experimentalEnabled)"
          :network="widget.network"
          :category="widget.category"
          :status="widget.status"
          :get-widget-style="getWidgetStyle"
          @add="handleAdd"
        />
      </div>
    </main>
  </div>
</template>

<style scoped>
.widget-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 8px 32px;
  color: #374151;
  font-size: 12px;
}
.widget-filters label {
  display: flex;
  align-items: center;
  gap: 5px;
}
.widget-filters select {
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 4px;
  background: #fff;
  color: #17212b;
}
.widget-filters small {
  width: 100%;
  color: #64748b;
}
.detached {
  margin-bottom: 16px;
  color: var(--app-text-primary);
}
.detached summary,
.detached button {
  cursor: pointer;
}
.detached button {
  padding: 8px;
  border-radius: 9px;
  margin: 8px 8px 0 0;
  background: var(--app-surface-soft);
  color: inherit;
}
.widget-picker-tab {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.categories-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 32px 12px;
  overflow-x: auto;
  scrollbar-width: none;
}

.categories-bar::-webkit-scrollbar {
  display: none;
}

.category-btn {
  padding: 3px 11px;
  background: rgba(255, 255, 255, 0.55);
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 999px;
  color: #374151;
  font-size: 12px;
  line-height: 1.45;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color 150ms ease,
    border-color 150ms ease,
    color 150ms ease;
}

.category-btn:hover {
  background: rgba(255, 255, 255, 0.85);
  color: #111827;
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
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.title-primary {
  font-size: 18px;
  font-weight: 600;
  color: #111827;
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

  .category-btn {
    min-height: 44px;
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
