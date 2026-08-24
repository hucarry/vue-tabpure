import { ref, computed } from 'vue'
import solarLunar from 'solarlunar'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import { createUniqueId } from '../../../utils/id'
import type {
  ScheduleItem,
  ScheduleData,
  SolarLunarResult,
  CalendarDayCell,
  SelectedDateInfo,
  TodayInfo,
} from '../types'

export const YI_LIST = [
  '祭祀',
  '祈福',
  '嫁娶',
  '出行',
  '开市',
  '交易',
  '纳财',
  '动土',
  '安葬',
  '修造',
  '立券',
  '栽种',
  '入学',
]

export const JI_LIST = [
  '词讼',
  '安床',
  '作灶',
  '针灸',
  '掘井',
  '盖屋',
  '入殓',
  '移徙',
  '分居',
  '纳畜',
  '词讼',
  '探病',
  '出火',
]

export function getLunarInfo(y: number, m: number, d: number): SolarLunarResult {
  const res = solarLunar.solar2lunar(y, m, d)
  if (res === -1 || !res) {
    return {
      lYear: y,
      lMonth: m,
      lDay: d,
      animal: '',
      monthCn: '',
      dayCn: '',
      cYear: y,
      cMonth: m,
      cDay: d,
      nWeek: 1,
      ncWeek: '',
      isLeap: false,
      term: '',
      gzYear: '',
      gzMonth: '',
      gzDay: '',
    }
  }
  return res as SolarLunarResult
}

export function getYiJi(year: number, month: number, day: number) {
  const seed = year * 10000 + month * 100 + day
  const hash = (seed * 9301 + 49297) % 233280
  const r1 = hash % YI_LIST.length
  const r2 = (hash + 3) % YI_LIST.length
  const r3 = hash % JI_LIST.length
  const r4 = (hash + 5) % JI_LIST.length

  const yi = [YI_LIST[r1], YI_LIST[r2]].filter((v, i, a) => a.indexOf(v) === i)
  const ji = [JI_LIST[r3], JI_LIST[r4]].filter((v, i, a) => a.indexOf(v) === i)

  return {
    yi: yi.join('、'),
    ji: ji.join('、'),
  }
}

