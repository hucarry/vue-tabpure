import {
  onMounted,
  onBeforeUnmount,
  getCurrentInstance,
  inject,
  provide,
  ref,
  type InjectionKey,
  type Ref,
} from 'vue'
export interface WidgetRuntimeState {
  loading: Ref<boolean>
  beginLoad: () => () => void
  error: Ref<string>
  protected: Ref<boolean>
  retry: Ref<(() => void) | undefined>
}
const runtimeKey: InjectionKey<WidgetRuntimeState> = Symbol.for('tabpure:widget-runtime')
export function provideWidgetRuntime() {
  const loading = ref(false)
  let pending = 0
  const state: WidgetRuntimeState = {
    loading,
    beginLoad() {
      pending++
      loading.value = true
      let done = false
      return () => {
        if (done) return
        done = true
        loading.value = --pending > 0
      }
    },
    error: ref(''),
    protected: ref(false),
    retry: ref(),
  }
  provide(runtimeKey, state)
  return state
}
// Engines may opt in without importing or depending on the desktop host.
export function useWidgetRuntime() {
  return getCurrentInstance() ? inject(runtimeKey, undefined) : undefined
}

interface WidgetContext {
  readonly preview: boolean
  readonly widgetId?: string
}
const contextKey: InjectionKey<WidgetContext> = Symbol('widget-context')
export function provideWidgetContext(context: WidgetContext) {
  provide(contextKey, context)
}
export function useWidgetContext() {
  return getCurrentInstance() ? inject(contextKey, undefined) : undefined
}

// Pause, retry and instance changes each end the current mount.
export function useWidgetEffect(start: (signal: AbortSignal) => void | (() => void)) {
  const context = useWidgetContext()
  let controller: AbortController | undefined
  let cleanup: void | (() => void)
  onMounted(() => {
    if (context?.preview) return
    controller = new AbortController()
    cleanup = start(controller.signal)
  })
  onBeforeUnmount(() => {
    controller?.abort()
    cleanup?.()
  })
}
