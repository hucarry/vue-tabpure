export interface Language {
  code: string
  name: string
  locale: string
}

export const languages: Language[] = [
  { code: 'zh', name: '中文', locale: 'zh-CN' },
  { code: 'en', name: '英语', locale: 'en-US' },
  { code: 'ja', name: '日语', locale: 'ja-JP' },
  { code: 'ko', name: '韩语', locale: 'ko-KR' },
  { code: 'fr', name: '法语', locale: 'fr-FR' },
  { code: 'es', name: '西班牙语', locale: 'es-ES' },
  { code: 'de', name: '德语', locale: 'de-DE' },
]

export interface TranslationPair {
  id: string
  sourceText: string
  targetText: string
  sourceLang: string
  targetLang: string
  timestamp: number
}

export interface GlossaryItem {
  id: string
  sourceText: string
  targetText: string
  sourceLang: string
  targetLang: string
}

export const defaultGlossary: GlossaryItem[] = [
  { id: '1', sourceLang: 'en', targetLang: 'zh', sourceText: 'itab', targetText: '新标签页组件库' },
  {
    id: '2',
    sourceLang: 'zh',
    targetLang: 'en',
    sourceText: '新标签页',
    targetText: 'New Tab Page',
  },
]
