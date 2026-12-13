import { onKeyStroke, useEventListener } from '@vueuse/core'

interface HomepageEditingStore {
  isEditingHomepage: boolean
}

export function useHomepageEditingExit(store: HomepageEditingStore) {
  useEventListener(
    window,
    'click',
    (event: MouseEvent) => {
      if (!store.isEditingHomepage) return

      const target = event.target as HTMLElement | null
      const clickedGridItem = target?.closest?.('.office-grid-item')
      const clickedContextMenu = target?.closest?.('.itab-context-menu')
      const clickedModal = target?.closest?.('.modal-container, .desktop-tools')

      if (!clickedGridItem && !clickedContextMenu && !clickedModal) {
        store.isEditingHomepage = false
      }
    },
    { capture: true },
  )

  onKeyStroke('Escape', () => {
    if (store.isEditingHomepage) {
      store.isEditingHomepage = false
    }
  })
}
