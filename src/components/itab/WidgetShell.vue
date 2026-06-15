<script setup lang="ts">
import type { LayoutSize } from '../../types/itab'

defineProps<{
  layoutSize: LayoutSize
  title?: string
}>()
</script>

<template>
  <div class="widget-shell" :class="`widget-shell-${layoutSize}`">
    <slot></slot>
    <span v-if="title" class="widget-shell-label">{{ title }}</span>
  </div>
</template>

<style>
.widget-shell {
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));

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

/* 统一所有小组件标签的样式、垂直高度与水平居中对齐 */
.widget-shell-label {
  position: absolute !important;
  top: calc(100% + 0px) !important;
  left: var(--label-center-x) !important;
  transform: translateX(-50%) !important;
  margin: 0 !important;
  bottom: auto !important;
  right: auto !important;
  text-align: center !important;
  font-size: 11px !important;
  font-weight: bold !important;
  color: rgba(255, 255, 255, 0.72) !important;
  white-space: nowrap !important;
  pointer-events: none !important;
  line-height: 16px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  z-index: 10 !important;
}
</style>
