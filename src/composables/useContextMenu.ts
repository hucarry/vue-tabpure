import { readonly, shallowRef } from 'vue'
import { useEventListener } from '@vueuse/core'

interface LayoutContextMenu {
  itemId: string
  x: number
  y: number
}

export function useContextMenu() {
  const contextMenu = shallowRef<LayoutContextMenu | null>(null)

  function openLayoutMenu(event: MouseEvent, itemId: string) {
    contextMenu.value = {
      itemId,
      x: event.clientX,
      y: event.clientY,
    }
  }

  function closeLayoutMenu() {
    contextMenu.value = null
  }

  function closeLayoutMenuOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      closeLayoutMenu()
    }
  }

  useEventListener(window, 'click', closeLayoutMenu)
  useEventListener(window, 'resize', closeLayoutMenu)
  useEventListener(window, 'keydown', closeLayoutMenuOnEscape)

  return {
    contextMenu: readonly(contextMenu),
    openLayoutMenu,
    closeLayoutMenu,
  }
}
