<script setup lang="ts">
import { computed } from 'vue'
import { GridItem, GridLayout } from 'grid-layout-plus'
import type { DesktopLayout, DesktopLayoutItem } from '../../types/itab'
const props = defineProps<{
  layout: DesktopLayout
  colNum: number
  rowHeight: number
  margin: [number, number]
  dragging: string
  group: string[]
  folderTarget: string
  indicator: string
}>()
defineEmits<{ menu: [event: MouseEvent, id: string] }>()
defineSlots<{ default(props: { item: DesktopLayoutItem }): unknown }>()
// Grid Layout Plus mutates its input on mount and on layout changes.
const renderLayout = computed(() => props.layout.map(({ i, x, y, w, h }) => ({ i, x, y, w, h })))
const destination = computed(() => {
  const item = props.layout.find((t) => t.i === props.dragging)
  if (!item) return
  const [gap, vertical] = props.margin
  const step = props.rowHeight + vertical
  return {
    left: `calc((100% - ${gap}px) * ${item.x / props.colNum} + ${gap}px)`,
    top: item.y * step + vertical + 'px',
    width: `calc((100% - ${gap}px) * ${(item.w - 1) / props.colNum} + var(--icon-w))`,
    height: `calc(${(item.h - 1) * step}px + var(--icon-w))`,
  }
})
</script>
<template>
  <GridLayout
    :layout="renderLayout"
    :col-num="colNum"
    :row-height="rowHeight"
    :margin="margin"
    :is-draggable="false"
    :is-resizable="false"
    :vertical-compact="false"
    :use-css-transforms="true"
    :class="{ 'drag-active': dragging }"
  >
    <div
      v-if="destination && indicator"
      class="drop-marker"
      aria-hidden="true"
      :style="destination"
    ></div>
    <GridItem
      v-for="item in renderLayout"
      :key="item.i"
      v-bind="item"
      class="office-grid-item"
      :data-desktop-item="String(item.i)"
      :data-folder-drop-active="folderTarget === item.i || undefined"
      :class="{
        lifted: dragging === item.i,
        companion: dragging !== item.i && group.includes(String(item.i)),
      }"
      @contextmenu.prevent.stop="item.i !== 'app:add' && $emit('menu', $event, String(item.i))"
    >
      <slot :item="item" />
      <span v-if="dragging === item.i && indicator" role="status" class="drag-label"
        >{{ group.length > 1 ? group.length + ' 项 · ' : '' }}{{ indicator }}</span
      >
    </GridItem>
  </GridLayout>
</template>
<style scoped>
.office-grid-item {
  display: flex;
  overflow: visible;
  border-radius: 24px;
  transition: transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1.1);
  touch-action: none;
}
.office-grid-item :deep(.grid-content) {
  width: 100%;
  height: 100%;
}
.drag-active .office-grid-item {
  pointer-events: none;
  user-select: none;
}
.office-grid-item.lifted {
  z-index: 500;
  transform: translate3d(var(--lift-x), var(--lift-y), 0) scale(1.06) !important;
  transform-origin: 35% 40%;
  transition: none !important;
  filter: drop-shadow(0 12px 14px #0005);
}
.lifted :deep(.jiggle-animation) {
  animation: none;
}
.companion {
  opacity: 0.48;
}
.drag-label {
  position: absolute;
  top: -5px;
  left: 0;
  white-space: nowrap;
  border-radius: 18px;
  background: #1658bf;
  color: white;
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  box-shadow: 0 2px 10px #0003;
  pointer-events: none;
}
.drop-marker {
  position: absolute;
  pointer-events: none;
  background: #ffffff30;
  box-shadow: inset 0 0 0 2px #ffffff80;
  border-radius: var(--widget-radius-1x1, 18px);
  transition:
    left 130ms ease,
    top 130ms ease;
}
.office-grid-item[data-folder-drop-active] :deep(.app-icon) {
  outline: 3px solid #acf8df;
  outline-offset: 3px;
  scale: 1.09;
}
@media (prefers-reduced-motion: reduce) {
  .office-grid-item,
  .drop-marker {
    transition: none !important;
  }
  .lifted {
    scale: 1;
  }
}
</style>
