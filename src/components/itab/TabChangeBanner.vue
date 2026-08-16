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
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(18, 18, 18, 0.76);
  backdrop-filter: blur(30px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 20px 50px rgba(0, 0, 0, 0.45);
  pointer-events: none;
}

.banner-icon {
  font-size: 48px;
  color: #a0d0cb;
}

.banner-text {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
  letter-spacing: 1px;
}

/* Banner Transition */
.banner-fade-enter-active,
.banner-fade-leave-active {
  transition:
    opacity 250ms ease,
    transform 250ms cubic-bezier(0.16, 1, 0.3, 1);
}

.banner-fade-enter-from {
  opacity: 0;
  transform: translate(-50%, -40%) scale(0.92);
}

.banner-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -60%) scale(0.92);
}
</style>