export function useCalendarEngine() {
  const schedules = useWidgetStorage<ScheduleData>(
    'itab-calendar-events',
    {},
    {
      scope: 'global',
    },
  )

  const today = new Date()
  const currentYear = ref(today.getFullYear())
  const currentMonth = ref(today.getMonth())
  const selectedDateStr = ref(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
  )

  const newEventTime = ref('09:00')
  const newEventText = ref('')

  const selectedDateInfo = computed<SelectedDateInfo>(() => {
    const parts = selectedDateStr.value.split('-').map(Number)
    const y = parts[0] ?? today.getFullYear()
    const m = parts[1] ?? today.getMonth() + 1
    const d = parts[2] ?? today.getDate()
    const lunar = getLunarInfo(y, m, d)
    const yiji = getYiJi(y, m, d)
    return {
      year: y,
      month: m,
      day: d,
      lunarMonth: lunar.monthCn,
      lunarDay: lunar.dayCn,
      animal: lunar.animal,
      term: lunar.term || '',
      weekDay: lunar.ncWeek,
      gzYear: lunar.gzYear || '',
      gzMonth: lunar.gzMonth || '',
      gzDay: lunar.gzDay || '',
      yi: yiji.yi,
      ji: yiji.ji,
    }
  })

  const todayInfo = computed<TodayInfo>(() => {
    const y = today.getFullYear()
    const m = today.getMonth() + 1
    const d = today.getDate()
    const lunar = getLunarInfo(y, m, d)
    return {
      year: y,
      month: m,
      day: d,
      dateStr: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      lunarMonth: lunar.monthCn,
      lunarDay: lunar.dayCn,
      term: lunar.term || '',
      weekDay: lunar.ncWeek,
    }
  })

  const todaySchedules = computed(() => {
    return schedules.value[todayInfo.value.dateStr] || []
  })

  const nextSchedule = computed(() => {
    const allDates = Object.keys(schedules.value).sort()
    const todayStr = todayInfo.value.dateStr
    for (const dateStr of allDates) {
      if (dateStr >= todayStr) {
        const activeList = (schedules.value[dateStr] || []).filter((s) => !s.completed)
        if (activeList.length > 0) {
          const sorted = [...activeList].sort((a, b) => a.time.localeCompare(b.time))
          const dateDesc = dateStr === todayStr ? '今天' : dateStr.slice(5)
          const first = sorted[0]
          if (first) {
            return `${dateDesc} ${first.time} ${first.text}`
          }
        }
      }
    }
    return '暂无待办日程'
  })

  const calendarDays = computed<CalendarDayCell[]>(() => {
    const firstDayOfMonth = new Date(currentYear.value, currentMonth.value, 1)
    const startDayOfWeek = firstDayOfMonth.getDay()

    const days: CalendarDayCell[] = []

    const prevMonthEnd = new Date(currentYear.value, currentMonth.value, 0).getDate()
    const prevMonthYear: number =
      currentMonth.value === 0 ? currentYear.value - 1 : currentYear.value
    const prevMonth: number = currentMonth.value === 0 ? 11 : currentMonth.value - 1

    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = prevMonthEnd - i
      const dateStr = `${prevMonthYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      const lunar = getLunarInfo(prevMonthYear, prevMonth + 1, d)
      days.push({
        year: prevMonthYear,
        month: prevMonth,
        day: d,
        dateStr,
        isCurrentMonth: false,
        isToday: false,
        lunarText: lunar.term || lunar.dayCn,
        isTerm: !!lunar.term,
        hasEvents: (schedules.value[dateStr] || []).length > 0,
      })
    }

    const currentMonthEnd = new Date(currentYear.value, currentMonth.value + 1, 0).getDate()
    for (let d = 1; d <= currentMonthEnd; d++) {
      const dateStr = `${currentYear.value}-${String(currentMonth.value + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      const isToday =
        currentYear.value === today.getFullYear() &&
        currentMonth.value === today.getMonth() &&
        d === today.getDate()
      const lunar = getLunarInfo(currentYear.value, currentMonth.value + 1, d)
      days.push({
        year: currentYear.value,
        month: currentMonth.value,
        day: d,
        dateStr,
        isCurrentMonth: true,
        isToday,
        lunarText: lunar.term || lunar.dayCn,
        isTerm: !!lunar.term,
        hasEvents: (schedules.value[dateStr] || []).length > 0,
      })
    }

    const remainingCells = 42 - days.length
    const nextMonthYear: number =
      currentMonth.value === 11 ? currentYear.value + 1 : currentYear.value
    const nextMonth: number = currentMonth.value === 11 ? 0 : currentMonth.value + 1

    for (let d = 1; d <= remainingCells; d++) {
      const dateStr = `${nextMonthYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      const lunar = getLunarInfo(nextMonthYear, nextMonth + 1, d)
      days.push({
        year: nextMonthYear,
        month: nextMonth,
        day: d,
        dateStr,
        isCurrentMonth: false,
        isToday: false,
        lunarText: lunar.term || lunar.dayCn,
        isTerm: !!lunar.term,
        hasEvents: (schedules.value[dateStr] || []).length > 0,
      })
    }

    return days
  })

  function prevMonthAction() {
    if (currentMonth.value === 0) {
      currentMonth.value = 11
      currentYear.value -= 1
    } else {
      currentMonth.value -= 1
    }
  }

  function nextMonthAction() {
    if (currentMonth.value === 11) {
      currentMonth.value = 0
      currentYear.value += 1
    } else {
      currentMonth.value += 1
    }
  }

  function toToday() {
    currentYear.value = today.getFullYear()
    currentMonth.value = today.getMonth()
    selectedDateStr.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  }

  function selectDay(dateStr: string) {
    selectedDateStr.value = dateStr
  }

  const activeDateSchedules = computed(() => {
    return schedules.value[selectedDateStr.value] || []
  })

  function addEvent() {
    if (!newEventText.value.trim()) return
    const item: ScheduleItem = {
      id: createUniqueId('event'),
      time: newEventTime.value,
      text: newEventText.value.trim(),
      completed: false,
    }

    if (!schedules.value[selectedDateStr.value]) {
      schedules.value[selectedDateStr.value] = []
    }

    const list = schedules.value[selectedDateStr.value]
    if (list) {
      list.push(item)
      list.sort((a, b) => a.time.localeCompare(b.time))
    }
    newEventText.value = ''
  }

  function toggleEvent(item: ScheduleItem) {
    item.completed = !item.completed
  }

  function removeEvent(itemId: string) {
    const list = schedules.value[selectedDateStr.value]
    if (list) {
      schedules.value[selectedDateStr.value] = list.filter((item) => item.id !== itemId)
      if (schedules.value[selectedDateStr.value]?.length === 0) {
        delete schedules.value[selectedDateStr.value]
      }
    }
  }

  return {
    schedules,
    currentYear,
    currentMonth,
    selectedDateStr,
    newEventTime,
    newEventText,
    selectedDateInfo,
    todayInfo,
    todaySchedules,
    nextSchedule,
    calendarDays,
    activeDateSchedules,
    prevMonthAction,
    nextMonthAction,
    toToday,
    selectDay,
    addEvent,
    toggleEvent,
    removeEvent,
  }
}
