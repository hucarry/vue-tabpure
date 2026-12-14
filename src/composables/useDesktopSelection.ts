import { computed, onScopeDispose, shallowRef, watch, type Ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import type { TabId } from '../types/itab'
import type { useItabStore } from '../stores/itab'

export function useDesktopSelection(
  stage: Ref<HTMLElement | null>,
  selected: Ref<string[]>,
  store: ReturnType<typeof useItabStore>,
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
    moved: boolean
  }
  let gesture: Gesture | undefined
  const box = shallowRef<{ left: number; top: number; width: number; height: number }>()
  let hovered: HTMLElement | null = null
  let suppressClick = false
  let frame = 0
  function hover(element: HTMLElement | null) {
    hovered?.removeAttribute('data-desktop-drop-active')
    hovered = element
    hovered?.setAttribute('data-desktop-drop-active', 'true')
  }
  function reset() {
    gesture = undefined
    box.value = undefined
    cancelAnimationFrame(frame)
    hover(null)
  }
  function update(g: Gesture) {
    const node = stage.value
    if (!node) return
    if (g.tile) {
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
    box.value = {
      left: Math.min(g.x, x),
      top: Math.max(rect.top, Math.min(startY, y)),
      width: Math.abs(g.x - x),
      height: Math.abs(startY - y),
    }
    const top = Math.min(startY, y),
      bottom = Math.max(startY, y)
    const ids: string[] = []
    for (const tile of node.querySelectorAll<HTMLElement>('[data-desktop-item]')) {
      const id = tile.dataset.desktopItem!
      if (!id.startsWith('app:') || id === 'app:add') continue
      const r = tile.getBoundingClientRect()
      if (
        r.right > Math.min(g.x, x) &&
        r.left < Math.max(g.x, x) &&
        r.bottom > top &&
        r.top < bottom
      )
        ids.push(id.slice(4))
    }
    selected.value = [...new Set([...g.base, ...ids])]
  }
  function autoScroll() {
    const g = gesture,
      node = stage.value
    if (!g?.moved || !node) return
    const r = node.getBoundingClientRect()
    if (g.clientX >= r.left && g.clientX <= r.right) {
      const dy = g.clientY < r.top + 36 ? -12 : g.clientY > r.bottom - 36 ? 12 : 0
      if (dy) {
        node.scrollTop += dy
        update(g)
      }
    }
    frame = requestAnimationFrame(autoScroll)
  }
  useEventListener(
    stage,
    'pointerdown',
    (event: PointerEvent) => {
      reset()
      if (
        !store.isEditingHomepage ||
        store.layoutLocked ||
        event.button !== 0 ||
        event.pointerType === 'touch'
      )
        return
      const target = event.target as HTMLElement
      if (
        target.closest(
          '.delete-btn-overlay,.itab-context-menu,input,textarea,select,[contenteditable]',
        )
      )
        return
      const tile = target.closest<HTMLElement>('[data-desktop-item]')
      const id = tile?.dataset.desktopItem
      if (id && (!id.startsWith('app:') || id === 'app:add')) return
      if (
        !id &&
        target.closest('button,input,textarea,select,[contenteditable],.itab-context-menu')
      )
        return
      const r = stage.value!.getBoundingClientRect()
      gesture = {
        pointer: event.pointerId,
        x: event.clientX,
        y: event.clientY - r.top + stage.value!.scrollTop,
        originY: event.clientY,
        clientX: event.clientX,
        clientY: event.clientY,
        tab: store.activeTab,
        base: event.ctrlKey || event.metaKey ? [...selected.value] : [],
        tile: id?.slice(4),
        moved: false,
      }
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
        frame = requestAnimationFrame(autoScroll)
      }
      if (!g.tile) event.preventDefault()
      update(g)
    },
    { passive: false },
  )
  useEventListener(
    window,
    'pointerup',
    (event: PointerEvent) => {
      const g = gesture
      if (!g || g.pointer !== event.pointerId) return
      if (g.moved) {
        suppressClick = true
        const target = hovered?.dataset.desktopChannel as TabId | undefined
        if (g.tile && target && !store.layoutLocked) {
          const ids = selected.value.includes(g.tile) ? [...selected.value] : [g.tile]
          store.saveLayoutRecoveryPoint(g.tab, '跨频道移动前')
          store.saveLayoutRecoveryPoint(target, '接收移动前')
          store.moveLinks(g.tab, ids, target)
          selected.value = []
        }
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
  useEventListener(window, 'pointercancel', reset)
  useEventListener(window, 'blur', reset)
  watch(() => [store.activeTab, store.isEditingHomepage, store.layoutLocked], reset)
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
