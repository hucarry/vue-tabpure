import { onMounted, onUnmounted, shallowRef } from 'vue'

/**
 * Exposes the document visibility state for long-lived new-tab widgets.
 * Consumers can pause polling, animation and audio while Edge has the tab
 * in the background, then resume when the page becomes visible again.
 */
export function usePageVisibility() {
  const isPageVisible = shallowRef(typeof document === 'undefined' ? true : !document.hidden)

  function handleVisibilityChange() {
    isPageVisible.value = !document.hidden
  }

  onMounted(() => {
    document.addEventListener('visibilitychange', handleVisibilityChange)
  })

  onUnmounted(() => {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  })

  return { isPageVisible }
}
