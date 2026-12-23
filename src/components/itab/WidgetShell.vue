<script setup lang="ts">
import type { LayoutSize } from '../../types/itab'
import { useWidgetClick } from '../../composables/useWidgetClick'

defineProps<{
  layoutSize: LayoutSize
  title?: string
}>()

const emit = defineEmits<{
  click: [event: PointerEvent]
  dblclick: [event: PointerEvent]
}>()

const {
  onPointerDown: handlePointerDown,
  onPointerMove: handlePointerMove,
  onPointerUp: handlePointerUp,
} = useWidgetClick(
  (event) => {
    emit('click', event)
  },
  (event) => {
    emit('dblclick', event)
  },
)
</script>

<template>
  <div
    class="widget-shell"
    :class="`widget-shell-${layoutSize}`"
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="handlePointerUp"
  >
    <slot></slot>
    <span v-if="title" class="widget-shell-label">{{ title }}</span>
  </div>
</template>

<style>
.widget-shell {
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --col-w: calc((100cqw - (var(--col-num) - 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(
    min(3, var(--col-num) - 1) * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w)
  );
  --widget-h-2: calc(
    1 * (var(--icon-base-h, 88px) + var(--grid-vertical-gap, var(--grid-row-gap))) + var(--icon-w)
  );

  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2) !important;
  --widget-radius: var(--widget-radius-1x1, 18.4px);

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
}

/* 🎨 统一小组件基础样式 - 自动应用到所有小组件根元素 */
.widget-shell > :first-child {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  border-radius: var(--widget-radius) !important;
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;

  /* 默认毛玻璃背景 - 各组件可覆盖 */
  background: var(--app-surface);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid var(--app-border);

  /* 统一阴影和过渡效果 */
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.15),
    0 12px 36px rgba(0, 0, 0, 0.25);
  transition:
    transform 220ms ease,
    box-shadow 220ms ease,
    filter 220ms ease;

  /* 统一文本和交互 */
  color: var(--app-text-primary);
  user-select: none;
  cursor: pointer;
  touch-action: none;
}

/* 统一 hover 效果 */
.widget-shell > :first-child:hover {
  transform: translateY(-2px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 18px 48px rgba(0, 0, 0, 0.35);
  filter: saturate(1.05) brightness(1.05);
}

/* 尺寸特定覆盖 */
.widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --widget-radius: var(--widget-radius-1x1, 18.4px);
}
.widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
  --widget-radius: var(--widget-radius-1x2, 28px);
}
.widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
  --widget-radius: var(--widget-radius-2x1, 30px);
}
.widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
  --widget-radius: var(--widget-radius-2x2, 32px);
}
.widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
  --widget-radius: var(--widget-radius-2x4, 32px);
}

@supports not (corner-shape: squircle) {
  .widget-shell-1x2,
  .widget-shell-2x1,
  .widget-shell-2x2,
  .widget-shell-2x4 {
    --widget-radius: min(var(--widget-radius-2x2, 32px), 20px);
  }
}

@media (max-width: 720px) {
  .widget-shell > :first-child {
    cursor: default;
  }

  .widget-shell > :first-child * {
    pointer-events: none !important;
  }
}

/* 统一所有小组件标签的样式、垂直高度与水平居中对齐 */
.widget-shell-label {
  position: absolute !important;
  top: calc(var(--tile-h) + var(--app-icon-label-gap, 6px)) !important;
  left: var(--label-center-x) !important;
  transform: translateX(-50%) !important;
  margin: 0 !important;
  bottom: auto !important;
  right: auto !important;
  padding: 0 7px !important;
  border-radius: 999px !important;
  background: rgba(0, 0, 0, 0.2) !important;
  border: 0 !important;
  text-align: center !important;
  font-size: var(--app-icon-text-size, 11.2px) !important;
  font-weight: 500 !important;
  letter-spacing: 0.03em !important;
  color: var(--app-icon-name-color, rgba(255, 255, 255, 0.88)) !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45) !important;
  white-space: nowrap !important;
  pointer-events: none !important;
  line-height: 17.6px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  z-index: 10 !important;
}
</style>
