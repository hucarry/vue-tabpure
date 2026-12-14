<script setup lang="ts">
import { onErrorCaptured, onBeforeUnmount, onMounted, ref, type Component } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  widgetComponent: Component | null
  componentProps: Record<string, unknown>
  layoutSize: LayoutSize
  iconSize: number
}>()

const hostRef = ref<HTMLElement | null>(null)
const isMounted = ref(false)
const hasError = ref(false)
const errorMessage = ref('')
let observer: IntersectionObserver | null = null

onErrorCaptured((err) => {
  hasError.value = true
  errorMessage.value = err instanceof Error ? err.message : '组件运行异常'
  return false
})

function retryRender() {
  hasError.value = false
  errorMessage.value = ''
}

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
    <div v-if="hasError" class="widget-error-fallback">
      <span class="material-symbols-outlined error-icon">warning</span>
      <span class="error-title">组件加载异常</span>
      <button class="retry-btn" type="button" @click="retryRender">重试</button>
    </div>
    <div v-else-if="!props.widgetComponent" class="widget-error-fallback widget-unavailable" role="status">
      <span>当前版本暂不支持此组件</span>
    </div>
    <component
      v-else-if="isMounted && props.widgetComponent"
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

.widget-error-fallback {
  width: 100%;
  height: 100%;
  border-radius: var(--widget-radius-1x1, 18px);
  background: var(--app-surface);
  backdrop-filter: blur(20px);
  border: 1px dashed rgba(239, 68, 68, 0.4);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 12px;
  color: #fca5a5;
  text-align: center;
  box-sizing: border-box;
}

.widget-unavailable {
  color: var(--app-text-secondary);
  font-size: 12px;
}

.error-icon {
  font-size: 24px;
  color: #f87171;
}

.error-title {
  font-size: 12px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.8);
}

.retry-btn {
  margin-top: 4px;
  padding: 3px 12px;
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.35);
  border-radius: 999px;
  color: #fff;
  font-size: 11px;
  cursor: pointer;
  transition: all 150ms ease;
}

.retry-btn:hover {
  background: rgba(239, 68, 68, 0.4);
  border-color: rgba(239, 68, 68, 0.6);
}
</style>
