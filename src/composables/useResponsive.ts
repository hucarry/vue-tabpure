import { ref, computed, onMounted, onUnmounted } from 'vue'

export function useResponsive() {
  const colNum = ref(12)

  const officeGridGap = computed(() => {
    if (colNum.value >= 12) return 32
    if (colNum.value >= 8) return 24
    if (colNum.value >= 6) return 16
    return 12
  })

  function updateColNum() {
    const width = window.innerWidth
    if (width >= 1340) {
      colNum.value = 12
    } else if (width >= 1080) {
      colNum.value = 8
    } else if (width >= 820) {
      colNum.value = 6
    } else if (width >= 560) {
      colNum.value = 4
    } else {
      colNum.value = 3
    }
  }

  // Simple debounce helper
  let timer: number | undefined
  function handleResize() {
    if (timer) {
      clearTimeout(timer)
    }
    timer = window.setTimeout(() => {
      updateColNum()
    }, 100)
  }

  onMounted(() => {
    updateColNum()
    window.addEventListener('resize', handleResize)
  })

  onUnmounted(() => {
    window.removeEventListener('resize', handleResize)
    if (timer) {
      clearTimeout(timer)
    }
  })

  return {
    colNum,
    officeGridGap,
  }
}
