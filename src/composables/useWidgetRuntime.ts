import { inject, provide, ref, type InjectionKey, type Ref } from 'vue'
export interface WidgetRuntimeState {
  loading: Ref<boolean>
  error: Ref<string>
  protected: Ref<boolean>
  retry: Ref<(() => void) | undefined>
}
const runtimeKey: InjectionKey<WidgetRuntimeState> = Symbol.for('tabpure:widget-runtime')
export function provideWidgetRuntime() {
  const state: WidgetRuntimeState = {
    loading: ref(false),
    error: ref(''),
    protected: ref(false),
    retry: ref(),
  }
  provide(runtimeKey, state)
  return state
}
// Engines may opt in without importing or depending on the desktop host.
export function useWidgetRuntime() {
  return inject(runtimeKey, undefined)
}
