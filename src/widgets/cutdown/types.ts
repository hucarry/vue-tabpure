export type CutdownCategory = 'love' | 'exam' | 'special' | 'custom' | 'birthday' | 'holiday'

export type CountMode = 'countdown' | 'countup' | 'auto'

export type RepeatType = 'none' | 'yearly' | 'monthly' | 'weekly'

export type ThemeType =
  | 'rose'
  | 'sunset'
  | 'blue'
  | 'emerald'
  | 'purple'
  | 'amber'
  | 'cyan'
  | 'dark'

export type IllustrationType =
  // 恋爱类
  | 'love-heart'
  | 'love-couple'
  | 'love-bouquet'
  | 'love-ring'
  // 考试类
  | 'exam-study'
  | 'exam-grad'
  | 'exam-rocket'
  | 'exam-target'
  // 纪念日类
  | 'special-cake'
  | 'special-gift'
  | 'special-balloon'
  | 'special-star'
  // 自定义通用类
  | 'custom-hourglass'
  | 'custom-compass'
  | 'custom-calendar'

export interface CutdownItem {
  id: string
  title: string
  category: CutdownCategory
  targetDate: string // YYYY-MM-DD
  countMode: CountMode
  repeat: RepeatType
  theme: ThemeType
  illustration: IllustrationType
  notes?: string
  includeToday?: boolean
  lunar?: boolean
  icon?: string
  color?: string
  photo?: string
  isPinned?: boolean
  createdAt: number
}

export interface CutdownSettings {
  activeId?: string
  cardStyle?: 'glass' | 'gradient' | 'minimal' | 'illustration' | 'flip' | 'calendar' | 'frame'
  rotateSeconds?: number
}

export interface MilestoneItem {
  label: string
  daysTarget: number
  targetDateStr: string
  daysDiff: number
  isAchieved: boolean
}

export interface CutdownCalculated {
  diffDays: number
  isPassed: boolean
  isToday: boolean
  prefix: string
  unit: string
  formattedTargetDate: string
  actualTargetDateStr: string
  progressPercent: number
  nextMilestones: MilestoneItem[]
  categoryLabel: string
}
