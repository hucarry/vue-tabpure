export type OffworkTimeFormat = 'colon' | 'chinese'
export type OffworkTimePrecision = 'hms' | 'hm' | 'h'

export interface OffworkConfig {
  workdays: number[] // 1-7 对应周一到周日
  workTimeStart: string // "09:00"
  workTimeEnd: string // "18:00"
  timeFormat: OffworkTimeFormat
  timePrecision: OffworkTimePrecision
  dailyIncome: number // 每天收入（元）
  payday: number // 发薪日 (1-31)
  fontColor: string
  bgType: 'color' | 'image'
  bgColor: string
  bgImage: string
  fontFamily: string
  showPayday: boolean
  showFriday: boolean
  showHoliday: boolean
  showIncome: boolean
}

export const defaultOffworkConfig: OffworkConfig = {
  workdays: [1, 2, 3, 4, 5],
  workTimeStart: '09:00',
  workTimeEnd: '18:00',
  timeFormat: 'colon',
  timePrecision: 'hms',
  dailyIncome: 1000,
  payday: 10,
  fontColor: '#595959',
  bgType: 'color',
  bgColor: '#ffffff',
  bgImage: '',
  fontFamily: 'HarmonyOS',
  showPayday: true,
  showFriday: true,
  showHoliday: true,
  showIncome: true,
}

export const offworkBgPresets = [
  '#ffffff',
  '#facc15',
  '#ef4444',
  '#3f2e26',
  '#65a30d',
  '#0f294a',
  '#c8a96e',
  '#faf5eb',
  '#261522',
  '#b91c1c',
  '#1d4ed8',
  '#86efac',
  '#0f4c5c',
]

export const offworkFontColorPresets = [
  '#ffffff',
  '#007aff',
  '#9333ea',
  '#ec4899',
  '#ef4444',
  '#f97316',
  '#595959',
  '#65a30d',
  '#3b82f6',
]

export const offworkFontOptions = [
  { label: 'HarmonyOS', value: 'HarmonyOS' },
  { label: '系统默认', value: 'system-ui, -apple-system, sans-serif' },
  { label: '等宽数字', value: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
]
