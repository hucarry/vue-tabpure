export type AnswerCategory = 'all' | 'zen' | 'healing' | 'rational' | 'classic' | 'humorous'

export interface AnswerRecord {
  id: string
  question: string
  answer: string
  timestamp: number
  isFavorite?: boolean
  category?: string
}

export interface OracleWord {
  word: string
  pinyin: string
  desc: string
  tag: string
  color: string
}

export interface CustomAnswer {
  id: string
  text: string
  category: string
  createdAt: number
}

export interface AnswerbookSettings {
  autoFlip: boolean
  enableSound: boolean
  defaultCategory: AnswerCategory
}
