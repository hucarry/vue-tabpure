export const modeNames = { focus: '专注', rest: '短休息', longRest: '长休息' }
export type TimerMode = keyof typeof modeNames
export type TimerStatus = 'idle' | 'running' | 'paused'
export interface FocusRecord {
  id: string
  date: string
  time: string
  duration: number
}
export interface TimerSettings {
  focus: number
  rest: number
  longRest: number
  autoStart: boolean
  alert: boolean
  volume: number
}
export interface TimerState {
  mode: TimerMode
  status: TimerStatus
  duration: number
  remaining: number
  endAt: number
  session: string
  round: number
  history: FocusRecord[]
  settings: TimerSettings
}
