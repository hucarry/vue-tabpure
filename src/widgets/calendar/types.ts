export interface ScheduleItem {
  id: string
  time: string
  text: string
  completed: boolean
}

export type ScheduleData = Record<string, ScheduleItem[]>

export interface SolarLunarResult {
  lYear: number
  lMonth: number
  lDay: number
  animal: string
  monthCn: string
  dayCn: string
  cYear: number
  cMonth: number
  cDay: number
  nWeek: number
  ncWeek: string
  isLeap: boolean
  term?: string
  gzYear?: string
  gzMonth?: string
  gzDay?: string
}

export interface CalendarDayCell {
  year: number
  month: number
  day: number
  dateStr: string
  isCurrentMonth: boolean
  isToday: boolean
  lunarText: string
  isTerm: boolean
  hasEvents: boolean
}

export interface SelectedDateInfo {
  year: number
  month: number
  day: number
  lunarMonth: string
  lunarDay: string
  animal: string
  term: string
  weekDay: string
  gzYear: string
  gzMonth: string
  gzDay: string
  yi: string
  ji: string
}

export interface TodayInfo {
  year: number
  month: number
  day: number
  dateStr: string
  lunarMonth: string
  lunarDay: string
  term: string
  weekDay: string
}
