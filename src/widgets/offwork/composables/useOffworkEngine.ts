import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import {
  defaultOffworkConfig,
  type OffworkConfig,
  type OffworkTimeFormat,
  type OffworkTimePrecision,
} from '../types'

interface HolidayTarget {
  name: string
  month: number // 1-12
  day: number
}

const upcomingTargets: HolidayTarget[] = [
  { name: '元旦', month: 1, day: 1 },
  { name: '清明节', month: 4, day: 5 },
  { name: '劳动节', month: 5, day: 1 },
  { name: '端午节', month: 6, day: 19 },
  { name: '中秋节', month: 9, day: 25 },
  { name: '国庆节', month: 10, day: 1 },
  { name: '冬至节', month: 12, day: 22 },
]

function sanitizeOffworkConfig(raw: unknown): OffworkConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...defaultOffworkConfig, workdays: [...defaultOffworkConfig.workdays] }
  }
  const saved = raw as Partial<OffworkConfig> & { salary?: number }
  const migratedDailyIncome =
    typeof saved.dailyIncome === 'number' && Number.isFinite(saved.dailyIncome)
      ? saved.dailyIncome
      : typeof saved.salary === 'number' && Number.isFinite(saved.salary)
        ? Math.round(saved.salary / 21.75)
        : defaultOffworkConfig.dailyIncome

  return {
    ...defaultOffworkConfig,
    ...saved,
    workdays:
      Array.isArray(saved.workdays) && saved.workdays.length > 0
        ? saved.workdays.filter((d) => Number.isInteger(d) && d >= 1 && d <= 7)
        : [...defaultOffworkConfig.workdays],
    dailyIncome: Math.max(0, migratedDailyIncome),
    payday:
      typeof saved.payday === 'number' && saved.payday >= 1 && saved.payday <= 31
        ? saved.payday
        : defaultOffworkConfig.payday,
    bgType: saved.bgType === 'image' ? 'image' : 'color',
    timeFormat: saved.timeFormat === 'chinese' ? 'chinese' : 'colon',
    timePrecision:
      saved.timePrecision === 'hm' || saved.timePrecision === 'h' ? saved.timePrecision : 'hms',
    fontColor:
      typeof saved.fontColor === 'string' &&
      saved.fontColor.trim() &&
      saved.fontColor !== '#333333'
        ? saved.fontColor
        : defaultOffworkConfig.fontColor,
    bgColor:
      typeof saved.bgColor === 'string' && saved.bgColor.trim() && saved.bgColor !== '#f8fafc'
        ? saved.bgColor
        : defaultOffworkConfig.bgColor,
  }
}

export function computeNextHoliday(now: Date): { name: string; days: number } {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  let best: { name: string; days: number } | null = null

  for (const target of upcomingTargets) {
    let candidate = new Date(now.getFullYear(), target.month - 1, target.day)
    if (candidate.getTime() < todayStart) {
      candidate = new Date(now.getFullYear() + 1, target.month - 1, target.day)
    }
    const days = Math.round((candidate.getTime() - todayStart) / (1000 * 60 * 60 * 24))
    if (!best || days < best.days) {
      best = { name: target.name, days }
    }
  }

  return best ?? { name: '国庆节', days: 0 }
}

export function computeDaysToPayday(now: Date, payday: number): number {
  const todayDate = now.getDate()
  if (todayDate === payday) return 0
  if (todayDate < payday) return payday - todayDate

  const lastDayOfCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  return lastDayOfCurrentMonth - todayDate + payday
}

export function computeDaysToFriday(now: Date): number {
  const day = now.getDay()
  if (day === 5) return 0
  if (day === 6) return 6
  return 5 - day
}

function formatCountdownText(
  hours: string,
  mins: string,
  secs: string,
  format: OffworkTimeFormat,
  precision: OffworkTimePrecision,
) {
  if (precision === 'h') {
    return format === 'chinese' ? `${hours}时` : hours
  }
  if (precision === 'hm') {
    return format === 'chinese' ? `${hours}时${mins}分` : `${hours}:${mins}`
  }
  return format === 'chinese' ? `${hours}时${mins}分${secs}秒` : `${hours}:${mins}:${secs}`
}

