import { computed } from 'vue'
import { useDocumentVisibility } from '@vueuse/core'

/**
 * Exposes the document visibility state for long-lived new-tab widgets.
 * Consumers can pause polling, animation and audio while Edge has the tab
 * in the background, then resume when the page becomes visible again.
 */
export function usePageVisibility() {
  const visibility = useDocumentVisibility()
  const isPageVisible = computed(() => visibility.value === 'visible')

  return { isPageVisible }
}

