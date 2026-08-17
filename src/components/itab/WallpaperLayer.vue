<script setup lang="ts">
import type { StyleValue } from 'vue'

defineProps<{
  wallpaperBackgroundStyle: StyleValue
  wallpaperMask: number
}>()
</script>

<template>
  <div class="wallpaper-layer" aria-hidden="true">
    <div class="wallpaper-background" :style="wallpaperBackgroundStyle"></div>
    <div
      class="wallpaper-mask"
      :style="{
        '--wallpaper-mask-alpha': wallpaperMask,
      }"
    ></div>
  </div>
</template>

<style scoped>
.wallpaper-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.wallpaper-background {
  position: absolute;
  inset: 0;
  z-index: 1;
  background:
    radial-gradient(circle at 86% 18%, rgba(253, 224, 71, 0.92) 0, transparent 34%),
    radial-gradient(circle at 9% 10%, rgba(134, 239, 172, 0.82) 0, transparent 34%),
    radial-gradient(circle at 47% 80%, rgba(13, 148, 136, 0.9) 0, transparent 57%),
    linear-gradient(135deg, #10213d 0%, #102b33 45%, #101827 100%);
  pointer-events: none;
  transition:
    filter 300ms ease,
    transform 300ms ease;
}

.wallpaper-mask {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background: rgb(var(--wallpaper-mask-rgb) / var(--wallpaper-mask-alpha, 0.28));
  transition: background-color 200ms ease;
}

:global(:root[data-theme='light']) .wallpaper-background {
  background:
    radial-gradient(circle at 82% 16%, rgba(253, 224, 71, 0.54) 0, transparent 34%),
    radial-gradient(circle at 10% 12%, rgba(110, 231, 183, 0.48) 0, transparent 36%),
    linear-gradient(135deg, #d9ece8 0%, #e8f3ed 48%, #e7edf4 100%);
}
</style>
