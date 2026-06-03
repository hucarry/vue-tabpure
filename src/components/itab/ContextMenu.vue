<script setup lang="ts">
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  x: number
  y: number
  activeSize: LayoutSize
}>()

const emit = defineEmits<{
  (e: 'selectSize', size: LayoutSize): void
}>()

const layoutOptions: LayoutSize[] = ['1x1', '1x2', '2x1', '2x2', '2x4']
</script>

<template>
  <div
    class="itab-context-menu"
    :style="{ left: `${props.x}px`, top: `${props.y}px` }"
    role="menu"
    @click.stop
    @contextmenu.prevent
  >
    <div class="context-menu-title">
      <span class="material-symbols-outlined">dashboard</span>
      <span>布局</span>
    </div>
    <div class="layout-size-list">
      <button
        v-for="option in layoutOptions"
        :key="option"
        class="layout-size-button"
        :class="{ 'layout-size-button-active': option === props.activeSize }"
        type="button"
        role="menuitem"
        @click="emit('selectSize', option)"
      >
        {{ option }}
      </button>
    </div>
  </div>
</template>
