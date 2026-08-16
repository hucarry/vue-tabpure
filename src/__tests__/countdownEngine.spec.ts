import { describe, it, expect } from 'vitest'
import {
  calculateDays,
  getThemeIcon,
  getBackgroundStyle,
  getCalendarData,
} from '../widgets/countdown/composables/useCountdownEngine'

describe('Countdown Engine Tests', () => {
  it('calculates diff days correctly for past and future dates', () => {
    const today = new Date().toISOString().split('T')[0]!
    const todayResult = calculateDays(today, 'none')
    expect(todayResult.label).toBe('今天')
    expect(todayResult.value).toBe(0)

    // Future date
    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + 10)
    const futureStr = futureDate.toISOString().split('T')[0]!
    const futureResult = calculateDays(futureStr, 'none')
    expect(futureResult.type).toBe('countdown')
    expect(futureResult.value).toBe(10)
  })

  it('correctly picks theme icons based on keywords', () => {
    expect(getThemeIcon({ eventName: '结婚纪念日' } as any)).toBe('favorite')
    expect(getThemeIcon({ eventName: '发工资倒计时' } as any)).toBe('payments')
    expect(getThemeIcon({ eventName: '高考冲刺' } as any)).toBe('school')
    expect(getThemeIcon({ eventName: '国庆放假' } as any)).toBe('beach_access')
    expect(getThemeIcon({ eventName: '新年元旦' } as any)).toBe('celebration')
    expect(getThemeIcon({ eventName: '生日快乐' } as any)).toBe('cake')
    expect(getThemeIcon({ eventName: '普通事件' } as any)).toBe('calendar_today')
  })

  it('generates background styles for image and color types', () => {
    const colorStyle = getBackgroundStyle({
      backgroundType: 'color',
      backgroundColor: '#f2ebd9',
    } as any)
    expect(colorStyle).toEqual({ backgroundColor: '#f2ebd9' })

    const imgStyle = getBackgroundStyle({
      backgroundType: 'image',
      backgroundImage: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    } as any)
    expect(imgStyle.background).toContain('linear-gradient')
  })

  it('generates 42 calendar grid cells for mini calendar', () => {
    const cal = getCalendarData()
    expect(cal.days).toHaveLength(42)
    expect(cal.month).toBeGreaterThanOrEqual(1)
    expect(cal.month).toBeLessThanOrEqual(12)
  })
})
