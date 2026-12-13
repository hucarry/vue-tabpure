import type { FocusRecord, TimerSettings, TimerState, TimerMode } from './types'
import { createUniqueId } from '../../utils/id'
import { getJsonStorage } from '../../utils/storageAdapter'
export function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function prior(date: Date, count: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - count, 12)
}
export function summarize(history: FocusRecord[], now: Date) {
  const totals = new Map<string, number>()
  let totalMinutes = 0,
    todayCount = 0
  const today = dateKey(now)
  for (const record of history) {
    totalMinutes += record.duration
    totals.set(record.date, (totals.get(record.date) ?? 0) + record.duration)
    if (record.date === today) todayCount++
  }
  const days = Array.from({ length: 30 }, (_, index) => {
    const date = dateKey(prior(now, 29 - index))
    return { date, minutes: totals.get(date) ?? 0 }
  })
  let streak = 0
  for (let i = totals.has(today) ? 0 : 1; totals.has(dateKey(prior(now, i))); i++) streak++
  return { todayCount, todayMinutes: totals.get(today) ?? 0, totalMinutes, days, streak }
}
function bounded(n: number, limit: number, fallback: number) {
  return Number.isInteger(n) && n >= 1 && n <= limit ? n : fallback
}
export function validSettings(s: TimerSettings): TimerSettings {
  return {
    focus: bounded(s.focus, 120, 25),
    rest: bounded(s.rest, 60, 5),
    longRest: bounded(s.longRest, 90, 15),
    autoStart: s.autoStart === true,
    alert: s.alert !== false,
    volume: Number.isFinite(s.volume) ? Math.min(1, Math.max(0, s.volume)) : 0.2,
  }
}
export function phase(mode: TimerMode, settings: TimerSettings, start?: number) {
  const duration = settings[mode] * 60000
  return {
    mode,
    duration,
    remaining: duration,
    session: start === undefined ? '' : createUniqueId('focus'),
    status: start === undefined ? ('idle' as const) : ('running' as const),
    endAt: start === undefined ? 0 : start + duration,
  }
}
function validHistory(value: unknown): FocusRecord[] {
  if (!Array.isArray(value)) return []
  const ids = new Set<string>()
  return value.filter((r) => {
    if (
      !r ||
      typeof r.id !== 'string' ||
      ids.has(r.id) ||
      typeof r.date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(r.date) ||
      !Number.isFinite(new Date(`${r.date}T12:00:00`).getTime()) ||
      typeof r.time !== 'string' ||
      !Number.isFinite(r.duration) ||
      r.duration <= 0
    )
      return false
    ids.add(r.id)
    return true
  })
}
export function initialState(suffix: string, preview: boolean): TimerState {
  const read = (key: string, n: number) => (preview ? n : getJsonStorage(key + suffix, n))
  const settings = validSettings({
    focus: read('pomodoro-focus-time', 1500) / 60,
    rest: read('pomodoro-rest-time', 300) / 60,
    longRest: 15,
    volume: 0.2,
    autoStart: false,
    alert: true,
  })
  const history = preview ? [] : validHistory(getJsonStorage('itab-pomodoro-history' + suffix, []))
  return { ...phase('focus', settings), settings, history, round: history.length % 4 }
}
export function normalizeState(raw: unknown, fallback: TimerState): TimerState {
  const s = raw as TimerState
  if (!s?.settings || !['focus', 'rest', 'longRest'].includes(s.mode)) return fallback
  const settings = validSettings(s.settings)
  const history = validHistory(s.history)
  const round = Number.isInteger(s.round) && s.round >= 0 && s.round < 4 ? s.round : 0
  const base = { settings, history, round }
  if (
    (s.status === 'paused' || s.status === 'running') &&
    typeof s.session === 'string' &&
    s.session &&
    Number.isFinite(s.duration) &&
    s.duration > 0 &&
    s.duration <= 7200000 &&
    Number.isFinite(s.remaining) &&
    s.remaining >= 0 &&
    s.remaining <= s.duration &&
    Number.isFinite(s.endAt) &&
    s.endAt >= 0 &&
    s.endAt < 8640000000000000
  )
    return { ...s, ...base }
  return { ...base, ...phase(s.mode, settings) }
}
// Store history and the new phase together so observers never see half a transition.
export function complete(s: TimerState, now: number): TimerState {
  if (s.status !== 'running' || s.endAt > now) return s
  const focus = s.mode === 'focus'
  const round = focus ? (s.round + 1) % 4 : s.round
  const mode = focus ? (round === 0 ? 'longRest' : 'rest') : 'focus'
  const date = new Date(s.endAt)
  const record = {
    id: s.session,
    date: dateKey(date),
    time: `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
    duration: Math.round(s.duration / 60000),
  }
  const history =
    focus && !s.history.some((i) => i.id === s.session) ? [record, ...s.history] : s.history
  // Never count unattended cycles after a long sleep or a closed browser.
  const start = s.settings.autoStart && now - s.endAt < 5000 ? s.endAt : undefined
  return { ...s, ...phase(mode, s.settings, start), history, round }
}
