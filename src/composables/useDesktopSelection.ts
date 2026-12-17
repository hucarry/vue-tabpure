import { computed, onScopeDispose, shallowRef, watch, type Ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import type { TabId } from '../types/itab'
import type { useItabStore } from '../stores/itab'

export function useDesktopSelection(
  stage: Ref<HTMLElement | null>,
  selected: Ref<string[]>,
  store: ReturnType<typeof useItabStore>,
  drag?: {
    start: (tile: HTMLElement, x: number, y: number) => void
    track?: (x: number, y: number) => void
    move: (x: number, y: number) => void
    drop: () => void
    cancel: () => void
  },
) {
  type Gesture = {
    pointer: number
    x: number
    y: number
    originY: number
    clientX: number
    clientY: number
    tab: TabId
    base: string[]
    tile?: string
    node?: HTMLElement
    stageLeft: number
    stageTop: number
    scrollTop: number
    tiles: { id: string; left: number; right: number; top: number; bottom: number }[]
    moved: boolean
  }
  let gesture: Gesture | undefined
  const box = shallowRef<{ left: number; top: number; width: number; height: number }>()
  let hovered: HTMLElement | null = null
  let suppressClick = false
  let pointerFrame = 0
  let scrollFrame = 0
  function hover(element: HTMLElement | null) {
    hovered?.removeAttribute('data-desktop-drop-active')
    hovered = element
    hovered?.setAttribute('data-desktop-drop-active', 'true')
  }
  function reset() {
    drag?.cancel()
    const activeGesture = gesture
    if (activeGesture?.node?.hasPointerCapture) {
      try {
        if (activeGesture.node.hasPointerCapture(activeGesture.pointer))
          activeGesture.node.releasePointerCapture(activeGesture.pointer)
      } catch {
        // The browser can release capture before pointerup or pointercancel is delivered.
      }
    }
    activeGesture?.node?.removeAttribute('data-desktop-pressed')
    gesture = undefined
    box.value = undefined
    if (pointerFrame) cancelAnimationFrame(pointerFrame)
    if (scrollFrame) cancelAnimationFrame(scrollFrame)
    pointerFrame = scrollFrame = 0
    hover(null)
  }
  function update(g: Gesture) {
    const node = stage.value
    if (!node) return
    if (g.node) {
      drag?.move(g.clientX, g.clientY)
      if (!g.tile || !store.isEditingHomepage) return
      const target =
        document
          .elementFromPoint?.(g.clientX, g.clientY)
          ?.closest<HTMLElement>('[data-desktop-channel]') ?? null
      hover(target?.dataset.desktopChannel !== g.tab ? target : null)
      return
    }
    const rect = node.getBoundingClientRect()
    const x = Math.max(rect.left, Math.min(rect.right, g.clientX))
    const y = Math.max(rect.top, Math.min(rect.bottom, g.clientY))
    const startY = g.y - node.scrollTop + rect.top
    const scrollDelta = node.scrollTop - g.scrollTop
    const shiftX = rect.left - g.stageLeft
    const shiftY = rect.top - g.stageTop - scrollDelta
    box.value = {
      left: Math.min(g.x, x),
      top: Math.max(rect.top, Math.min(startY, y)),
      width: Math.abs(g.x - x),
      height: Math.abs(startY - y),
    }
    const top = Math.min(startY, y),
      bottom = Math.max(startY, y)
    const ids: string[] = []
    for (const r of g.tiles) {
      if (
        r.right + shiftX > Math.min(g.x, x) &&
        r.left + shiftX < Math.max(g.x, x) &&
        r.bottom + shiftY > top &&
        r.top + shiftY < bottom
      )
        ids.push(r.id)
    }
    selected.value = [...new Set([...g.base, ...ids])]
  }
  function autoScroll() {
    const g = gesture,
      node = stage.value
    if (!g?.moved || !node) return
    const r = node.getBoundingClientRect()
    if (
      g.clientX >= r.left &&
      g.clientX <= r.right &&
      g.clientY >= r.top &&
      g.clientY <= r.bottom
    ) {
      const dy = g.clientY < r.top + 36 ? -12 : g.clientY > r.bottom - 36 ? 12 : 0
      if (dy) {
        const before = node.scrollTop
        node.scrollTop += dy
        if (before !== node.scrollTop) scheduleUpdate(g)
      }
    }
    scrollFrame = requestAnimationFrame(autoScroll)
  }
  function scheduleUpdate(g: Gesture) {
    if (pointerFrame) return
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0
      if (gesture === g) update(g)
    })
  }
  useEventListener(
    stage,
    'pointerdown',
    (event: PointerEvent) => {
      reset()
      if (event.isPrimary === false || store.layoutLocked || event.button !== 0) return
      const target = event.target as HTMLElement
      const blockedSelector = store.isEditingHomepage
        ? '[data-no-drag],input,textarea,select,form,[contenteditable],.itab-context-menu,.delete-btn-overlay'
        : '[data-no-drag],button:not([data-drag-handle]),a,input,textarea,select,form,[contenteditable],.itab-context-menu'
      if (target.closest(blockedSelector)) return
      const tile = target.closest<HTMLElement>('[data-desktop-item]')
      const id = tile?.dataset.desktopItem
      if (id === 'app:add' || (!id && (!store.isEditingHomepage || event.pointerType === 'touch')))
        return
      suppressClick = false
      if (
        !id &&
        target.closest('button,input,textarea,select,[contenteditable],.itab-context-menu')
      )
        return
      const stageNode = stage.value!
      const r = stageNode.getBoundingClientRect()
      const tiles = id
        ? []
        : [...stageNode.querySelectorAll<HTMLElement>('[data-desktop-item]')].flatMap((item) => {
            const itemId = item.dataset.desktopItem!
            if (!itemId.startsWith('app:') || itemId === 'app:add') return []
            const itemRect = item.getBoundingClientRect()
            return [
              {
                id: itemId.slice(4),
                left: itemRect.left,
                right: itemRect.right,
                top: itemRect.top,
                bottom: itemRect.bottom,
              },
            ]
          })
      gesture = {
        pointer: event.pointerId,
        x: event.clientX,
        y: event.clientY - r.top + stage.value!.scrollTop,
        originY: event.clientY,
        clientX: event.clientX,
        clientY: event.clientY,
        tab: store.activeTab,
        base: event.ctrlKey || event.metaKey ? [...selected.value] : [],
        node: tile ?? undefined,
        tile: id?.startsWith('app:') ? id.slice(4) : undefined,
        stageLeft: r.left,
        stageTop: r.top,
        scrollTop: stageNode.scrollTop,
        tiles,
        moved: false,
      }
      tile?.setAttribute('data-desktop-pressed', 'true')
      if (!id) {
        event.preventDefault()
        selected.value = gesture.base
      }
    },
    { capture: true },
  )
  useEventListener(
    window,
    'pointermove',
    (event: PointerEvent) => {
      const g = gesture
      if (!g || g.pointer !== event.pointerId) return
      const distance = Math.hypot(event.clientX - g.x, event.clientY - g.originY)
      g.clientX = event.clientX
      g.clientY = event.clientY
      if (!g.moved && distance < 6) return
      if (!g.moved) {
        g.moved = true
        if (g.node) {
          g.node.removeAttribute('data-desktop-pressed')
          drag?.start(g.node, g.x, g.originY)
          if (g.node.hasPointerCapture?.(g.pointer) === false && event.pointerId !== undefined) {
            try {
              g.node.setPointerCapture(g.pointer)
            } catch {
              /* synthesized events */
            }
          }
        }
        scrollFrame = requestAnimationFrame(autoScroll)
      }
      if (event.cancelable) event.preventDefault()
      if (g.node) drag?.track?.(g.clientX, g.clientY)
      scheduleUpdate(g)
    },
    { passive: false, capture: true },
  )
  useEventListener(
    window,
    'pointerup',
    (event: PointerEvent) => {
      const g = gesture
      if (!g || g.pointer !== event.pointerId) return
      if (g.moved) {
        suppressClick = true
        g.clientX = event.clientX
        g.clientY = event.clientY
        if (pointerFrame) cancelAnimationFrame(pointerFrame)
        pointerFrame = 0
        update(g)
        const target = hovered?.dataset.desktopChannel as TabId | undefined
        if (g.tile && target && !store.layoutLocked) {
          const ids = selected.value.includes(g.tile) ? [...selected.value] : [g.tile]
          store.saveLayoutRecoveryPoint(g.tab, '跨频道移动前')
          store.saveLayoutRecoveryPoint(target, '接收移动前')
          store.moveLinks(g.tab, ids, target)
          selected.value = []
        } else if (g.node && !store.layoutLocked) drag?.drop()
      }
      reset()
    },
    { capture: true },
  )
  useEventListener(
    window,
    'click',
    (event: MouseEvent) => {
      if (!suppressClick) return
      suppressClick = false
      event.preventDefault()
      event.stopImmediatePropagation()
    },
    { capture: true },
  )
  useEventListener(
    window,
    'pointerdown',
    () => {
      suppressClick = false
    },
    { capture: true },
  )
  function cancel() {
    if (gesture?.moved) suppressClick = true
    reset()
  }
  useEventListener(
    window,
    'keydown',
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && gesture?.moved) {
        e.preventDefault()
        cancel()
      }
    },
    { capture: true },
  )
  useEventListener(window, 'dragstart', (e: DragEvent) => {
    if (gesture?.node) e.preventDefault()
  })
  useEventListener(window, 'pointercancel', cancel)
  useEventListener(window, 'resize', cancel)
  useEventListener(window, 'contextmenu', cancel)
  useEventListener(window, 'blur', cancel)
  watch(
    () => [
      store.activeTab,
      store.isEditingHomepage,
      store.layoutLocked,
      store.currentCols,
      store.freeLayout,
      store.layouts[store.activeTab],
    ],
    cancel,
  )
  onScopeDispose(reset)
  return {
    selectionStyle: computed(() =>
      box.value
        ? {
            left: `${box.value.left}px`,
            top: `${box.value.top}px`,
            width: `${box.value.width}px`,
            height: `${box.value.height}px`,
          }
        : undefined,
    ),
  }
}
