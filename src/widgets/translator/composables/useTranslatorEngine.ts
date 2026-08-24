import { ref, watch } from 'vue'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import { createUniqueId } from '../../../utils/id'
import { languages, defaultGlossary, type TranslationPair, type GlossaryItem } from '../types'

// Predefined offline dictionary for multi-language mockup
export const OFFLINE_DICT: Record<string, Record<string, string>> = {
  hello: {
    zh: '你好',
    en: 'Hello',
    ja: 'こんにちは',
    ko: '안녕하세요',
    fr: 'Bonjour',
    es: 'Hola',
    de: 'Hallo',
  },
  world: { zh: '世界', en: 'World', ja: '世界', ko: '세계', fr: 'monde', es: 'mundo', de: 'Welt' },
  'thank you': {
    zh: '谢谢',
    en: 'Thank you',
    ja: 'ありがとう',
    ko: '감사합니다',
    fr: 'Merci',
    es: 'Gracias',
    de: 'Danke',
  },
  'how are you': {
    zh: '你好吗',
    en: 'How are you',
    ja: 'お元気ですか',
    ko: '어떻게 지내세요',
    fr: 'Comment ça va',
    es: 'Cómo estás',
    de: 'Wie geht es dir',
  },
  'i love you': {
    zh: '我爱你',
    en: 'I love you',
    ja: '愛しています',
    ko: '사랑해요',
    fr: "Je t'aime",
    es: 'Te amo',
    de: 'Ich liebe dich',
  },
  'good morning': {
    zh: '早上好',
    en: 'Good morning',
    ja: 'おはようございます',
    ko: '좋은 아침',
    fr: 'Bonjour',
    es: 'Buenos días',
    de: 'Guten Morgen',
  },
  'good night': {
    zh: '晚安',
    en: 'Good night',
    ja: 'おやすみなさい',
    ko: '잘 자요',
    fr: 'Bonne nuit',
    es: 'Buenas noches',
    de: 'Gute Nacht',
  },
  goodbye: {
    zh: '再见',
    en: 'Goodbye',
    ja: 'さようなら',
    ko: '안녕히 가세요',
    fr: 'Au revoir',
    es: 'Adiós',
    de: 'Auf Wiedersehen',
  },
  yes: { zh: '是的', en: 'Yes', ja: 'はい', ko: '네', fr: 'Oui', es: 'Sí', de: 'Ja' },
  no: { zh: '不', en: 'No', ja: 'いいえ', ko: '아니요', fr: 'Non', es: 'No', de: 'Nein' },
  please: {
    zh: '请',
    en: 'Please',
    ja: 'お願いします',
    ko: '부탁합니다',
    fr: "S'il vous plaît",
    es: 'Por favor',
    de: 'Bitte',
  },
  sorry: {
    zh: '对不起',
    en: 'Sorry',
    ja: 'ごめんなさい',
    ko: '죄송합니다',
    fr: 'Désolé',
    es: 'Lo siento',
    de: 'Es tut mir leid',
  },
  help: {
    zh: '帮助',
    en: 'Help',
    ja: '助けて',
    ko: '도와주세요',
    fr: 'Aide',
    es: 'Ayuda',
    de: 'Hilfe',
  },
  welcome: {
    zh: '欢迎',
    en: 'Welcome',
    ja: 'ようこそ',
    ko: '환영합니다',
    fr: 'Bienvenue',
    es: 'Bienvenido',
    de: 'Willkommen',
  },
}

