import { ref, computed, getCurrentScope, onScopeDispose, watch } from 'vue'
import { getJsonStorage, hasPendingWrite } from '../../../utils/storageAdapter'
import { useWidgetStorageState } from '../../../composables/useWidgetStorage'
import { unlockAudioContext } from '../../../utils/audioManager'
import {
  phase,
  complete,
  normalizeState,
  initialState,
  summarize,
  validSettings,
  dateKey,
} from '../timer'
import type { TimerMode, TimerSettings, TimerState } from '../types'
import { useTimerAudio } from './useTimerAudio'
export function usePomodoroEngine(widgetId?: string, preview = false) {
  const suffix = widgetId ? `-${widgetId}` : ''
  const key = 'itab-pomodoro-state' + suffix
  const initial = initialState(suffix, preview)
  const {
    data: state,
    status: saveStatus,
    flush,
  } = useWidgetStorageState<TimerState>('itab-pomodoro-state', initial, {
    widgetId,
    preview,
    syncTabs: true,
    migrate: (raw) => normalizeState(raw, initial),
  })
  const now = ref(Date.now())
  const mode = computed(() => state.value.mode)
  const status = computed(() => state.value.status)
  const settings = computed(() => state.value.settings)
  const history = computed(() => state.value.history)
  const today = computed(() => dateKey(new Date(now.value)))
  const stats = computed(() => summarize(history.value, new Date(today.value + 'T12:00:00')))
  const timeLeft = computed(() =>
    Math.ceil(
      Math.min(
        state.value.duration,
        Math.max(
          0,
          status.value === 'running' ? state.value.endAt - now.value : state.value.remaining,
        ),
      ) / 1000,
    ),
  )
  const progress = computed(() => (timeLeft.value * 1000) / state.value.duration)
  const timeDisplay = computed(
    () =>
      `${String(Math.floor(timeLeft.value / 60)).padStart(2, '0')}:${String(timeLeft.value % 60).padStart(2, '0')}`,
  )
  const audio = useTimerAudio(computed(() => settings.value.volume))
  let completing = false
  function latest() {
    return hasPendingWrite(key)
      ? state.value
      : normalizeState(getJsonStorage(key, state.value), initial)
  }
  function settle() {
    const current = latest()
    if (
      current.status !== 'running' ||
      current.session !== state.value.session ||
      current.endAt > Date.now()
    )
      return
    const next = complete(current, Date.now())
    if (next === current) return
    state.value = next
    if (current.settings.alert && Date.now() - current.endAt < 5000) audio.chime()
  }
  function tick() {
    if (preview) return
    now.value = Date.now()
    if (status.value !== 'running' || state.value.endAt > now.value || completing) return
    // Web Locks serializes tabs. Without it, reread the session before each idempotent transition.
    if (!navigator.locks) {
      settle()
      return
    }
    completing = true
    void navigator.locks
      .request(key, settle)
      .catch(settle)
      .finally(() => {
        completing = false
      })
  }
  function startTimer() {
    if (preview || status.value === 'running') return
    if (settings.value.alert) {
      try {
        unlockAudioContext()
      } catch {
        audio.error.value = '无法启用提示音'
      }
    }
    now.value = Date.now()
    if (status.value === 'paused')
      state.value = { ...state.value, status: 'running', endAt: now.value + state.value.remaining }
    else state.value = { ...state.value, ...phase(mode.value, settings.value, now.value) }
  }
  function pauseTimer() {
    if (status.value !== 'running') return
    tick()
    if (status.value !== 'running' || !timeLeft.value) return
    state.value = {
      ...state.value,
      status: 'paused',
      remaining: Math.min(state.value.duration, state.value.endAt - now.value),
      endAt: 0,
    }
  }
  function switchMode(next: TimerMode) {
    state.value = { ...state.value, ...phase(next, settings.value) }
  }
  function resetTimer() {
    switchMode(mode.value)
  }
  function saveSettings(values: TimerSettings) {
    const config = validSettings(values)
    state.value = {
      ...state.value,
      settings: config,
      ...(status.value === 'idle' ? phase(mode.value, config) : {}),
    }
  }
  function clearHistory() {
    state.value = { ...state.value, history: [], round: 0 }
  }
  let timer: number | undefined
  function reschedule() {
    window.clearInterval(timer)
    if (preview) return
    if (status.value === 'running') timer = window.setInterval(tick, 500)
    else if (mounted) timer = window.setInterval(tick, 30000)
  }
  const mounted = !!getCurrentScope()
  if (!preview) {
    watch(status, reschedule, { flush: 'sync', immediate: true })
    tick()
    if (mounted) {
      document.addEventListener('visibilitychange', tick)
      window.addEventListener('pageshow', tick)
      onScopeDispose(() => {
        window.clearInterval(timer)
        document.removeEventListener('visibilitychange', tick)
        window.removeEventListener('pageshow', tick)
      })
    }
  }
  return {
    mode,
    status,
    history,
    settings,
    stats,
    timeLeft,
    timeDisplay,
    progress,
    audio,
    saveStatus,
    flush,
    startTimer,
    pauseTimer,
    resetTimer,
    switchMode,
    saveSettings,
    clearHistory,
    tick,
    round: computed(() => state.value.round),
  }
}
export type PomodoroEngine = ReturnType<typeof usePomodoroEngine>
