import { ref } from 'vue'

export function useWidgetClick(
  onClick: (event: PointerEvent) => void,
  onDblClick?: (event: PointerEvent) => void,
  threshold = 6,
) {
  const pointerStart = ref<{ x: number; y: number } | null>(null)
  const hasDragged = ref(false)
  let lastClickTime = 0

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0) return
    pointerStart.value = { x: event.clientX, y: event.clientY }
    hasDragged.value = false
  }

  function onPointerMove(event: PointerEvent) {
    if (!pointerStart.value) return
    const dist = Math.hypot(
      event.clientX - pointerStart.value.x,
      event.clientY - pointerStart.value.y,
    )
    if (dist > threshold) {
      hasDragged.value = true
    }
  }

  function onPointerUp(event: PointerEvent) {
    if (event.button !== 0) return
    if (!pointerStart.value) return
    onPointerMove(event)
    if (hasDragged.value) {
      pointerStart.value = null
      hasDragged.value = false
      return
    }
    pointerStart.value = null
    hasDragged.value = false

    const target = event.target as HTMLElement
    // 拦截任何按钮或表单输入框上的点击事件，因为它们会有自己的动作
    if (
      target.closest('button') ||
      target.closest('input') ||
      target.closest('select') ||
      target.closest('textarea') ||
      target.closest('.no-widget-click')
    ) {
      return
    }

    const isMobileOrTouch =
      event.pointerType === 'touch' || (typeof window !== 'undefined' && window.innerWidth <= 720)
    if (isMobileOrTouch) {
      lastClickTime = 0
      return
    }
    const now = Date.now()
    if (onDblClick && now - lastClickTime < 300) {
      onDblClick(event)
      lastClickTime = 0
    } else {
      lastClickTime = now
      onClick(event)
    }
  }

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
  }
}
