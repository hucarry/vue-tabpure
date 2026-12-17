export interface HolidayEntry {
  id: string
  name: string
  date: string
  daysOff: number
  rangeText: string
  tip?: string
}

export const HOLIDAYS_SCHEDULE: HolidayEntry[] = [
  { id: 'newyear-2027', name: '元旦', date: '2027-01-01', daysOff: 3, rangeText: '1月1日 - 1月3日', tip: '周五连休三天' },
  { id: 'spring-2027', name: '春节', date: '2027-02-06', daysOff: 7, rangeText: '2月6日 - 2月12日', tip: '农历除夕至初六' },
  { id: 'qingming-2027', name: '清明节', date: '2027-04-05', daysOff: 3, rangeText: '4月3日 - 4月5日', tip: '踏青好时节' },
  { id: 'labor-2027', name: '劳动节', date: '2027-05-01', daysOff: 5, rangeText: '5月1日 - 5月5日', tip: '请4天可连休9天' },
  { id: 'dragon-2027', name: '端午节', date: '2027-06-09', daysOff: 3, rangeText: '6月9日 - 6月11日' },
  { id: 'midautumn-2027', name: '中秋节', date: '2027-09-15', daysOff: 3, rangeText: '9月15日 - 9月17日' },
  { id: 'national-2027', name: '国庆节', date: '2027-10-01', daysOff: 7, rangeText: '10月1日 - 10月7日', tip: '黄金周长假' },
]

export function getDaysUntil(targetDateStr: string, now: Date = new Date()): number {
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const parts = targetDateStr.split('-').map(Number)
  const target = new Date(parts[0]!, (parts[1] ?? 1) - 1, parts[2] ?? 1).getTime()
  return Math.max(0, Math.ceil((target - startToday) / (24 * 60 * 60 * 1000)))
}

export function getUpcomingHolidays(now: Date = new Date()): Array<HolidayEntry & { daysLeft: number }> {
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const upcoming = HOLIDAYS_SCHEDULE.filter((h) => {
    const parts = h.date.split('-').map(Number)
    const target = new Date(parts[0]!, (parts[1] ?? 1) - 1, parts[2] ?? 1).getTime()
    return target >= startToday
  })
  const list = upcoming.length > 0 ? upcoming : HOLIDAYS_SCHEDULE
  return list.map((h) => ({ ...h, daysLeft: getDaysUntil(h.date, now) }))
}

export function getNextHoliday(now: Date = new Date()): HolidayEntry & { daysLeft: number } {
  return getUpcomingHolidays(now)[0]!
}
