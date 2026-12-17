import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { formatCityTime, getCityOption } from '../widgets/worldclock/worldClockEngine'
import {
  decodeBase64Utf8,
  encodeBase64Utf8,
  formatJsonText,
  formatTimestamp,
  generateUuidV4,
  parseDateToTimestamp,
} from '../widgets/devtools/devToolsEngine'
import {
  computeHabitStreak,
  getDateKey,
  getDefaultHabits,
  isHabitDoneOnDate,
  toggleHabitDate,
} from '../widgets/habits/habitsEngine'
import { formatStarCount } from '../widgets/githubtrending/githubTrendingEngine'
import { getDaysUntil, getNextHoliday } from '../widgets/holidays/holidaysEngine'
import WorldClockWidget from '../widgets/worldclock/WorldClockWidget.vue'
import DevToolsWidget from '../widgets/devtools/DevToolsWidget.vue'
import HabitsWidget from '../widgets/habits/HabitsWidget.vue'
import GithubTrendingWidget from '../widgets/githubtrending/GithubTrendingWidget.vue'
import HolidaysWidget from '../widgets/holidays/HolidaysWidget.vue'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.restoreAllMocks()
})

describe('new widgets engines', () => {
  it('formats world clock city times', () => {
    const res = formatCityTime(getCityOption('shanghai'), new Date('2026-12-17T06:00:00Z'), true)
    expect(res.name).toBe('上海')
    expect(res.timeText).toBe('14:00')
    expect(res.isDaytime).toBe(true)
  })

  it('handles devtools conversions and UUID generation', () => {
    const ts = parseDateToTimestamp('2026-12-17 12:00:00')
    expect(ts).not.toBeNull()
    expect(formatTimestamp(ts!)).toBe('2026-12-17 12:00:00')

    const jsonRes = formatJsonText('{"a":1}', 2)
    expect(jsonRes.ok).toBe(true)
    expect(formatJsonText('{bad}').ok).toBe(false)

    const b64 = encodeBase64Utf8('你好 TabPure')
    expect(decodeBase64Utf8(b64)).toEqual({ ok: true, text: '你好 TabPure' })
    expect(generateUuidV4()).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('toggles habit check-ins and computes streaks', () => {
    const today = new Date(2026, 11, 17)
    const key = getDateKey(today)
    const yesterdayKey = getDateKey(new Date(2026, 11, 16))
    let habit = getDefaultHabits()[0]!
    expect(isHabitDoneOnDate(habit, key)).toBe(false)
    habit = toggleHabitDate(habit, yesterdayKey)
    habit = toggleHabitDate(habit, key)
    expect(isHabitDoneOnDate(habit, key)).toBe(true)
    expect(computeHabitStreak(habit, today)).toBe(2)
  })

  it('formats GitHub star counts and computes holiday countdowns', () => {
    expect(formatStarCount(12500)).toBe('12.5k')
    expect(formatStarCount(420)).toBe('420')
    expect(getDaysUntil('2027-01-01', new Date(2026, 11, 17))).toBe(15)
    expect(getNextHoliday(new Date(2026, 11, 17)).name).toBe('元旦')
  })
})

describe('new widgets components', () => {
  it.each([
    ['WorldClockWidget', WorldClockWidget, '.wc-card'],
    ['DevToolsWidget', DevToolsWidget, '.dt-card'],
    ['HabitsWidget', HabitsWidget, '.hb-card'],
    ['GithubTrendingWidget', GithubTrendingWidget, '.gh-card'],
    ['HolidaysWidget', HolidaysWidget, '.hl-card'],
  ] as const)('mounts %s at 2x2 cleanly', (_name, Comp, selector) => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const wrapper = mount(Comp, {
      props: { layoutSize: '2x2' },
      global: { stubs: { Teleport: true } },
    })
    expect(wrapper.find(selector).exists()).toBe(true)
    wrapper.unmount()
  })
})
