import { ref, watch, type Ref } from 'vue'

export function useWidgetStorage<T>(key: string, defaultValue: T): Ref<T> {
  const data = ref<T>((() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : defaultValue
    } catch {
      return defaultValue
    }
  })()) as Ref<T>

  watch(
    data,
    (newValue) => {
      try {
        localStorage.setItem(key, JSON.stringify(newValue))
      } catch (e) {
        console.error(`Failed to save storage for key ${key}:`, e)
      }
    },
    { deep: true }
  )

  return data
}
