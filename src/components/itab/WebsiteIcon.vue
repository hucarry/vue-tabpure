<script setup lang="ts">
import { ref, watch } from 'vue'
import type { AppLink } from '../../types/itab'
import { isStoredIcon, resolveIconImage } from '../../utils/iconImages'
const props = defineProps<{
  image?: string
  label: string
  imageFit?: AppLink['imageFit']
  imageBgColor?: string
  iconText?: string
  symbol?: string
}>()
const src = ref('')
watch(
  () => props.image,
  async (image, _, cleanup) => {
    let cancelled = false
    cleanup(() => {
      cancelled = true
    })
    src.value = ''
    if (!image) return
    if (!isStoredIcon(image)) {
      src.value = image
      return
    }
    const resolved = await resolveIconImage(image).catch(() => '')
    if (!cancelled) src.value = resolved
  },
  { immediate: true },
)
</script>
<template>
  <span class="site-icon" :style="{ background: imageBgColor }">
    <img
      v-if="src"
      class="app-item-img"
      :class="{
        'app-item-img-padded':
          imageBgColor && imageBgColor !== 'transparent' && (imageFit ?? 'contain') === 'contain',
      }"
      :style="{ objectFit: imageFit ?? 'contain' }"
      :src="src"
      :alt="label"
      referrerpolicy="no-referrer"
      draggable="false"
      @error="src = ''"
    />
    <span v-else-if="symbol" class="material-symbols-outlined">{{ symbol }}</span>
    <span v-else class="icon-text">{{ iconText || label.slice(0, 1) }}</span>
  </span>
</template>
<style scoped>
.site-icon {
  display: grid;
  place-items: center;
  overflow: hidden;
  width: 100%;
  height: 100%;
  min-height: 0;
  min-width: 0;
  pointer-events: none;
  user-select: none;
  border-radius: inherit;
  color: inherit;
}
.app-item-img {
  display: block;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
}
.app-item-img-padded {
  padding: calc(var(--icon-w, 100%) * 0.18);
}
</style>
