import solarLunar from 'solarlunar'
import type { CutdownItem, CutdownCalculated, MilestoneItem } from './types'
export const categoryNames = {
  love: '恋爱天数',
  exam: '考试倒计时',
  special: '特殊纪念日',
  birthday: '生日',
  holiday: '节假日',
  custom: '自定义',
}
export const repeats = { none: '不重复', weekly: '每周', monthly: '每月', yearly: '每年' }
export const modes = { auto: '自动', countdown: '倒计时', countup: '正计时' }
export function formatDateYMD(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
export function parseDate(raw: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null
  const date = new Date(`${raw}T12:00:00`)
  return formatDateYMD(date) === raw ? date : null
}
// Date arithmetic uses calendar days, including the 23/25-hour days at DST boundaries.
function day(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
}
function addDays(date: Date, n: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n, 12)
}
function clampDate(year: number, month: number, d: number) {
  return new Date(year, month, Math.min(d, new Date(year, month + 1, 0).getDate()), 12)
}
export function lunarOf(date: Date) {
  const result = solarLunar.solar2lunar(date.getFullYear(), date.getMonth() + 1, date.getDate())
  return result === -1 ? null : result
}
function lunarYear(origin: Date, year: number) {
  const base = lunarOf(origin)
  if (!base) return null
  for (const leap of base.isLeap ? [true, false] : [false]) {
    for (const d of base.lDay === 30 ? [30, 29] : [base.lDay]) {
      const result = solarLunar.lunar2solar(year, base.lMonth, d, leap)
      if (
        result !== -1 &&
        result.lYear === year &&
        result.lMonth === base.lMonth &&
        result.lDay === d &&
        result.isLeap === leap
      )
        return new Date(result.cYear, result.cMonth - 1, result.cDay, 12)
    }
  }
  return null
}
function occurrence(item: CutdownItem, origin: Date, today: Date) {
  const elapsed = day(today) - day(origin)
  if (elapsed <= 0 || item.repeat === 'none') return origin
  if (item.repeat === 'weekly') return addDays(origin, Math.ceil(elapsed / 7) * 7)
  if (item.repeat === 'yearly' && item.lunar) {
    const year = lunarOf(today)?.lYear
    if (!year) return null
    const next = lunarYear(origin, year)
    return next && day(next) >= day(today) ? next : lunarYear(origin, year + 1)
  }
  const year = today.getFullYear(),
    month = item.repeat === 'monthly' ? today.getMonth() : origin.getMonth()
  const first = clampDate(year, month, origin.getDate())
  if (day(first) >= day(today)) return first
  return item.repeat === 'monthly'
    ? clampDate(year, month + 1, origin.getDate())
    : clampDate(year + 1, month, origin.getDate())
}
export function calculateCutdownStats(item: CutdownItem, now = new Date()): CutdownCalculated {
  const origin = parseDate(item.targetDate)
  if (!origin) throw new Error('请选择有效日期')
  const countUp =
    item.countMode === 'countup' || (item.countMode === 'auto' && item.category === 'love')
  const next = countUp ? origin : occurrence(item, origin, now)
  if (!next) throw new Error('日期超出农历换算范围')
  const distance = day(next) - day(now)
  const passed = distance < 0,
    today = distance === 0
  const included = item.includeToday ? 1 : 0
  const diffDays = Math.abs(distance) + included
  const prefix = today
    ? '就是今天'
    : !passed
      ? '还有'
      : countUp
        ? item.category === 'love'
          ? '已相爱'
          : '已记录'
        : '已过去'
  const nextMilestones: MilestoneItem[] = []
  if (countUp || item.category === 'love') {
    for (const target of [100, 200, 365, 520, 1000, 1314, 2000, 3650]) {
      const years = target === 365 ? 1 : target === 3650 ? 10 : 0
      const date = years
        ? clampDate(origin.getFullYear() + years, origin.getMonth(), origin.getDate())
        : addDays(origin, target - included)
      const daysDiff = day(date) - day(now)
      nextMilestones.push({
        label: years ? `${years} 周年` : `${target} 天`,
        daysTarget: target,
        targetDateStr: formatDateYMD(date),
        daysDiff,
        isAchieved: daysDiff <= 0,
      })
    }
  }
  const created = new Date(item.createdAt)
  const span = Math.max(1, day(next) - day(created))
  const fraction = countUp
    ? Math.max(0, -distance) /
      Math.max(1, nextMilestones.find((m) => !m.isAchieved)?.daysTarget ?? Math.abs(distance))
    : 1 - distance / span
  const actualTargetDateStr = formatDateYMD(next)
  return {
    diffDays,
    isToday: today,
    isPassed: passed,
    prefix,
    unit: '天',
    formattedTargetDate: actualTargetDateStr.replace('-', '年').replace('-', '月') + '日',
    actualTargetDateStr,
    progressPercent: Math.min(100, Math.max(0, Math.round(fraction * 100))),
    nextMilestones,
    categoryLabel: categoryNames[item.category],
  }
}
