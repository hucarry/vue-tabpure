<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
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
const gridRoot = ref<HTMLElement | null>(null)
defineEmits<{ menu: [event: MouseEvent, id: string] }>()
defineSlots<{ default(props: { item: DesktopLayoutItem }): unknown }>()
let flipFrame = 0
let previousRects = new Map<string, DOMRect>()
const itemAnimations = new Map<HTMLElement, Animation>()
watch(
  () => props.layout,
  (_next, previous) => {
    if (!previous || !gridRoot.value) return
    previousRects = new Map(
      Array.from(gridRoot.value.querySelectorAll<HTMLElement>('[data-desktop-item]')).map(
        (element) => [element.dataset.desktopItem!, element.getBoundingClientRect()],
      ),
    )
    for (const animation of itemAnimations.values()) animation.cancel()
    itemAnimations.clear()
    if (flipFrame) cancelAnimationFrame(flipFrame)
    flipFrame = requestAnimationFrame(() => {
      flipFrame = 0
      const root = gridRoot.value
      if (!root || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        previousRects.clear()
        return
      }
      for (const element of root.querySelectorAll<HTMLElement>('[data-desktop-item]')) {
        const id = element.dataset.desktopItem!
        if (id === props.dragging) continue
        const before = previousRects.get(id)
        if (!before) continue
        const after = element.getBoundingClientRect()
        const dx = before.left - after.left
        const dy = before.top - after.top
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue
        itemAnimations.get(element)?.cancel()
        const animation = element.animate(
          [
            { transform: `translate3d(${dx}px, ${dy}px, 0)` },
            { transform: 'translate3d(0, 0, 0)' },
          ],
          {
            duration: props.dragging ? 110 : 160,
            easing: props.dragging
              ? 'cubic-bezier(0.2, 0.8, 0.2, 1)'
              : 'cubic-bezier(0.16, 1, 0.3, 1)',
          },
        )
        itemAnimations.set(element, animation)
        const clear = () => {
          if (itemAnimations.get(element) === animation) itemAnimations.delete(element)
        }
        animation.onfinish = clear
        animation.oncancel = clear
      }
      previousRects.clear()
    })
  },
  { flush: 'pre' },
)
onBeforeUnmount(() => {
  if (flipFrame) cancelAnimationFrame(flipFrame)
  for (const animation of itemAnimations.values()) animation.cancel()
  itemAnimations.clear()
})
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
const gridStyle = computed(() => ({
  '--desktop-grid-columns': props.colNum,
  '--desktop-grid-cell-height': `${props.rowHeight}px`,
  '--desktop-grid-column-gap': `${props.margin[0]}px`,
  '--desktop-grid-row-gap': `${props.margin[1]}px`,
}))
function itemStyle(item: DesktopLayoutItem) {
  return {
    gridColumn: `${item.x + 1} / span ${item.w}`,
    gridRow: `${item.y + 1} / span ${item.h}`,
  }
}
</script>
<template>
  <div ref="gridRoot" class="desktop-grid" :class="{ 'drag-active': dragging }" :style="gridStyle">
    <div
      v-if="destination && indicator"
      class="drop-marker"
      aria-hidden="true"
      :style="destination"
    ></div>
    <div
      v-for="item in layout"
      :key="item.i"
      class="office-grid-item"
      :style="itemStyle(item)"
      :data-desktop-item="String(item.i)"
      :data-folder-drop-active="folderTarget === item.i || undefined"
      :class="{
        lifted: dragging === item.i,
        companion: dragging !== item.i && group.includes(String(item.i)),
      }"
      @contextmenu.prevent.stop="item.i !== 'app:add' && $emit('menu', $event, String(item.i))"
    >
      <div class="desktop-grid-surface" :class="{ lifted: dragging === item.i }">
        <slot :item="item" />
        <span v-if="dragging === item.i && indicator" role="status" class="drag-label"
          >{{ group.length > 1 ? group.length + ' 项 · ' : '' }}{{ indicator }}</span
        >
      </div>
    </div>
  </div>
</template>
<style scoped>
.desktop-grid {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--desktop-grid-columns), minmax(0, 1fr));
  grid-auto-rows: var(--desktop-grid-cell-height);
  grid-auto-flow: row;
  box-sizing: border-box;
  padding: var(--desktop-grid-row-gap) var(--desktop-grid-column-gap);
  column-gap: var(--desktop-grid-column-gap);
  row-gap: var(--desktop-grid-row-gap);
}
.office-grid-item {
  position: relative;
  z-index: 1;
  display: flex;
  min-width: 0;
  min-height: 0;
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
  transform: translate3d(var(--lift-x), var(--lift-y), 0) !important;
  transition: none !important;
  will-change: transform;
}
.desktop-grid-surface {
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  transform-origin: 35% 40%;
  transition:
    transform 180ms cubic-bezier(0.16, 1, 0.3, 1),
    filter 180ms ease-out;
}
.office-grid-item[data-desktop-pressed] .desktop-grid-surface {
  transform: scale(0.96);
  transition-duration: 90ms;
}
.desktop-grid-surface.lifted {
  transform: scale(1.055);
  filter: drop-shadow(0 12px 14px #0005);
}
.office-grid-item.lifted .desktop-grid-surface {
  pointer-events: none;
  user-select: none;
}
.desktop-grid-surface.lifted :deep(.jiggle-animation) {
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
  z-index: 0;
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
  .drop-marker,
  .desktop-grid-surface {
    transition: none !important;
  }
  .desktop-grid-surface.lifted {
    transform: none;
    filter: none;
  }
}
</style>
