<script setup lang="ts">
import StatusButton from './StatusButton.vue'

defineProps<{
  isSimpleMode: boolean
  showWallpaperSwitch: boolean
  isSwitchingWallpaper: boolean
}>()

defineEmits<{
  toggleSimpleMode: []
  switchWallpaper: []
}>()
</script>

<template>
  <div class="top-action-cluster">
    <StatusButton
      :is-simple-mode="isSimpleMode"
      @toggle-simple-mode="$emit('toggleSimpleMode')"
    />
    <button
      v-if="showWallpaperSwitch"
      class="wallpaper-switch-btn"
      :class="{ 'is-switching': isSwitchingWallpaper }"
      type="button"
      :disabled="isSwitchingWallpaper"
      :title="isSwitchingWallpaper ? '正在切换在线壁纸' : '在线切换壁纸'"
      :aria-label="isSwitchingWallpaper ? '正在切换在线壁纸' : '在线切换壁纸'"
      @click="$emit('switchWallpaper')"
    >
      <span class="material-symbols-outlined">wallpaper</span>
    </button>
  </div>
</template>

<style scoped>
.top-action-cluster {
  grid-row: 1;
  justify-self: end;
  position: relative;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 10px;
}

.top-action-cluster :deep(.status-button) {
  grid-row: auto;
  justify-self: auto;
}

.wallpaper-switch-btn {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.86);
  cursor: pointer;
  backdrop-filter: blur(36px);
  transition:
    background 220ms ease,
    transform 220ms ease,
    opacity 160ms ease;
}

.wallpaper-switch-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: scale(1.05);
}

.wallpaper-switch-btn:disabled {
  cursor: not-allowed;
  opacity: 0.68;
}

.wallpaper-switch-btn .material-symbols-outlined {
  font-size: 22px;
  font-variation-settings:
    'FILL' 1,
    'wght' 300,
    'GRAD' 0,
    'opsz' 24;
}

.wallpaper-switch-btn.is-switching .material-symbols-outlined {
  animation: wallpaper-spin 900ms linear infinite;
}

@keyframes wallpaper-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 720px) {
  .top-action-cluster {
    position: absolute;
    top: 12px;
    right: 12px;
    gap: 8px;
  }

  .top-action-cluster :deep(.status-button),
  .wallpaper-switch-btn {
    width: 44px !important;
    height: 44px !important;
  }

  .top-action-cluster :deep(.status-button) .material-symbols-outlined,
  .wallpaper-switch-btn .material-symbols-outlined {
    font-size: 18px !important;
  }
}
</style>
