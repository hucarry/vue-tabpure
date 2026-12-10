import { describe, expect, it } from 'vitest'
import {
  computeCountdown,
  computeDaysToFriday,
  computeDaysToPayday,
  computeNextHoliday,
  computeTodayIncome,
} from '../widgets/offwork/composables/useOffworkEngine'
import { defaultOffworkConfig } from '../widgets/offwork/types'

describe('offworkEngine', () => {
  it('computes countdown HH:MM:SS and chinese format during working hours', () => {
    const now = new Date(2026, 11, 10, 12, 49, 21) // 12:49:21, 距离 18:00 还有 05:10:39
    const result = computeCountdown(now, '09:00', '18:00')
    expect(result).toEqual({
      text: '05:10:39',
      hours: '05',
      mins: '10',
      secs: '39',
      status: 'working',
    })

    const chinese = computeCountdown(now, '09:00', '18:00', 'chinese')
    expect(chinese.text).toBe('05时10分39秒')

    expect(computeCountdown(now, '09:00', '18:00', 'colon', 'hm').text).toBe('05:10')
    expect(computeCountdown(now, '09:00', '18:00', 'chinese', 'hm').text).toBe('05时10分')
    expect(computeCountdown(now, '09:00', '18:00', 'colon', 'h').text).toBe('05')
    expect(computeCountdown(now, '09:00', '18:00', 'chinese', 'h').text).toBe('05时')
  })

  it('computes off-work and before-work states', () => {
    const before = new Date(2026, 11, 10, 8, 30, 0)
    expect(computeCountdown(before, '09:00', '18:00').status).toBe('before')

    const after = new Date(2026, 11, 10, 18, 5, 0)
    expect(computeCountdown(after, '09:00', '18:00').status).toBe('off')
  })

  it('computes days to payday, Friday, and next holiday', () => {
    const thursdayDec10 = new Date(2026, 11, 10, 12, 0, 0) // 2026-12-10 周四
    expect(computeDaysToPayday(thursdayDec10, 10)).toBe(0)
    expect(computeDaysToPayday(thursdayDec10, 15)).toBe(5)
    expect(computeDaysToFriday(thursdayDec10)).toBe(1)

    const holiday = computeNextHoliday(thursdayDec10)
    expect(holiday).toEqual({ name: '冬至节', days: 12 })
  })

  it('computes daily income proportional to elapsed work time', () => {
    const noonHalf = new Date(2026, 11, 10, 13, 30, 0) // 09:00 - 18:00 的正中 50%
    const income = computeTodayIncome(noonHalf, {
      ...defaultOffworkConfig,
      dailyIncome: 1000,
    })
    expect(income).toBe('500.000')

    const sunday = new Date(2026, 11, 13, 13, 30, 0) // 非工作日
    expect(computeTodayIncome(sunday, defaultOffworkConfig)).toBe('0.000')
  })
})