export function computeCountdown(
  now: Date,
  start: string,
  end: string,
  format: OffworkTimeFormat = 'colon',
  precision: OffworkTimePrecision = 'hms',
) {
  const [startH, startM] = start.split(':').map(Number)
  const [endH, endM] = end.split(':').map(Number)
  if (
    startH === undefined ||
    startM === undefined ||
    endH === undefined ||
    endM === undefined ||
    Number.isNaN(startH) ||
    Number.isNaN(endH)
  ) {
    return {
      text: formatCountdownText('00', '00', '00', format, precision),
      hours: '00',
      mins: '00',
      secs: '00',
      status: 'working' as const,
    }
  }

  const workStart = new Date(now)
  workStart.setHours(startH, startM, 0, 0)

  const workEnd = new Date(now)
  workEnd.setHours(endH, endM, 0, 0)

  if (now.getTime() >= workEnd.getTime()) {
    return { text: '已下班啦', hours: '00', mins: '00', secs: '00', status: 'off' as const }
  }
  if (now.getTime() < workStart.getTime()) {
    return { text: '未到上班', hours: '00', mins: '00', secs: '00', status: 'before' as const }
  }

  const diffSecs = Math.max(0, Math.floor((workEnd.getTime() - now.getTime()) / 1000))
  const hours = String(Math.floor(diffSecs / 3600)).padStart(2, '0')
  const mins = String(Math.floor((diffSecs % 3600) / 60)).padStart(2, '0')
  const secs = String(diffSecs % 60).padStart(2, '0')

  return {
    text: formatCountdownText(hours, mins, secs, format, precision),
    hours,
    mins,
    secs,
    status: 'working' as const,
  }
}

export function computeTodayIncome(now: Date, config: OffworkConfig): string {
  let day = now.getDay()
  if (day === 0) day = 7
  if (!config.workdays.includes(day)) return '0.000'

  const [startH, startM] = config.workTimeStart.split(':').map(Number)
  const [endH, endM] = config.workTimeEnd.split(':').map(Number)
  if (startH === undefined || startM === undefined || endH === undefined || endM === undefined) {
    return '0.000'
  }

  const workStart = new Date(now)
  workStart.setHours(startH, startM, 0, 0)

  const workEnd = new Date(now)
  workEnd.setHours(endH, endM, 0, 0)

  const totalMs = workEnd.getTime() - workStart.getTime()
  if (totalMs <= 0) return '0.000'

  const currentMs = now.getTime()
  if (currentMs <= workStart.getTime()) return '0.000'
  if (currentMs >= workEnd.getTime()) return config.dailyIncome.toFixed(3)

  const ratio = (currentMs - workStart.getTime()) / totalMs
  return (config.dailyIncome * ratio).toFixed(3)
}

export function useOffworkEngine(widgetId?: string, autoTick = true) {
  const config = useWidgetStorage<OffworkConfig>(
    'itab-offwork-config',
    { ...defaultOffworkConfig, workdays: [...defaultOffworkConfig.workdays] },
    {
      widgetId,
      debounce: 300,
      migrate: sanitizeOffworkConfig,
    },
  )

  const now = ref(new Date())
  let timer: number | undefined

  if (autoTick) {
    onMounted(() => {
      timer = window.setInterval(() => {
        now.value = new Date()
      }, 1000)
    })

    onUnmounted(() => {
      if (timer !== undefined) {
        window.clearInterval(timer)
      }
    })
  }

  const countdown = computed(() =>
    computeCountdown(
      now.value,
      config.value.workTimeStart,
      config.value.workTimeEnd,
      config.value.timeFormat,
      config.value.timePrecision,
    ),
  )
  const daysToFriday = computed(() => computeDaysToFriday(now.value))
  const daysToPayday = computed(() => computeDaysToPayday(now.value, config.value.payday))
  const nextHoliday = computed(() => computeNextHoliday(now.value))
  const todayIncome = computed(() => computeTodayIncome(now.value, config.value))

  function toggleWorkday(day: number) {
    const exists = config.value.workdays.includes(day)
    config.value.workdays = exists
      ? config.value.workdays.filter((d) => d !== day)
      : [...config.value.workdays, day].sort((a, b) => a - b)
  }

  function setStandardWorkdays() {
    config.value.workdays = [1, 2, 3, 4, 5]
  }

  return {
    config,
    now,
    countdown,
    daysToFriday,
    daysToPayday,
    nextHoliday,
    todayIncome,
    toggleWorkday,
    setStandardWorkdays,
  }
}
