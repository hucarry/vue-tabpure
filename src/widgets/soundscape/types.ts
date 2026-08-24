export interface SoundPreset {
  name: string
  rain: number
  wave: number
  fire: number
  icon: string
}

export interface TimerOption {
  label: string
  value: number
}

export const SOUND_PRESETS: SoundPreset[] = [
  { name: '雨夜篝火', rain: 75, wave: 0, fire: 65, icon: 'tsunami' },
  { name: '夏日沙滩', rain: 0, wave: 80, fire: 0, icon: 'beach_access' },
  { name: '雷雨交加', rain: 85, wave: 30, fire: 0, icon: 'thunderstorm' },
  { name: '林中露营', rain: 15, wave: 0, fire: 85, icon: 'forest' },
  { name: '治愈海洋', rain: 20, wave: 65, fire: 30, icon: 'sailing' },
  { name: '深度专注', rain: 50, wave: 40, fire: 20, icon: 'self_improvement' },
]

export const TIMER_OPTIONS: TimerOption[] = [
  { label: '关闭', value: 0 },
  { label: '15分', value: 15 * 60 },
  { label: '30分', value: 30 * 60 },
  { label: '45分', value: 45 * 60 },
  { label: '60分', value: 60 * 60 },
]
