<script setup lang="ts">
defineProps<{
  show: boolean
  icon: string
  name: string
}>()
</script>

<template>
  <Transition name="banner-fade">
    <div v-if="show" class="tab-change-banner" role="status" aria-live="polite">
      <span class="material-symbols-outlined banner-icon">{{ icon }}</span>
      <span class="banner-text">{{ name }}</span>
    </div>
  </Transition>
</template>

<style scoped>
.tab-change-banner {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 24px 44px;
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(22px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.14);
  pointer-events: none;
}

.banner-icon {
  font-size: 48px;
  color: rgba(255, 255, 255, 0.88);
}

.banner-text {
  font-size: 18px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.92);
  letter-spacing: 1px;
}

/* Banner Transition */
.banner-fade-enter-active,
.banner-fade-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.banner-fade-enter-from,
.banner-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.97);
}
</style>
