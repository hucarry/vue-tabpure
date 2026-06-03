import { computed, onMounted, onUnmounted, shallowRef } from 'vue'
import solarLunar from 'solarlunar'

const weekdayLabels = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

export function useClock() {
  const now = shallowRef(new Date())
  let timerId: number | undefined

  const clockLabel = computed(() => {
    const hours = String(now.value.getHours()).padStart(2, '0')
    const minutes = String(now.value.getMinutes()).padStart(2, '0')
    return `${hours}:${minutes}`
  })

  const dateLabel = computed(() => {
    const year = now.value.getFullYear()
    const month = now.value.getMonth() + 1
    const date = now.value.getDate()
    const weekday = weekdayLabels[now.value.getDay()]
    
    const lunar = solarLunar.solar2lunar(year, month, date)
    const lunarLabel = typeof lunar === 'object' ? `农历${lunar.monthCn}${lunar.dayCn}` : ''
    
    return `${month}月${date}日 ${weekday} ${lunarLabel}`.trim()
  })

  onMounted(() => {
    timerId = window.setInterval(() => {
      now.value = new Date()
    }, 1000)
  })

  onUnmounted(() => {
    if (timerId !== undefined) {
      window.clearInterval(timerId)
    }
  })

  return {
    clockLabel,
    dateLabel,
  }
}

