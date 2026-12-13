import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, type EffectScope } from 'vue'
import { PRESET_TEMPLATES } from '../widgets/cutdown/presets'
import { useCutdownEngine } from '../widgets/cutdown/composables/useCutdownEngine'
import { usePomodoroEngine } from '../widgets/pomodoro/composables/usePomodoroEngine'
import { getDefaultWidgetsByTab, widgetDefinitionsById } from '../widgets/registry'
import { calculateCutdownStats, formatDateYMD, parseDate } from '../widgets/cutdown/dates'
import type { CutdownItem } from '../widgets/cutdown/types'
import {
  complete,
  initialState,
  normalizeState,
  summarize,
  validSettings,
} from '../widgets/pomodoro/timer'
import type { TimerSettings, TimerState } from '../widgets/pomodoro/types'
function item(partial: Partial<CutdownItem>): CutdownItem {
  return {
    id: 'x',
    title: 'x',
    category: 'special',
    targetDate: '2024-02-29',
    countMode: 'countdown',
    repeat: 'yearly',
    theme: 'blue',
    illustration: 'special-cake',
    createdAt: Date.now(),
    ...partial,
  }
}
const settings: TimerSettings = {
  focus: 1,
  rest: 1,
  longRest: 15,
  autoStart: false,
  alert: true,
  volume: 0.2,
}
let scope: EffectScope
beforeEach(() => {
  localStorage.clear()
  scope = effectScope()
  vi.useFakeTimers()
})
afterEach(() => {
  scope.stop()
  vi.useRealTimers()
})
describe('date rules', () => {
  it('validates dates and clamps leap day to February 28 in common years', () => {
    expect(parseDate('2024-02-30')).toBeNull()
    const stats = calculateCutdownStats(item({ targetDate: '2024-02-29' }), new Date(2025, 1, 1))
    expect(stats.actualTargetDateStr).toBe('2025-02-28')
    expect(stats.diffDays).toBe(27)
  })
  it('clamps monthly day 31 to month end and supports weekly recurrence', () => {
    const monthly = calculateCutdownStats(
      item({ targetDate: '2026-01-31', repeat: 'monthly' }),
      new Date(2026, 1, 1),
    )
    expect(monthly.actualTargetDateStr).toBe('2026-02-28')
    const weekly = calculateCutdownStats(
      item({ targetDate: '2026-01-01', repeat: 'weekly' }),
      new Date(2026, 0, 10),
    )
    expect(weekly.actualTargetDateStr).toBe('2026-01-15')
  })
  it('includes the current day when requested and formats local dates', () => {
    const stats = calculateCutdownStats(
      item({ targetDate: '2026-12-13', includeToday: true }),
      new Date(2026, 11, 13, 23, 59),
    )
    expect(stats.isToday).toBe(true)
    expect(stats.diffDays).toBe(1)
    expect(formatDateYMD(new Date(2026, 11, 13))).toBe('2026-12-13')
  })
  it('supports lunar birthdays and handles invalid settings', () => {
    const stats = calculateCutdownStats(
      item({ targetDate: '2026-02-17', lunar: true }),
      new Date(2027, 1, 1),
    )
    expect(stats.actualTargetDateStr).toBe('2027-02-06')
    expect(
      validSettings({ focus: 0, rest: 999, longRest: 0, autoStart: false, alert: true, volume: 2 }),
    ).toMatchObject({ focus: 25, rest: 5, longRest: 15, volume: 1 })
  })
})
describe('pomodoro rules', () => {
  it('restores a running phase from its end timestamp without resetting progress', () => {
    const state: TimerState = {
      ...initialState('-x', false),
      ...{
        mode: 'focus' as const,
        status: 'running' as const,
        duration: 60000,
        remaining: 60000,
        endAt: Date.now() + 60000,
        session: 's',
      },
    }
    const restored = normalizeState(state, state)
    expect(restored.endAt).toBe(state.endAt)
    expect(restored.session).toBe('s')
  })
  it('switches to long rest after four focus rounds and deduplicates the session', () => {
    let state: TimerState = {
      ...initialState('-x', false),
      mode: 'focus' as const,
      status: 'running' as const,
      duration: 60000,
      remaining: 0,
      endAt: Date.now() - 1,
      session: 'same',
      round: 3,
      settings,
    }
    state = complete(state, Date.now())
    expect(state.mode).toBe('longRest')
    expect(state.round).toBe(0)
    expect(state.history).toHaveLength(1)
    state = complete(state, Date.now() + 1000)
    expect(state.history).toHaveLength(1)
  })
  it('does not auto-complete an unattended phase after a long sleep', () => {
    const state: TimerState = {
      ...initialState('-x', false),
      mode: 'focus' as const,
      status: 'running' as const,
      duration: 60000,
      remaining: 0,
      endAt: Date.now() - 600000,
      session: 'old',
      round: 0,
      settings: { ...settings, autoStart: true },
    }
    const next = complete(state, Date.now())
    expect(next.status).toBe('idle')
    expect(next.mode).toBe('rest')
    expect(next.history).toHaveLength(1)
  })
  it('summarizes local dates, totals and streaks', () => {
    const now = new Date(2026, 11, 13, 12)
    const history = [
      { id: '1', date: '2026-12-13', time: '10:00', duration: 25 },
      { id: '2', date: '2026-12-12', time: '10:00', duration: 25 },
    ]
    const result = summarize(history, now)
    expect(result.todayCount).toBe(1)
    expect(result.todayMinutes).toBe(25)
    expect(result.totalMinutes).toBe(50)
    expect(result.streak).toBe(2)
  })
})

