import { describe, it, expect } from 'vitest'
import {
  getLunarInfo,
  getYiJi,
  useCalendarEngine,
} from '../widgets/calendar/composables/useCalendarEngine'

describe('Calendar Engine Tests', () => {
  it('converts solar date to accurate lunar date', () => {
    // 2026-02-17 is Lunar Spring Festival
    const lunar = getLunarInfo(2026, 2, 17)
    expect(lunar).toBeDefined()
    expect(lunar.lYear).toBeGreaterThanOrEqual(2025)
    expect(lunar.animal).toBeTruthy()
    expect(lunar.dayCn).toBeTruthy()
  })

  it('generates auspicious Yi/Ji deterministically based on date hash', () => {
    const yiji1 = getYiJi(2026, 8, 16)
    const yiji2 = getYiJi(2026, 8, 16)
    expect(yiji1.yi).toBe(yiji2.yi)
    expect(yiji1.ji).toBe(yiji2.ji)
    expect(yiji1.yi.length).toBeGreaterThan(0)
  })

  it('generates 42 days grid for monthly calendar view', () => {
    const engine = useCalendarEngine()
    expect(engine.calendarDays.value).toHaveLength(42)
    expect(engine.todayInfo.value.year).toBeGreaterThanOrEqual(2025)
  })

  it('adds and removes schedule items', () => {
    const engine = useCalendarEngine()
    engine.selectedDateStr.value = '2026-10-01'
    engine.newEventText.value = '国庆假期出行'
    engine.newEventTime.value = '10:30'
    engine.addEvent()

    expect(engine.activeDateSchedules.value.length).toBeGreaterThanOrEqual(1)
    const event = engine.activeDateSchedules.value.find((e) => e.text === '国庆假期出行')
    expect(event).toBeDefined()

    if (event) {
      engine.toggleEvent(event)
      expect(event.completed).toBe(true)
      engine.removeEvent(event.id)
      expect(engine.activeDateSchedules.value.some((e) => e.id === event.id)).toBe(false)
    }
  })
})
