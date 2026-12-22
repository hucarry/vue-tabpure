<script setup lang="ts">
import { isKnownMaterialIcon } from '../../data/materialIconNames'

defineProps<{
  show: boolean
  icon: string
  name: string
}>()
</script>

<template>
  <Transition name="banner-fade">
    <div v-if="show" class="tab-change-banner" role="status" aria-live="polite">
      <svg class="banner-arc-svg" viewBox="0 0 104 104" aria-hidden="true">
        <defs>
          <path id="tab-banner-arc" d="M 22.3,96.9 A 82,82 0 0,1 96.9,22.3" />
        </defs>
        <text class="banner-arc-text">
          <textPath href="#tab-banner-arc" startOffset="50%" text-anchor="middle">
            {{ name }}
          </textPath>
        </text>
      </svg>
      <span class="material-symbols-outlined banner-icon">{{
        isKnownMaterialIcon(icon) ? icon : 'apps'
      }}</span>
    </div>
  </Transition>
</template>

<style scoped>
.tab-change-banner {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 104px;
  height: 104px;
  z-index: 1000;
  border-top-left-radius: 100%;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  border-left: 1px solid rgba(255, 255, 255, 0.12);
  background: radial-gradient(
    circle at 100% 100%,
    rgba(255, 255, 255, 0.12) 0%,
    rgba(255, 255, 255, 0.04) 100%
  );
  backdrop-filter: blur(14px);
  box-shadow: -4px -4px 16px rgba(0, 0, 0, 0.06);
  pointer-events: none;
  transform-origin: 100% 100%;
  overflow: hidden;
}

.banner-arc-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.banner-arc-text {
  font-size: 12px;
  font-weight: 500;
  fill: rgba(255, 255, 255, 0.78);
  letter-spacing: 1.5px;
}

.banner-icon {
  position: absolute;
  right: 16px;
  bottom: 16px;
  font-size: 22px;
  color: rgba(255, 255, 255, 0.72);
}

/* Banner Transition */
.banner-fade-enter-active,
.banner-fade-leave-active {
  transition:
    opacity 180ms ease,
    transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
}

.banner-fade-enter-from,
.banner-fade-leave-to {
  opacity: 0;
  transform: scale(0.85);
}
</style>
