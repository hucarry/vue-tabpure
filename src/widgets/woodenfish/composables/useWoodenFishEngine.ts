import { ref, computed, onMounted, onUnmounted, watch, getCurrentInstance } from 'vue'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import { playSynthesizedWoodenFish } from '../../../utils/audioManager'
import {
  type WoodenFishConfig,
  type WoodenFishStats,
  type ClickRecord,
  type DayStat,
  defaultWoodenFishConfig,
} from '../types'

export function getTodayStr(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${d}`
}

export function useWoodenFishEngine(widgetId?: string) {
  const config = useWidgetStorage<WoodenFishConfig>(
    'itab-woodenfish-config',
    defaultWoodenFishConfig,
    {
      widgetId,
      debounce: 300,
    },
  )

  const stats = useWidgetStorage<WoodenFishStats>(
    'itab-woodenfish-stats',
    { total: 0, history: {} },
    {
      widgetId,
      debounce: 300,
    },
  )

  const totalCount = computed(() => stats.value.total)
  const history = computed(() => stats.value.history)
  const todayCount = computed(() => {
    const today = getTodayStr()
    return stats.value.history[today] || 0
  })

  const isThumping = ref(false)
  const stickHit = ref(false)
  const floatingTexts = ref<ClickRecord[]>([])
  let floatId = 0
  let autoplayInterval: number | undefined
  let resetInterval: number | undefined
  const pendingTimeouts = new Set<ReturnType<typeof setTimeout>>()

  function scheduleTimeout(callback: () => void, delay: number) {
    let timeoutId: ReturnType<typeof setTimeout>
    timeoutId = setTimeout(() => {
      pendingTimeouts.delete(timeoutId)
      callback()
    }, delay)
    pendingTimeouts.add(timeoutId)
  }

  function checkTodayReset() {
    const today = getTodayStr()
    if (!stats.value.history[today]) {
      stats.value.history[today] = 0
    }
  }

  function thump(event?: PointerEvent) {
    isThumping.value = true
    stickHit.value = true
    scheduleTimeout(() => {
      isThumping.value = false
    }, 100)
    scheduleTimeout(() => {
      stickHit.value = false
    }, 150)

    playSynthesizedWoodenFish({
      pitch: config.value.pitch,
      volume: config.value.volume,
    })

    stats.value.total++
    const today = getTodayStr()
    stats.value.history[today] = (stats.value.history[today] || 0) + 1

    let clickX = 100
    let clickY = 80
    if (event) {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
      clickX = event.clientX - rect.left
      clickY = event.clientY - rect.top
    } else {
      clickX = 85 + (Math.random() * 30 - 15)
      clickY = 75 + (Math.random() * 20 - 10)
    }

    const id = floatId++
    floatingTexts.value.push({
      id,
      text: config.value.customText || '功德 +1',
      x: clickX,
      y: clickY,
    })

    scheduleTimeout(() => {
      floatingTexts.value = floatingTexts.value.filter((t) => t.id !== id)
    }, 800)
  }

  function startAutoplay() {
    stopAutoplay()
    autoplayInterval = window.setInterval(() => {
      thump()
    }, config.value.autoplaySpeed)
  }

  function stopAutoplay() {
    if (autoplayInterval !== undefined) {
      window.clearInterval(autoplayInterval)
      autoplayInterval = undefined
    }
  }

  watch(
    () => config.value.autoplay,
    (val) => {
      if (val) {
        startAutoplay()
      } else {
        stopAutoplay()
      }
    },
  )

  watch(
    () => config.value.autoplaySpeed,
    () => {
      if (config.value.autoplay) {
        startAutoplay()
      }
    },
  )

  const last7DaysData = computed<DayStat[]>(() => {
    const list: DayStat[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const date = String(d.getDate()).padStart(2, '0')
      const key = `${year}-${month}-${date}`
      const label = `${month}-${date}`
      const val = history.value[key] || 0
      list.push({ label, val })
    }
    return list
  })

  const maxValInHistory = computed(() => {
    const max = Math.max(...last7DaysData.value.map((d) => d.val))
    return max === 0 ? 10 : max
  })

  const zenTitle = computed(() => {
    const count = totalCount.value
    if (count < 100) return '初学行者'
    if (count < 500) return '静心居士'
    if (count < 2000) return '般若沙门'
    if (count < 10000) return '破妄禅师'
    return '妙觉大士'
  })

  if (getCurrentInstance()) {
    onMounted(() => {
      checkTodayReset()
      if (config.value.autoplay) {
        startAutoplay()
      }
      resetInterval = window.setInterval(checkTodayReset, 60000)
    })

    onUnmounted(() => {
      if (resetInterval !== undefined) {
        window.clearInterval(resetInterval)
      }
      stopAutoplay()
      pendingTimeouts.forEach((timeoutId) => clearTimeout(timeoutId))
      pendingTimeouts.clear()
    })
  } else {
    checkTodayReset()
  }

  return {
    config,
    stats,
    totalCount,
    todayCount,
    history,
    isThumping,
    stickHit,
    floatingTexts,
    last7DaysData,
    maxValInHistory,
    zenTitle,
    thump,
    startAutoplay,
    stopAutoplay,
  }
}
