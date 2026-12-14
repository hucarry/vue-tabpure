import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getJsonStorage } from '../utils/storageAdapter'
import { persistShared } from '../utils/storageCoordinator'
import { isWidgetInstanceId } from '../widgets/registry'
export const widgetPreferencesKey = 'itab-widget-preferences'
export interface WidgetPreferences {
  experimentalEnabled: boolean
  disabled: Record<string, boolean>
}
export function sanitizeWidgetPreferences(raw: unknown): WidgetPreferences {
  const value = raw && typeof raw === 'object' ? (raw as Partial<WidgetPreferences>) : {}
  const disabled =
    value.disabled && typeof value.disabled === 'object' && !Array.isArray(value.disabled)
      ? Object.fromEntries(
          Object.entries(value.disabled).filter(
            ([id, disabled]) => isWidgetInstanceId(id) && disabled === true,
          ),
        )
      : {}
  return { experimentalEnabled: value.experimentalEnabled === true, disabled }
}
export const useWidgetPreferencesStore = defineStore('widget-preferences', () => {
  const read = () => sanitizeWidgetPreferences(getJsonStorage<unknown>(widgetPreferencesKey, {}))
  const preferences = ref(read())
  persistShared(widgetPreferencesKey, preferences, read)
  function setDisabled(id: string, disabled: boolean) {
    if (!isWidgetInstanceId(id)) return
    if (disabled) preferences.value.disabled[id] = true
    else delete preferences.value.disabled[id]
  }
  return {
    preferences,
    setDisabled,
    experimentalEnabled: computed(() => preferences.value.experimentalEnabled),
  }
})
