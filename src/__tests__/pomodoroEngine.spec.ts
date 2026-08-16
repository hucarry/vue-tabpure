import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { usePomodoroEngine } from '../widgets/pomodoro/composables/usePomodoroEngine'

describe('Pomodoro Engine Tests', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('initializes timer in focus mode with idle status', () => {
    const engine = usePomodoroEngine('test-pomodoro-id')
    expect(engine.mode.value).toBe('focus')
    expect(engine.status.value).toBe('idle')
    expect(engine.timeDisplay.value).toBe('25:00')
  })

  it('runs timer countdown and pauses correctly', () => {
    const engine = usePomodoroEngine('test-pomodoro-id')
    engine.startTimer()
    expect(engine.status.value).toBe('running')

    vi.advanceTimersByTime(2000)
    expect(engine.timeLeft.value).toBe(1498)
    expect(engine.timeDisplay.value).toBe('24:58')

    engine.pauseTimer()
    expect(engine.status.value).toBe('paused')
    vi.advanceTimersByTime(2000)
    expect(engine.timeLeft.value).toBe(1498)
  })

  it('switches between focus and rest modes', () => {
    const engine = usePomodoroEngine('test-pomodoro-id')
    engine.switchMode('rest')
    expect(engine.mode.value).toBe('rest')
    expect(engine.timeDisplay.value).toBe('05:00')

    engine.switchMode('focus')
    expect(engine.mode.value).toBe('focus')
    expect(engine.timeDisplay.value).toBe('25:00')
  })
})
