import { ref, onMounted, onUnmounted } from 'vue'

interface LayoutContextMenu {
  itemId: string
  x: number
  y: number
}

export function useContextMenu() {
  const contextMenu = ref<LayoutContextMenu | null>(null)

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

  onMounted(() => {
    window.addEventListener('click', closeLayoutMenu)
    window.addEventListener('keydown', closeLayoutMenuOnEscape)
  })

  onUnmounted(() => {
    window.removeEventListener('click', closeLayoutMenu)
    window.removeEventListener('keydown', closeLayoutMenuOnEscape)
  })

  return {
    contextMenu,
    openLayoutMenu,
    closeLayoutMenu,
  }
}
