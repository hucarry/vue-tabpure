import { computed } from 'vue'
import { useWindowSize } from '@vueuse/core'

export function useResponsive() {
  const { width } = useWindowSize()

  const colNum = computed(() => {
    const w = width.value
    if (w >= 1340) return 12
    if (w >= 1080) return 8
    if (w >= 820) return 6
    if (w >= 560) return 4
    return 3
  })

  const officeGridGap = computed(() => {
    const cols = colNum.value
    if (cols >= 12) return 32
    if (cols >= 8) return 24
    if (cols >= 6) return 16
    return 12
  })

  return {
    colNum,
    officeGridGap,
  }
}

