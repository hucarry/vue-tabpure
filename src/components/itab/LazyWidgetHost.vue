<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, type Component } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  widgetComponent: Component | null
  componentProps: Record<string, unknown>
  layoutSize: LayoutSize
  iconSize: number
}>()

const hostRef = ref<HTMLElement | null>(null)
const isMounted = ref(false)
let observer: IntersectionObserver | null = null

onMounted(() => {
  if (
    !hostRef.value ||
    typeof window === 'undefined' ||
    typeof window.IntersectionObserver !== 'function'
  ) {
    isMounted.value = true
    return
  }

  observer = new window.IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return
      isMounted.value = true
      observer?.disconnect()
      observer = null
    },
    {
      // Mount widgets shortly before they enter the scroll viewport so normal
      // scrolling does not reveal an empty tile, without mounting every widget
      // during the initial new-tab render.
      rootMargin: '480px 0px',
    },
  )
  observer.observe(hostRef.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <div
    ref="hostRef"
    class="lazy-widget-host grid-content"
    :style="{ '--icon-unit-size': `${props.iconSize}px` }"
  >
    <component
      v-if="isMounted && props.widgetComponent"
      :is="props.widgetComponent"
      v-bind="props.componentProps"
      :layout-size="props.layoutSize"
      class="lazy-widget-content"
    />
  </div>
</template>

<style scoped>
.lazy-widget-host,
.lazy-widget-content {
  width: 100%;
  height: 100%;
}
</style>
