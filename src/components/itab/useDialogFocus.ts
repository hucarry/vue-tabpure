import { nextTick, onScopeDispose, ref, watch, type Ref } from 'vue'

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function useDialogFocus(isOpen: Readonly<Ref<boolean>>) {
  const dialogRef = ref<HTMLElement | null>(null)
  let previouslyFocused: HTMLElement | null = null

  watch(
    isOpen,
    async (open) => {
      if (open) {
        previouslyFocused =
          document.activeElement instanceof HTMLElement ? document.activeElement : null
        await nextTick()
        const dialog = dialogRef.value
        if (!dialog) return

        const initialFocus = dialog.querySelector<HTMLElement>('[data-dialog-initial-focus]')
        initialFocus?.focus()
        if (!initialFocus) dialog.focus()
      } else {
        if (previouslyFocused?.isConnected) previouslyFocused.focus()
        previouslyFocused = null
      }
    },
    { flush: 'post', immediate: true },
  )

  onScopeDispose(() => {
    if (previouslyFocused?.isConnected) previouslyFocused.focus()
    previouslyFocused = null
  })

  function handleDialogKeydown(event: KeyboardEvent) {
    if (event.key !== 'Tab') return

    const dialog = dialogRef.value
    if (!dialog) return

    const focusableElements = Array.from(
      dialog.querySelectorAll<HTMLElement>(focusableSelector),
    ).filter((element) => {
      const style = window.getComputedStyle(element)
      return style.display !== 'none' && style.visibility !== 'hidden'
    })

    if (focusableElements.length === 0) {
      event.preventDefault()
      dialog.focus()
      return
    }

    const first = focusableElements[0]!
    const last = focusableElements[focusableElements.length - 1]!
    const activeElement = document.activeElement

    if (event.shiftKey && (activeElement === first || !dialog.contains(activeElement))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (activeElement === last || !dialog.contains(activeElement))) {
      event.preventDefault()
      first.focus()
    }
  }

  return { dialogRef, handleDialogKeydown }
}
