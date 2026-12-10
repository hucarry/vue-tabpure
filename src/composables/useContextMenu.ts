import { readonly, shallowRef } from 'vue'
import { useEventListener } from '@vueuse/core'

interface LayoutContextMenu {
  itemId: string
  x: number
  y: number
}

interface DesktopContextMenuState {
  x: number
  y: number
}

export function useContextMenu() {
  const contextMenu = shallowRef<LayoutContextMenu | null>(null)
  const desktopMenu = shallowRef<DesktopContextMenuState | null>(null)

  function openLayoutMenu(event: MouseEvent, itemId: string) {
    desktopMenu.value = null
    contextMenu.value = {
      itemId,
      x: event.clientX,
      y: event.clientY,
    }
  }

  function openDesktopMenu(event: MouseEvent) {
    contextMenu.value = null
    desktopMenu.value = {
      x: event.clientX,
      y: event.clientY,
    }
  }

  function closeLayoutMenu() {
    contextMenu.value = null
    desktopMenu.value = null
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
    desktopMenu: readonly(desktopMenu),
    openLayoutMenu,
    openDesktopMenu,
    closeLayoutMenu,
  }
}
