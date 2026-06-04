import { onMounted, onUnmounted } from 'vue'

interface HomepageEditingStore {
  isEditingHomepage: boolean
}

export function useHomepageEditingExit(store: HomepageEditingStore) {
  function handleGlobalClick(event: MouseEvent) {
    if (!store.isEditingHomepage) return

    const target = event.target as HTMLElement
    const clickedGridItem = target.closest('.office-grid-item')
    const clickedContextMenu = target.closest('.itab-context-menu')
    const clickedModal = target.closest('.modal-container')

    if (!clickedGridItem && !clickedContextMenu && !clickedModal) {
      store.isEditingHomepage = false
    }
  }

  function handleGlobalKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && store.isEditingHomepage) {
      store.isEditingHomepage = false
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', handleGlobalKeydown)
    window.addEventListener('click', handleGlobalClick, true)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handleGlobalKeydown)
    window.removeEventListener('click', handleGlobalClick, true)
  })
}