export const MOCK_WORDS: Record<string, string[]> = {
  zh: [
    '系统',
    '应用',
    '信息',
    '数据',
    '网络',
    '平台',
    '服务',
    '安全',
    '开发',
    '技术',
    '管理',
    '运营',
    '用户',
    '体验',
    '设计',
    '创新',
    '价值',
    '智慧',
    '未来',
    '连接',
  ],
  en: [
    'system',
    'application',
    'information',
    'data',
    'network',
    'platform',
    'service',
    'security',
    'development',
    'technology',
    'management',
    'operation',
    'user',
    'experience',
    'design',
    'innovation',
    'value',
    'smart',
    'future',
    'connection',
  ],
  ja: [
    'システム',
    'アプリケーション',
    '情報',
    'データ',
    'ネットワーク',
    'プラットフォーム',
    'サービス',
    'セキュリティ',
    '開発',
    '技術',
    '管理',
    '運営',
    'ユーザー',
    '体験',
    'デザイン',
    '革新',
    '価値',
    'スマート',
    '未来',
    '接続',
  ],
  ko: [
    '시스템',
    '애플리케이션',
    '정보',
    '데이터',
    '네트워크',
    '플랫폼',
    '서비스',
    '보안',
    '개발',
    '기술',
    '관리',
    '운영',
    '사용자',
    '경험',
    '디자인',
    '혁신',
    '가치',
    '스마트',
    '미래',
    '연결',
  ],
  fr: [
    'système',
    'application',
    'information',
    'données',
    'réseau',
    'plateforme',
    'service',
    'sécurité',
    'développement',
    'technologie',
    'gestion',
    'opération',
    'utilisateur',
    'expérience',
    'design',
    'innovation',
    'valeur',
    'intelligent',
    'futur',
    'connexion',
  ],
  es: [
    'sistema',
    'aplicación',
    'información',
    'datos',
    'red',
    'plataforma',
    'servicio',
    'seguridad',
    'desarrollo',
    'tecnología',
    'gestión',
    'operación',
    'usuario',
    'experiencia',
    'diseño',
    'innovación',
    'valor',
    'inteligente',
    'futuro',
    'conexión',
  ],
  de: [
    'System',
    'Anwendung',
    'Information',
    'Daten',
    'Netzwerk',
    'Plattform',
    'Dienst',
    'Sicherheit',
    'Entwicklung',
    'Technologie',
    'Verwaltung',
    'Betrieb',
    'Benutzer',
    'Erfahrung',
    'Design',
    'Innovation',
    'Wert',
    'intelligent',
    'Zukunft',
    'Verbindung',
  ],
}

export function getHashCode(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }
  return Math.abs(hash)
}

export function mockTranslateWord(
  word: string,
  sourceLang: string,
  targetLang: string,
  glossary: GlossaryItem[],
): string {
  const clean = word.toLowerCase().trim()
  if (!clean) return ''

  // 1. Check custom glossary
  const glossaryMatch = glossary.find(
    (item) =>
      item.sourceText.toLowerCase().trim() === clean &&
      item.sourceLang === sourceLang &&
      item.targetLang === targetLang,
  )
  if (glossaryMatch) return glossaryMatch.targetText

  // 2. Check offline static dictionary
  for (const key in OFFLINE_DICT) {
    const translationGroup = OFFLINE_DICT[key]
    if (!translationGroup) continue
    const matchedLang = Object.keys(translationGroup).find(
      (lang) => translationGroup[lang]?.toLowerCase().trim() === clean,
    )
    if (matchedLang && translationGroup[targetLang]) {
      return translationGroup[targetLang] as string
    }
  }

  // 3. Fallback to deterministic pseudo-translation
  const pool = MOCK_WORDS[targetLang] || MOCK_WORDS['en'] || []
  const index = pool.length > 0 ? getHashCode(clean) % pool.length : 0
  let mockWord = pool[index] || ''

  if (targetLang === 'ja') {
    mockWord = mockWord + (clean.length % 2 === 0 ? 'する' : '的な')
  } else if (targetLang === 'en' && clean.endsWith('ing')) {
    mockWord = mockWord + 'ing'
  } else if (targetLang === 'zh') {
    mockWord = (clean.length % 2 === 0 ? '智慧' : '高效') + mockWord
  }

  return mockWord
}

