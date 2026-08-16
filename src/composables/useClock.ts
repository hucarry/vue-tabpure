import { computed } from 'vue'
import { useDateFormat, useNow } from '@vueuse/core'
import solarLunar from 'solarlunar'

const weekdayLabels = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

export function useClock() {
  const now = useNow({ interval: 1000 })
  const clockLabel = useDateFormat(now, 'HH:mm')

  const dateLabel = computed(() => {
    const dateObj = now.value
    const year = dateObj.getFullYear()
    const month = dateObj.getMonth() + 1
    const date = dateObj.getDate()
    const weekday = weekdayLabels[dateObj.getDay()]

    const lunar = solarLunar.solar2lunar(year, month, date)
    const lunarLabel = typeof lunar === 'object' ? `农历${lunar.monthCn}${lunar.dayCn}` : ''

    return `${month}月${date}日 ${weekday} ${lunarLabel}`.trim()
  })

  return {
    clockLabel,
    dateLabel,
  }
}

