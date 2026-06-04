import { onMounted, onUnmounted, readonly, shallowRef } from 'vue'

interface LayoutContextMenu {
  itemId: string
  x: number
  y: number
}

export function useContextMenu() {
  const contextMenu = shallowRef<LayoutContextMenu | null>(null)

  function openLayoutMenu(event: MouseEvent, itemId: string) {
    const menuWidth = 160
    const menuHeight = 240
    let x = event.clientX
    let y = event.clientY

    if (x + menuWidth > window.innerWidth) {
      x = window.innerWidth - menuWidth - 10
    }
    if (y + menuHeight > window.innerHeight) {
      y = window.innerHeight - menuHeight - 10
    }

    x = Math.max(10, x)
    y = Math.max(10, y)

    contextMenu.value = {
      itemId,
      x,
      y,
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

  onMounted(() => {
    window.addEventListener('click', closeLayoutMenu)
    window.addEventListener('resize', closeLayoutMenu)
    window.addEventListener('keydown', closeLayoutMenuOnEscape)
  })

  onUnmounted(() => {
    window.removeEventListener('click', closeLayoutMenu)
    window.removeEventListener('resize', closeLayoutMenu)
    window.removeEventListener('keydown', closeLayoutMenuOnEscape)
  })

  return {
    contextMenu: readonly(contextMenu),
    openLayoutMenu,
    closeLayoutMenu,
  }
}