it('keeps Spring Festival distinct from Gregorian New Year', () => {
  const holidays = PRESET_TEMPLATES.filter((p) => p.category === 'holiday')
  expect(
    holidays.map(
      (p) =>
        calculateCutdownStats(item({ ...p, targetDate: p.annualAnchor! }), new Date(2026, 11, 13))
          .actualTargetDateStr,
    ),
  ).toEqual(['2027-01-01', '2027-02-06'])
})
it('recomputes on local midnight and keeps an emptied list empty', () => {
  vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 59))
  const e = scope.run(() => useCutdownEngine('midnight'))!
  const entry = e.addItem(item({ targetDate: '2027-01-01' }))
  expect(e.activeStats.value?.diffDays).toBe(1)
  vi.advanceTimersByTime(1100)
  expect(e.activeStats.value?.isToday).toBe(true)
  e.removeItem(entry.id)
  expect(scope.run(() => useCutdownEngine('midnight'))!.items.value).toHaveLength(0)
})
it('keeps multiple instances and previews isolated, with no default desktop change', () => {
  for (const id of ['component:cutdown', 'component:pomodoro'] as const) {
    expect(widgetDefinitionsById[id]?.status).toBe('published')
    expect(Object.values(getDefaultWidgetsByTab()).flat()).not.toContain(id)
  }
  const a = scope.run(() => useCutdownEngine('a'))!
  a.addItem(item({}))
  expect(scope.run(() => useCutdownEngine('a', true))!.items.value).toHaveLength(0)
  expect(scope.run(() => useCutdownEngine('b'))!.items.value).toHaveLength(0)
})
it('resumes a paused clock and records the local finish date just once', () => {
  vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 30))
  const first = scope.run(() => usePomodoroEngine('a'))!
  first.saveSettings({ ...settings, alert: false })
  first.startTimer()
  vi.advanceTimersByTime(17000)
  first.pauseTimer()
  scope.stop()
  scope = effectScope()
  vi.advanceTimersByTime(5000)
  const restored = scope.run(() => usePomodoroEngine('a'))!
  expect(restored.timeLeft.value).toBe(43)
  expect(restored.status.value).toBe('paused')
  restored.startTimer()
  vi.advanceTimersByTime(43000)
  restored.tick()
  expect(restored.history.value).toMatchObject([{ date: '2027-01-01', duration: 1 }])
  expect(restored.mode.value).toBe('rest')
  expect(restored.stats.value.todayCount).toBe(1)
})
it('automatically enters the next phase only on a timely completion', () => {
  const s = initialState('-auto', false)
  const endAt = Date.now()
  const next = complete(
    { ...s, status: 'running', session: 'f', settings: { ...settings, autoStart: true }, endAt },
    endAt + 500,
  )
  expect(next.status).toBe('running')
  expect(next.endAt).toBe(endAt + 60000)
  expect(next.mode).toBe('rest')
})
