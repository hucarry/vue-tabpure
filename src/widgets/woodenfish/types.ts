export type WoodenFishTheme = 'classic' | 'gold' | 'jade' | 'sakura' | 'neon'

export interface WoodenFishConfig {
  customText: string
  autoplay: boolean
  autoplaySpeed: number // ms (e.g., 1000)
  volume: number // 0 to 1
  pitch: number // 0.5 to 2.0
  theme: WoodenFishTheme
}

export interface ClickRecord {
  id: number
  text: string
  x: number
  y: number
}

export interface WoodenFishStats {
  total: number
  history: Record<string, number>
}

export interface DayStat {
  label: string
  val: number
}

export const defaultWoodenFishConfig: WoodenFishConfig = {
  customText: '功德 +1',
  autoplay: false,
  autoplaySpeed: 1000,
  volume: 0.8,
  pitch: 1.0,
  theme: 'classic',
}

export const PRESET_TEXTS = ['功德 +1', '烦恼 -1', '好运 +1', '暴富 +99', '工资 +10000']
export const THEME_OPTIONS: Array<{ key: WoodenFishTheme; label: string }> = [
  { key: 'classic', label: '经典黑' },
  { key: 'gold', label: '赛博金' },
  { key: 'jade', label: '静心翠' },
  { key: 'sakura', label: '桃花粉' },
  { key: 'neon', label: '霓虹紫' },
]