export function useTranslatorEngine(widgetId?: string) {
  const sourceText = ref('')
  const targetText = ref('')
  const sourceLang = ref('zh')
  const targetLang = ref('en')
  const isTranslating = ref(false)
  const isSpeaking = ref(false)
  const isRecording = ref(false)

  const historyList = useWidgetStorage<TranslationPair[]>('itab-widget-translator-history', [], {
    debounce: 500,
    widgetId,
  })

  const glossaryList = useWidgetStorage<GlossaryItem[]>(
    'itab-widget-translator-glossary',
    defaultGlossary,
    {
      widgetId,
      debounce: 300,
    },
  )

  function performTranslation() {
    const query = sourceText.value.trim()
    if (!query) {
      targetText.value = ''
      return
    }

    isTranslating.value = true

    setTimeout(() => {
      const segments = query.split(/([.,!?，。！？\s]+)/)
      const translatedSegments = segments.map((seg) => {
        if (/^[.,!?，。！？\s]+$/.test(seg)) {
          return seg
        }
        return mockTranslateWord(seg, sourceLang.value, targetLang.value, glossaryList.value)
      })

      let result = translatedSegments.join('')
      if (['zh', 'ja', 'ko'].includes(targetLang.value)) {
        result = result.replace(/\s+/g, '')
      }

      targetText.value = result
      isTranslating.value = false

      const isDuplicate = historyList.value.some(
        (h) =>
          h.sourceText === query &&
          h.sourceLang === sourceLang.value &&
          h.targetLang === targetLang.value,
      )
      if (!isDuplicate) {
        historyList.value.unshift({
          id: createUniqueId('history'),
          sourceText: query,
          targetText: result,
          sourceLang: sourceLang.value,
          targetLang: targetLang.value,
          timestamp: Date.now(),
        })
        if (historyList.value.length > 50) historyList.value.pop()
      }
    }, 300)
  }

  watch([sourceText, sourceLang, targetLang], () => {
    if (sourceText.value.trim()) {
      performTranslation()
    } else {
      targetText.value = ''
    }
  })

  function swapLanguages() {
    const temp = sourceLang.value
    sourceLang.value = targetLang.value
    targetLang.value = temp
    const tempText = sourceText.value
    sourceText.value = targetText.value
    targetText.value = tempText
  }

  async function handleCopy(text: string) {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      alert('已复制到剪贴板！')
    } catch (e) {
      console.error('Failed to copy text', e)
    }
  }

  function handleClear() {
    sourceText.value = ''
    targetText.value = ''
  }

  function handleSpeak(text: string, langCode: string) {
    if (!text || typeof window === 'undefined' || !window.speechSynthesis) return
    if (isSpeaking.value) {
      window.speechSynthesis.cancel()
      isSpeaking.value = false
      return
    }

    const langObj = languages.find((l) => l.code === langCode)
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = langObj ? langObj.locale : 'en-US'

    utterance.onend = () => {
      isSpeaking.value = false
    }
    utterance.onerror = () => {
      isSpeaking.value = false
    }

    isSpeaking.value = true
    window.speechSynthesis.speak(utterance)
  }

  function handleVoiceInput() {
    if (isRecording.value) return
    isRecording.value = true

    const sampleSpeech: Record<string, string[]> = {
      zh: ['今天天气怎么样？', '我想去图书馆借书。', '很高兴认识你！'],
      en: [
        'Where is the nearest subway station?',
        'Nice to meet you here.',
        'Could you give me a coffee?',
      ],
      ja: ['こんにちは、お元気ですか？', 'お勧めは何ですか？'],
      ko: ['안녕하세요, 반갑습니다.', '이것은 얼마입니까?'],
    }

    setTimeout(() => {
      const list = (sampleSpeech[sourceLang.value] || sampleSpeech['en']) as string[]
      const randomText = list[Math.floor(Math.random() * list.length)] || ''
      sourceText.value = randomText
      isRecording.value = false
    }, 1500)
  }

  function addGlossaryItem(source: string, target: string, srcLang: string, tgtLang: string) {
    const src = source.trim()
    const tgt = target.trim()
    if (!src || !tgt) return

    glossaryList.value.unshift({
      id: createUniqueId('glossary'),
      sourceText: src,
      targetText: tgt,
      sourceLang: srcLang,
      targetLang: tgtLang,
    })

    if (sourceText.value.toLowerCase().includes(src.toLowerCase())) {
      performTranslation()
    }
  }

  function deleteGlossaryItem(id: string) {
    glossaryList.value = glossaryList.value.filter((item) => item.id !== id)
    performTranslation()
  }

  return {
    sourceText,
    targetText,
    sourceLang,
    targetLang,
    isTranslating,
    isSpeaking,
    isRecording,
    historyList,
    glossaryList,
    performTranslation,
    swapLanguages,
    handleCopy,
    handleClear,
    handleSpeak,
    handleVoiceInput,
    addGlossaryItem,
    deleteGlossaryItem,
  }
}
