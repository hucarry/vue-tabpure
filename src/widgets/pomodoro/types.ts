export type TimerMode = 'focus' | 'rest'
export type TimerStatus = 'idle' | 'running' | 'paused'

export interface FocusRecord {
  id: string
  date: string // YYYY-MM-DD
  time: string // HH:MM
  duration: number // minutes
}
