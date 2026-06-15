import { ref, computed } from 'vue'
import type { LayoutSize } from '../types/itab'

const sizes: LayoutSize[] = ['1x1', '1x2', '2x1', '2x2', '2x4']

export function useWidgetSizePicker() {
  const widgetSizeIndices = ref<Record<string, number>>({})

  function getWidgetSize(widgetKey: string): LayoutSize {
    const index = widgetSizeIndices.value[widgetKey] ?? 3 // default to '2x2'
    return sizes[index] as LayoutSize
  }

  function getWidgetSizeIndex(widgetKey: string): number {
    return widgetSizeIndices.value[widgetKey] ?? 3
  }

  function setWidgetSizeIndex(widgetKey: string, index: number): void {
    widgetSizeIndices.value[widgetKey] = index
  }

  function cycleSize(currentIndex: number, direction: number): number {
    const next = currentIndex + direction
    if (next < 0) {
      return sizes.length - 1
    } else if (next >= sizes.length) {
      return 0
    } else {
      return next
    }
  }

  function cycleWidgetSize(widgetKey: string, direction: number): void {
    const currentIndex = widgetSizeIndices.value[widgetKey] ?? 3
    widgetSizeIndices.value[widgetKey] = cycleSize(currentIndex, direction)
  }

  return {
    sizes,
    getWidgetSize,
    getWidgetSizeIndex,
    setWidgetSizeIndex,
    cycleWidgetSize,
  }
}
