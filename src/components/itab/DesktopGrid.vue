<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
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
const emit = defineEmits<{ menu: [event: MouseEvent, id: string] }>()
defineSlots<{ default(props: { item: DesktopLayoutItem }): unknown }>()

let longPressTimer: ReturnType<typeof setTimeout> | undefined
let longPressStart: { x: number; y: number; id: string } | null = null
let suppressClickUntil = 0

function clearLongPress() {
  if (longPressTimer !== undefined) {
    clearTimeout(longPressTimer)
    longPressTimer = undefined
  }
  longPressStart = null
}

function handleTouchPointerDown(event: PointerEvent, itemId: string) {
  if (event.pointerType !== 'touch' || itemId === 'app:add' || props.dragging) return
  const target = event.target as HTMLElement | null
  if (target?.closest('input, textarea, select, button.delete-btn-overlay')) return

  clearLongPress()
  const { clientX, clientY } = event
  longPressStart = { x: clientX, y: clientY, id: itemId }
  longPressTimer = setTimeout(() => {
    longPressTimer = undefined
    const active = longPressStart
    longPressStart = null
    if (!active || props.dragging) return
    suppressClickUntil = Date.now() + 450
    const syntheticEvent =
      typeof MouseEvent !== 'undefined'
        ? new MouseEvent('contextmenu', {
            clientX: active.x,
            clientY: active.y,
            bubbles: true,
            cancelable: true,
          })
        : ({ clientX: active.x, clientY: active.y } as MouseEvent)
    emit('menu', syntheticEvent, active.id)
  }, 480)
}

function handleTouchPointerMove(event: PointerEvent) {
  if (!longPressStart || event.pointerType !== 'touch') return
  if (
    props.dragging ||
    Math.hypot(event.clientX - longPressStart.x, event.clientY - longPressStart.y) > 8
  ) {
    clearLongPress()
  }
}

