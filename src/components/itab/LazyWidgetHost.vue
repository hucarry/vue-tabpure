<script setup lang="ts">
import { onErrorCaptured, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { provideWidgetRuntime, provideWidgetContext } from '../../composables/useWidgetRuntime'
import type { LayoutSize, WidgetNetwork } from '../../types/itab'

import { useNetwork } from '@vueuse/core'
import WidgetState from './WidgetState.vue'

const props = defineProps<{
  widgetComponent: Component | null
  componentProps: Record<string, unknown>
  layoutSize: LayoutSize
  iconSize: number
  paused?: boolean
  network?: WidgetNetwork
  experimentalBlocked?: boolean
}>()

const { isOnline } = useNetwork()
const runtime = provideWidgetRuntime()
const context = {
  preview: false,
  get widgetId() {
    const id = props.componentProps.widgetId
    return typeof id === 'string' ? id : undefined
  },
}
provideWidgetContext(context)
const renderKey = ref(0)
watch(
  () => [
    context.widgetId,
    props.widgetComponent,
    props.paused,
    props.experimentalBlocked,
    props.network === 'required' && !isOnline.value,
  ],
  ([id], [previousId]) => {
    if (id !== previousId) runtime.protected.value = false
    hasError.value = false
    runtime.loading.value = false
    if (!runtime.protected.value) {
      runtime.error.value = ''
      runtime.retry.value = undefined
    }
    renderKey.value++
  },
)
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
  runtime.error.value = ''
  runtime.retry.value = undefined
  renderKey.value++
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
    <WidgetState
      v-if="paused"
      title="此组件已暂停"
      message="在小组件设置中恢复；布局和数据已保留"
    />
    <WidgetState
      v-else-if="experimentalBlocked"
      title="实验性组件已关闭"
      message="开启实验性开关后可继续使用；数据已保留"
    />
    <WidgetState
      v-else-if="network === 'required' && !isOnline"
      title="当前处于离线状态"
      message="网络恢复后自动重新加载"
    />
    <div v-else-if="hasError" class="widget-error-fallback" role="alert">
      <span class="material-symbols-outlined error-icon" aria-hidden="true">warning</span>
      <span class="error-title">组件加载异常</span>
      <button class="retry-btn" type="button" aria-label="重试加载组件" @click="retryRender">
        重试
      </button>
    </div>
    <div
      v-else-if="!props.widgetComponent"
      class="widget-error-fallback widget-unavailable"
      role="status"
    >
      <span>当前版本暂不支持此组件</span>
    </div>
    <div v-else-if="runtime.protected.value" class="widget-protected-state">
      <WidgetState
        title="组件数据已保护"
        :message="runtime.error.value || '数据无法安全读取，请升级程序或从有效备份恢复。'"
      />
    </div>
    <div v-else-if="isMounted && props.widgetComponent" class="widget-content-container">
      <Suspense>
        <component
          :is="props.widgetComponent"
          :key="renderKey"
          v-bind="props.componentProps"
          :layout-size="props.layoutSize"
          class="lazy-widget-content"
        />
        <template #fallback><WidgetState title="正在加载组件…" /></template>
      </Suspense>
      <div v-if="runtime.loading.value || runtime.error.value" class="widget-runtime-overlay">
        <WidgetState
          :title="runtime.error.value ? '数据存储降级' : '正在加载数据…'"
          :message="runtime.error.value || undefined"
          :retry="runtime.error.value ? runtime.retry.value : undefined"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.widget-content-container {
  width: 100%;
  height: 100%;
  position: relative;
}
.widget-runtime-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
}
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
