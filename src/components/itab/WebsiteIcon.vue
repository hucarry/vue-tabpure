<script setup lang="ts">
import { ref, watch } from 'vue'
import type { AppLink } from '../../types/itab'
import { isStoredIcon, resolveIconImage } from '../../utils/iconImages'
import {
  cacheRemoteIcon,
  evictRemoteIconCache,
  getCachedRemoteIcon,
  getCachedRemoteIconSync,
  isCacheableRemoteIconUrl,
} from '../../utils/remoteIconCache'
import { isKnownMaterialIcon } from '../../data/materialIconNames'
const props = defineProps<{
  image?: string
  label: string
  imageFit?: AppLink['imageFit']
  imageBgColor?: string
  iconText?: string
  symbol?: string
}>()
const src = ref('')
const fellBackFromCache = ref(false)
watch(
  () => props.image,
  async (image, _, cleanup) => {
    let cancelled = false
    cleanup(() => {
      cancelled = true
    })
    fellBackFromCache.value = false
    src.value = ''
    if (!image) return
    if (isStoredIcon(image)) {
      const resolved = await resolveIconImage(image).catch(() => '')
      if (!cancelled) src.value = resolved
      return
    }
    if (!isCacheableRemoteIconUrl(image)) {
      src.value = image
      return
    }
    const memCached = getCachedRemoteIconSync(image)
    if (memCached) {
      src.value = memCached
      return
    }
    const cached = await getCachedRemoteIcon(image).catch(() => undefined)
    if (cancelled) return
    if (cached) {
      src.value = cached
      return
    }
    src.value = image
    void cacheRemoteIcon(image)
  },
  { immediate: true },
)

function handleImageError() {
  if (
    !fellBackFromCache.value &&
    src.value.startsWith('data:image/') &&
    isCacheableRemoteIconUrl(props.image)
  ) {
    fellBackFromCache.value = true
    void evictRemoteIconCache(props.image)
    src.value = props.image
    return
  }
  src.value = ''
}
</script>
<template>
  <span class="site-icon" :style="{ background: imageBgColor }">
    <img
      v-if="src"
      class="app-item-img"
      :style="{ objectFit: imageFit ?? 'contain' }"
      :src="src"
      :alt="label"
      referrerpolicy="no-referrer"
      draggable="false"
      @error="handleImageError"
    />
    <span v-else-if="symbol && isKnownMaterialIcon(symbol)" class="material-symbols-outlined">{{
      symbol
    }}</span>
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
</style>