function handleGridClickCapture(event: MouseEvent) {
  if (Date.now() < suppressClickUntil) {
    event.preventDefault()
    event.stopPropagation()
  }
}
const liftedOrigin = shallowRef<DesktopLayoutItem>()
const dragOrder = shallowRef<Map<string, number>>()
watch(
  () => props.dragging,
  (id) => {
    liftedOrigin.value = id ? props.layout.find((t) => String(t.i) === id) : undefined
    dragOrder.value = id ? new Map(props.layout.map((t, index) => [String(t.i), index])) : undefined
  },
  { flush: 'sync' },
)
const renderedLayout = computed(() => {
  const order = dragOrder.value
  if (!order) return props.layout
  return [...props.layout].sort(
    (a, b) => (order.get(String(a.i)) ?? 0) - (order.get(String(b.i)) ?? 0),
  )
})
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
  },
  { flush: 'pre' },
)
watch(
  () => props.layout,
  () => {
    const root = gridRoot.value
    if (!root || !previousRects.size) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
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
        [{ transform: `translate3d(${dx}px, ${dy}px, 0)` }, { transform: 'translate3d(0, 0, 0)' }],
        {
          duration: props.dragging ? 150 : 180,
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
  },
  { flush: 'post' },
)
onBeforeUnmount(() => {
  clearLongPress()
  for (const animation of itemAnimations.values()) animation.cancel()
  itemAnimations.clear()
})
const destination = computed(() => {
  const item = props.layout.find((t) => t.i === props.dragging)
  if (!item) return
  const [gap, vertical] = props.margin
  const step = props.rowHeight + vertical
  const isWidget = item.w > 1 || item.h > 1 || !String(item.i).startsWith('app:')
  const gridWidth = gridRoot.value?.clientWidth ?? 0
  const yPx = item.y * step + vertical
  const positionStyle =
    gridWidth > gap
      ? {
          left: '0px',
          top: '0px',
          transform: `translate3d(${((gridWidth - gap) / props.colNum) * item.x + gap}px, ${yPx}px, 0)`,
        }
      : {
          left: `calc((100% - ${gap}px) * ${item.x / props.colNum} + ${gap}px)`,
          top: `${yPx}px`,
        }
  return {
    ...positionStyle,
    width: isWidget
      ? `calc((100% - ${gap}px) * ${item.w / props.colNum} - ${gap}px)`
      : `calc((100% - ${gap}px) * ${(item.w - 1) / props.colNum} + var(--icon-w))`,
    height: isWidget
      ? `${item.h * step - vertical}px`
      : `calc(${(item.h - 1) * step}px + var(--icon-w))`,
    borderRadius: isWidget ? `var(--widget-radius-${item.w}x${item.h}, 22px)` : undefined,
  }
})
const gridStyle = computed(() => ({
  '--desktop-grid-columns': props.colNum,
  '--desktop-grid-cell-height': `${props.rowHeight}px`,
  '--desktop-grid-column-gap': `${props.margin[0]}px`,
  '--desktop-grid-row-gap': `${props.margin[1]}px`,
}))
function itemStyle(item: DesktopLayoutItem) {
  const cell =
    props.dragging && String(item.i) === props.dragging && liftedOrigin.value
      ? liftedOrigin.value
      : item
  return {
    gridColumn: `${cell.x + 1} / span ${cell.w}`,
    gridRow: `${cell.y + 1} / span ${cell.h}`,
  }
}
</script>
<template>
  <div
    ref="gridRoot"
    class="desktop-grid"
    :class="{ 'drag-active': dragging }"
    :style="gridStyle"
    @click.capture="handleGridClickCapture"
  >
    <div
      v-if="destination && indicator && !folderTarget"
      class="drop-marker"
      aria-hidden="true"
      :style="destination"
    ></div>
    <div
      v-for="item in renderedLayout"
      :key="item.i"
      class="office-grid-item"
      :style="itemStyle(item)"
      :data-desktop-item="String(item.i)"
      :data-folder-drop-active="folderTarget === item.i || undefined"
      :class="{
        lifted: dragging === item.i,
        companion: dragging !== item.i && group.includes(String(item.i)),
      }"
      @pointerdown="handleTouchPointerDown($event, String(item.i))"
      @pointermove="handleTouchPointerMove"
      @pointerup="clearLongPress"
      @pointercancel="clearLongPress"
      @contextmenu.prevent.stop="item.i !== 'app:add' && emit('menu', $event, String(item.i))"
    >
      <div
        class="desktop-grid-surface"
        :class="{
          lifted: dragging === item.i,
          'merging-into-folder': dragging === item.i && folderTarget,
        }"
      >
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
  contain: layout style;
  transform: translate3d(0, 0, 0);
  backface-visibility: hidden;
  touch-action: none;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
}
.office-grid-item :deep(*:not(input):not(textarea)) {
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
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
  transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1);
}

@media (max-width: 720px) {
  .office-grid-item[data-desktop-item='app:add'] {
    display: none;
  }
}
.office-grid-item[data-desktop-pressed] .desktop-grid-surface {
  transform: scale(0.96);
  transition-duration: 90ms;
}
.desktop-grid-surface.lifted {
  transform: scale(1.06);
  opacity: 0.94;
}
.desktop-grid-surface.lifted.merging-into-folder {
  transform: scale(0.86);
  opacity: 0.96;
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
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  white-space: nowrap;
  clip-path: inset(50%);
  pointer-events: none;
}
.drop-marker {
  position: absolute;
  z-index: 0;
  pointer-events: none;
  background: #ffffff30;
  box-shadow: inset 0 0 0 2px #ffffff80;
  border-radius: var(--widget-radius-1x1, 18px);
  will-change: transform;
  transition:
    transform 130ms cubic-bezier(0.2, 0.8, 0.2, 1),
    width 130ms ease,
    height 130ms ease;
}
.office-grid-item[data-folder-drop-active] :deep(.app-link::before) {
  background: rgba(255, 255, 255, 0.24);
  backdrop-filter: blur(18px) saturate(150%);
  -webkit-backdrop-filter: blur(18px) saturate(150%);
  border-radius: var(--widget-radius-1x1, 18.4px);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.34),
    0 10px 26px rgba(0, 0, 0, 0.22);
  transform: scale(1.16);
  transition:
    transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1),
    background-color 200ms ease;
}
.office-grid-item[data-folder-drop-active] :deep(.app-icon) {
  transform: scale(0.82);
  transition: transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1);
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
