<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '在线翻译'

// Languages definition
interface Language {
  code: string
  name: string
  locale: string
}

const languages: Language[] = [
  { code: 'zh', name: '中文', locale: 'zh-CN' },
  { code: 'en', name: '英语', locale: 'en-US' },
  { code: 'ja', name: '日语', locale: 'ja-JP' },
  { code: 'ko', name: '韩语', locale: 'ko-KR' },
  { code: 'fr', name: '法语', locale: 'fr-FR' },
  { code: 'es', name: '西班牙语', locale: 'es-ES' },
  { code: 'de', name: '德语', locale: 'de-DE' }
]

// State management
const showDetailPanel = ref(false)
const activeTab = ref<'translate' | 'glossary' | 'history'>('translate')
const sourceText = ref('')
const targetText = ref('')
const sourceLang = ref('zh')
const targetLang = ref('en')
const isTranslating = ref(false)
const isSpeaking = ref(false)
const isRecording = ref(false)

// History and Custom Glossary
interface TranslationPair {
  id: string
  sourceText: string
  targetText: string
  sourceLang: string
  targetLang: string
  timestamp: number
}

interface GlossaryItem {
  id: string
  sourceText: string
  targetText: string
  sourceLang: string
  targetLang: string
}

const historyList = ref<TranslationPair[]>([])
const glossaryList = ref<GlossaryItem[]>([])

// Load custom glossary and history
onMounted(() => {
  try {
    const savedHistory = localStorage.getItem('itab-widget-translator-history')
    if (savedHistory) {
      historyList.value = JSON.parse(savedHistory)
    }

    const savedGlossary = localStorage.getItem('itab-widget-translator-glossary')
    if (savedGlossary) {
      glossaryList.value = JSON.parse(savedGlossary)
    } else {
      // Default offline glossary seed
      glossaryList.value = [
        { id: '1', sourceLang: 'en', targetLang: 'zh', sourceText: 'itab', targetText: '新标签页组件库' },
        { id: '2', sourceLang: 'zh', targetLang: 'en', sourceText: '新标签页', targetText: 'New Tab Page' }
      ]
      localStorage.setItem('itab-widget-translator-glossary', JSON.stringify(glossaryList.value))
    }
  } catch (e) {
    console.error('Failed to load translator data', e)
  }
})

// Save custom glossary and history
function saveHistory() {
  localStorage.setItem('itab-widget-translator-history', JSON.stringify(historyList.value))
}

function saveGlossary() {
  localStorage.setItem('itab-widget-translator-glossary', JSON.stringify(glossaryList.value))
}

// Predefined offline dictionary for multi-language mockup
const OFFLINE_DICT: Record<string, Record<string, string>> = {
  'hello': { zh: '你好', en: 'Hello', ja: 'こんにちは', ko: '안녕하세요', fr: 'Bonjour', es: 'Hola', de: 'Hallo' },
  'world': { zh: '世界', en: 'World', ja: '世界', ko: '세계', fr: 'monde', es: 'mundo', de: 'Welt' },
  'thank you': { zh: '谢谢', en: 'Thank you', ja: 'ありがとう', ko: '감사합니다', fr: 'Merci', es: 'Gracias', de: 'Danke' },
  'how are you': { zh: '你好吗', en: 'How are you', ja: 'お元気ですか', ko: '어떻게 지내세요', fr: 'Comment ça va', es: 'Cómo estás', de: 'Wie geht es dir' },
  'i love you': { zh: '我爱你', en: 'I love you', ja: '愛しています', ko: '사랑해요', fr: 'Je t\'aime', es: 'Te amo', de: 'Ich liebe dich' },
  'good morning': { zh: '早上好', en: 'Good morning', ja: 'おはようございます', ko: '좋은 아침', fr: 'Bonjour', es: 'Buenos días', de: 'Guten Morgen' },
  'good night': { zh: '晚安', en: 'Good night', ja: 'おやすみなさい', ko: '잘 자요', fr: 'Bonne nuit', es: 'Buenas noches', de: 'Gute Nacht' },
  'goodbye': { zh: '再见', en: 'Goodbye', ja: 'さようなら', ko: '안녕히 가세요', fr: 'Au revoir', es: 'Adiós', de: 'Auf Wiedersehen' },
  'yes': { zh: '是的', en: 'Yes', ja: 'はい', ko: '네', fr: 'Oui', es: 'Sí', de: 'Ja' },
  'no': { zh: '不', en: 'No', ja: 'いいえ', ko: '아니요', fr: 'Non', es: 'No', de: 'Nein' },
  'please': { zh: '请', en: 'Please', ja: 'お願いします', ko: '부탁합니다', fr: 'S\'il vous plaît', es: 'Por favor', de: 'Bitte' },
  'sorry': { zh: '对不起', en: 'Sorry', ja: 'ごめんなさい', ko: '죄송합니다', fr: 'Désolé', es: 'Lo siento', de: 'Es tut mir leid' },
  'help': { zh: '帮助', en: 'Help', ja: '助けて', ko: '도와주세요', fr: 'Aide', es: 'Ayuda', de: 'Hilfe' },
  'welcome': { zh: '欢迎', en: 'Welcome', ja: 'ようこそ', ko: '환영합니다', fr: 'Bienvenue', es: 'Bienvenido', de: 'Willkommen' }
}

// Pseudo-random deterministic translator for offline mockup
const MOCK_WORDS: Record<string, string[]> = {
  zh: ['系统', '应用', '信息', '数据', '网络', '平台', '服务', '安全', '开发', '技术', '管理', '运营', '用户', '体验', '设计', '创新', '价值', '智慧', '未来', '连接'],
  en: ['system', 'application', 'information', 'data', 'network', 'platform', 'service', 'security', 'development', 'technology', 'management', 'operation', 'user', 'experience', 'design', 'innovation', 'value', 'smart', 'future', 'connection'],
  ja: ['システム', 'アプリケーション', '情報', 'データ', 'ネットワーク', 'プラットフォーム', 'サービス', 'セキュリティ', '開発', '技術', '管理', '運営', 'ユーザー', '体験', 'デザイン', '革新', '価値', 'スマート', '未来', '接続'],
  ko: ['시스템', '애플리케이션', '정보', '데이터', '네트워크', '플랫폼', '서비스', '보안', '개발', '기술', '관리', '운영', '사용자', '경험', '디자인', '혁신', '가치', '스마트', '미래', '연결'],
  fr: ['système', 'application', 'information', 'données', 'réseau', 'plateforme', 'service', 'sécurité', 'développement', 'technologie', 'gestion', 'opération', 'utilisateur', 'expérience', 'design', 'innovation', 'valeur', 'intelligent', 'futur', 'connexion'],
  es: ['sistema', 'aplicación', 'información', 'datos', 'red', 'plataforma', 'servicio', 'seguridad', 'desarrollo', 'tecnología', 'gestión', 'operación', 'usuario', 'experiencia', 'diseño', 'innovación', 'valor', 'inteligente', 'futuro', 'conexión'],
  de: ['System', 'Anwendung', 'Information', 'Daten', 'Netzwerk', 'Plattform', 'Dienst', 'Sicherheit', 'Entwicklung', 'Technologie', 'Verwaltung', 'Betrieb', 'Benutzer', 'Erfahrung', 'Design', 'Innovation', 'Wert', 'intelligent', 'Zukunft', 'Verbindung']
}

function getHashCode(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }
  return Math.abs(hash)
}

function mockTranslateWord(word: string, target: string): string {
  const clean = word.toLowerCase().trim()
  if (!clean) return ''
  
  // 1. Check custom glossary
  const glossaryMatch = glossaryList.value.find(
    (item) => item.sourceText.toLowerCase().trim() === clean &&
              item.sourceLang === sourceLang.value &&
              item.targetLang === targetLang.value
  )
  if (glossaryMatch) return glossaryMatch.targetText

  // 2. Check offline static dictionary (multi-directional)
  for (const key in OFFLINE_DICT) {
    const translationGroup = OFFLINE_DICT[key] as Record<string, string> | undefined
    if (!translationGroup) continue
    const matchedLang = Object.keys(translationGroup).find(
      (lang) => translationGroup[lang]?.toLowerCase().trim() === clean
    )
    if (matchedLang && translationGroup[target]) {
      return translationGroup[target] as string
    }
  }

  // 3. Fallback to deterministic pseudo-translation
  const pool = (MOCK_WORDS[target] || MOCK_WORDS['en']) as string[]
  const index = getHashCode(clean) % pool.length
  let mockWord = pool[index] || ''

  // Grammar decoration based on language structure
  if (target === 'ja') {
    mockWord = mockWord + (clean.length % 2 === 0 ? 'する' : '的な')
  } else if (target === 'en' && clean.endsWith('ing')) {
    mockWord = mockWord + 'ing'
  } else if (target === 'zh') {
    mockWord = (clean.length % 2 === 0 ? '智慧' : '高效') + mockWord
  }

  return mockWord
}

function performTranslation() {
  const query = sourceText.value.trim()
  if (!query) {
    targetText.value = ''
    return
  }

  isTranslating.value = true
  
  // Simulate network or processing latency (offline mockup feels realistic)
  setTimeout(() => {
    // Process sentence translation
    const segments = query.split(/([.,!?，。！？\s]+)/)
    const translatedSegments = segments.map((seg) => {
      // If punctuation or whitespace, keep it
      if (/^[.,!?，。！？\s]+$/.test(seg)) {
        return seg
      }
      return mockTranslateWord(seg, targetLang.value)
    })

    let result = translatedSegments.join('')

    // Post processing for neat layout spacing
    if (targetLang.value === 'zh' || targetLang.value === 'ja' || targetLang.value === 'ko') {
      result = result.replace(/\s+/g, '') // remove spaces for East Asian languages
    }

    targetText.value = result
    isTranslating.value = false

    // Save to history
    const isDuplicate = historyList.value.some(
      (h) => h.sourceText === query && h.sourceLang === sourceLang.value && h.targetLang === targetLang.value
    )
    if (!isDuplicate) {
      historyList.value.unshift({
        id: Date.now().toString(),
        sourceText: query,
        targetText: result,
        sourceLang: sourceLang.value,
        targetLang: targetLang.value,
        timestamp: Date.now()
      })
      if (historyList.value.length > 50) historyList.value.pop()
      saveHistory()
    }
  }, 300)
}

// Watch inputs to translate automatically for reactive feel
watch([sourceText, sourceLang, targetLang], () => {
  if (sourceText.value.trim()) {
    performTranslation()
  } else {
    targetText.value = ''
  }
})

// Swap languages
function swapLanguages() {
  const temp = sourceLang.value
  sourceLang.value = targetLang.value
  targetLang.value = temp
  const tempText = sourceText.value
  sourceText.value = targetText.value
  targetText.value = tempText
}

// Clipboard Action
async function handleCopy(text: string) {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    alert('已复制到剪贴板！')
  } catch (e) {
    console.error('Failed to copy text', e)
  }
}

// Clear
function handleClear() {
  sourceText.value = ''
  targetText.value = ''
}

// Play Voice using Web Speech API
function handleSpeak(text: string, langCode: string) {
  if (!text) return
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

// Mock Voice Input
function handleVoiceInput() {
  if (isRecording.value) return
  isRecording.value = true
  
  // Set a few offline sample voice inputs
  const sampleSpeech: Record<string, string[]> = {
    zh: ['今天天气怎么样？', '我想去图书馆借书。', '很高兴认识你！'],
    en: ['Where is the nearest subway station?', 'Nice to meet you here.', 'Could you give me a coffee?'],
    ja: ['こんにちは、お元気ですか？', 'お勧めは何ですか？'],
    ko: ['안녕하세요, 반갑습니다.', '이것은 얼마입니까?']
  }

  setTimeout(() => {
    const list = (sampleSpeech[sourceLang.value] || sampleSpeech['en']) as string[]
    const randomText = list[Math.floor(Math.random() * list.length)] || ''
    sourceText.value = randomText
    isRecording.value = false
  }, 1500)
}

// Custom Glossary Add Form state
const glossaryForm = ref({
  sourceText: '',
  targetText: '',
  sourceLang: 'zh',
  targetLang: 'en'
})

function addGlossaryItem() {
  const src = glossaryForm.value.sourceText.trim()
  const tgt = glossaryForm.value.targetText.trim()
  if (!src || !tgt) return

  glossaryList.value.unshift({
    id: Date.now().toString(),
    sourceText: src,
    targetText: tgt,
    sourceLang: glossaryForm.value.sourceLang,
    targetLang: glossaryForm.value.targetLang
  })
  
  saveGlossary()
  glossaryForm.value.sourceText = ''
  glossaryForm.value.targetText = ''
  
  // Re-translate if current source text matches
  if (sourceText.value.toLowerCase().includes(src.toLowerCase())) {
    performTranslation()
  }
}

function deleteGlossaryItem(id: string) {
  glossaryList.value = glossaryList.value.filter((item) => item.id !== id)
  saveGlossary()
  performTranslation()
}

// Open Detail Modal
function openDetail() {
  showDetailPanel.value = true
  activeTab.value = 'translate'
}

function handleDblClick() {
  openDetail()
}

function closeDetail() {
  showDetailPanel.value = false
}

// Quick translation input from 1x2 or 2x1 Layout
const quickInputText = ref('')
function triggerQuickTranslate() {
  sourceText.value = quickInputText.value
  quickInputText.value = ''
  openDetail()
}
</script>

<template>
  <div class="translator-widget-shell" :class="`translator-widget-shell-${layoutSize}`">
    
    <!-- 1x1 Minimal Layout -->
    <article
      v-if="layoutSize === '1x1'"
      class="translator-widget translator-1x1-card"
      @dblclick.stop="handleDblClick"
      @click="openDetail"
    >
      <span class="material-symbols-outlined widget-main-icon">translate</span>
      <span class="widget-main-title">在线翻译</span>
    </article>

    <!-- 1x2 Horizontal Layout -->
    <article
      v-else-if="layoutSize === '1x2'"
      class="translator-widget translator-1x2-card"
      @dblclick.stop="handleDblClick"
    >
      <div class="widget-header-row-mini">
        <span class="material-symbols-outlined header-mini-icon">translate</span>
        <span class="header-mini-title">翻译</span>
      </div>
      <div class="widget-1x2-body">
        <input
          v-model="quickInputText"
          type="text"
          placeholder="输入内容回车翻译..."
          class="mini-search-input"
          @keydown.enter="triggerQuickTranslate"
        />
        <button class="mini-send-btn" type="button" @click="triggerQuickTranslate">
          <span class="material-symbols-outlined">arrow_forward</span>
        </button>
      </div>
    </article>

    <!-- 2x1 Vertical Layout -->
    <article
      v-else-if="layoutSize === '2x1'"
      class="translator-widget translator-2x1-card"
      @dblclick.stop="handleDblClick"
    >
      <div class="widget-2x1-header">
        <span class="title-text">在线翻译</span>
        <div class="lang-tag">{{ languages.find(l => l.code === sourceLang)?.name }} ⇄ {{ languages.find(l => l.code === targetLang)?.name }}</div>
      </div>
      <div class="widget-2x1-body">
        <input
          v-model="quickInputText"
          type="text"
          placeholder="输入句子或单词..."
          class="mid-search-input"
          @keydown.enter="triggerQuickTranslate"
        />
        <button class="mid-translate-btn" type="button" @click="triggerQuickTranslate">
          立即翻译
        </button>
      </div>
    </article>

    <!-- 2x2 Standard Card Layout -->
    <article
      v-else-if="layoutSize === '2x2'"
      class="translator-widget translator-2x2-card"
      @dblclick.stop="handleDblClick"
    >
      <header class="widget-header">
        <div class="header-title-sec">
          <span class="material-symbols-outlined widget-header-icon">translate</span>
          <span class="widget-header-title">在线翻译</span>
        </div>
        <button class="btn-icon" type="button" title="打开详情/高级设置" @click.stop="openDetail">
          <span class="material-symbols-outlined">open_in_full</span>
        </button>
      </header>

      <div class="widget-body-2x2">
        <div class="lang-bar">
          <select v-model="sourceLang" class="lang-select">
            <option v-for="lang in languages" :key="lang.code" :value="lang.code">
              {{ lang.name }}
            </option>
          </select>
          <button class="swap-btn" type="button" @click.stop="swapLanguages">
            <span class="material-symbols-outlined">sync_alt</span>
          </button>
          <select v-model="targetLang" class="lang-select">
            <option v-for="lang in languages" :key="lang.code" :value="lang.code">
              {{ lang.name }}
            </option>
          </select>
        </div>

        <div class="textarea-container">
          <textarea
            v-model="sourceText"
            placeholder="输入翻译文本..."
            class="translator-textarea"
            maxlength="200"
          ></textarea>
          <button v-if="sourceText" class="btn-clear-abs" type="button" @click.stop="handleClear">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <div class="result-container" :class="{ 'has-content': targetText }">
          <div v-if="isTranslating" class="loader-dots">
            <span></span><span></span><span></span>
          </div>
          <div v-else class="result-scroll">
            {{ targetText || '翻译结果将在此处显示...' }}
          </div>
          <div v-if="targetText && !isTranslating" class="result-actions">
            <button class="action-btn-mini" type="button" @click.stop="handleSpeak(targetText, targetLang)">
              <span class="material-symbols-outlined">volume_up</span>
            </button>
            <button class="action-btn-mini" type="button" @click.stop="handleCopy(targetText)">
              <span class="material-symbols-outlined">content_copy</span>
            </button>
          </div>
        </div>
      </div>
    </article>

    <!-- 2x4 Wide Layout -->
    <article v-else class="translator-widget translator-2x4-card" @dblclick.stop="handleDblClick">
      <div class="layout-2x4-wrapper">
        <div class="split-side left-side">
          <div class="side-header">
            <select v-model="sourceLang" class="lang-select">
              <option v-for="lang in languages" :key="lang.code" :value="lang.code">
                {{ lang.name }}
              </option>
            </select>
            <button class="swap-btn" type="button" @click.stop="swapLanguages">
              <span class="material-symbols-outlined">sync_alt</span>
            </button>
            <div class="header-left-tag">
              <span class="material-symbols-outlined tag-icon">g_translate</span>
              <span>离线翻译</span>
            </div>
          </div>
          <div class="side-content">
            <textarea
              v-model="sourceText"
              placeholder="请输入你想翻译的任何词句..."
              class="side-textarea"
            ></textarea>
            <div class="side-footer">
              <span class="char-count">{{ sourceText.length }}/500 字</span>
              <div class="footer-btns">
                <button
                  class="footer-action-btn"
                  :class="{ active: isRecording }"
                  type="button"
                  title="语音输入"
                  @click.stop="handleVoiceInput"
                >
                  <span class="material-symbols-outlined">{{ isRecording ? 'graphic_eq' : 'mic' }}</span>
                </button>
                <button v-if="sourceText" class="footer-action-btn" type="button" title="清空" @click.stop="handleClear">
                  <span class="material-symbols-outlined">delete_sweep</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="split-side right-side">
          <div class="side-header">
            <select v-model="targetLang" class="lang-select">
              <option v-for="lang in languages" :key="lang.code" :value="lang.code">
                {{ lang.name }}
              </option>
            </select>
            <div class="extra-actions-right">
              <button class="widget-text-link" type="button" @click.stop="openDetail">
                <span class="material-symbols-outlined font-sym">settings</span>
                <span>自定义字典 / 历史</span>
              </button>
            </div>
          </div>
          <div class="side-content bg-result">
            <div v-if="isTranslating" class="loader-dots centered-loader">
              <span></span><span></span><span></span>
            </div>
            <div v-else class="side-result-text">
              {{ targetText || '等待翻译...' }}
            </div>
            <div v-if="targetText && !isTranslating" class="side-footer justify-end">
              <div class="footer-btns">
                <button
                  class="footer-action-btn"
                  type="button"
                  title="朗读"
                  @click.stop="handleSpeak(targetText, targetLang)"
                >
                  <span class="material-symbols-outlined">volume_up</span>
                </button>
                <button
                  class="footer-action-btn"
                  type="button"
                  title="复制结果"
                  @click.stop="handleCopy(targetText)"
                >
                  <span class="material-symbols-outlined">content_copy</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>

    <!-- Premium Full Details Modal Overlay -->
    <div v-if="showDetailPanel" class="translator-modal-overlay" @click.self="closeDetail">
      <div class="translator-modal-container">
        <!-- Header -->
        <header class="modal-header">
          <div class="modal-header-left">
            <span class="material-symbols-outlined header-brand-icon">translate</span>
            <h2>智能翻译面板</h2>
          </div>
          <button class="modal-close-btn" type="button" @click="closeDetail">
            <span class="material-symbols-outlined">close</span>
          </button>
        </header>

        <!-- Tabs -->
        <nav class="modal-tabs">
          <button
            class="tab-link"
            :class="{ active: activeTab === 'translate' }"
            type="button"
            @click="activeTab = 'translate'"
          >
            <span class="material-symbols-outlined">g_translate</span>
            <span>全文翻译</span>
          </button>
          <button
            class="tab-link"
            :class="{ active: activeTab === 'glossary' }"
            type="button"
            @click="activeTab = 'glossary'"
          >
            <span class="material-symbols-outlined">book</span>
            <span>自定义词汇 ({{ glossaryList.length }})</span>
          </button>
          <button
            class="tab-link"
            :class="{ active: activeTab === 'history' }"
            type="button"
            @click="activeTab = 'history'"
          >
            <span class="material-symbols-outlined">history</span>
            <span>历史记录 ({{ historyList.length }})</span>
          </button>
        </nav>

        <!-- Body Area -->
        <main class="modal-main-content">
          <!-- TAB 1: Translate -->
          <div v-if="activeTab === 'translate'" class="translate-tab-layout">
            <div class="translate-columns">
              <!-- Source Box -->
              <div class="col-box">
                <div class="box-header">
                  <span class="box-header-title">源语言</span>
                  <select v-model="sourceLang" class="modal-lang-select">
                    <option v-for="lang in languages" :key="lang.code" :value="lang.code">
                      {{ lang.name }}
                    </option>
                  </select>
                </div>
                <div class="box-body">
                  <textarea
                    v-model="sourceText"
                    placeholder="输入需要翻译的内容..."
                    class="modal-textarea"
                    maxlength="1000"
                  ></textarea>
                </div>
                <div class="box-footer">
                  <span>{{ sourceText.length }}/1000 字</span>
                  <div class="box-actions">
                    <button
                      class="btn-box-action"
                      :class="{ active: isRecording }"
                      type="button"
                      title="语音输入"
                      @click="handleVoiceInput"
                    >
                      <span class="material-symbols-outlined">{{ isRecording ? 'graphic_eq' : 'mic' }}</span>
                    </button>
                    <button v-if="sourceText" class="btn-box-action" type="button" title="复制" @click="handleCopy(sourceText)">
                      <span class="material-symbols-outlined">content_copy</span>
                    </button>
                    <button v-if="sourceText" class="btn-box-action" type="button" title="清除" @click="handleClear">
                      <span class="material-symbols-outlined">clear</span>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Swap column separator -->
              <div class="swap-col">
                <button class="circle-swap-btn" type="button" @click="swapLanguages" title="切换语言">
                  <span class="material-symbols-outlined">swap_horiz</span>
                </button>
              </div>

              <!-- Target Box -->
              <div class="col-box bg-slate-50">
                <div class="box-header">
                  <span class="box-header-title">翻译结果</span>
                  <select v-model="targetLang" class="modal-lang-select">
                    <option v-for="lang in languages" :key="lang.code" :value="lang.code">
                      {{ lang.name }}
                    </option>
                  </select>
                </div>
                <div class="box-body position-relative">
                  <div v-if="isTranslating" class="loader-dots centered-loader">
                    <span></span><span></span><span></span>
                  </div>
                  <div v-else class="modal-result-view">
                    {{ targetText || '等待翻译...' }}
                  </div>
                </div>
                <div class="box-footer justify-end">
                  <div v-if="targetText && !isTranslating" class="box-actions">
                    <button class="btn-box-action" type="button" title="朗读" @click="handleSpeak(targetText, targetLang)">
                      <span class="material-symbols-outlined">volume_up</span>
                    </button>
                    <button class="btn-box-action" type="button" title="复制结果" @click="handleCopy(targetText)">
                      <span class="material-symbols-outlined">content_copy</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB 2: Custom Glossary -->
          <div v-else-if="activeTab === 'glossary'" class="glossary-tab-layout">
            <div class="glossary-form-row">
              <input
                v-model="glossaryForm.sourceText"
                type="text"
                placeholder="源语言词汇 (例如: apple)"
                class="glossary-input"
              />
              <span class="material-symbols-outlined">arrow_right_alt</span>
              <input
                v-model="glossaryForm.targetText"
                type="text"
                placeholder="目标语言翻译 (例如: 苹果)"
                class="glossary-input"
              />
              
              <select v-model="glossaryForm.sourceLang" class="glossary-select">
                <option v-for="lang in languages" :key="lang.code" :value="lang.code">
                  {{ lang.name }}
                </option>
              </select>
              <span class="lang-to-indicator">至</span>
              <select v-model="glossaryForm.targetLang" class="glossary-select">
                <option v-for="lang in languages" :key="lang.code" :value="lang.code">
                  {{ lang.name }}
                </option>
              </select>

              <button class="glossary-add-btn" type="button" @click="addGlossaryItem">
                添加词汇
              </button>
            </div>

            <div class="glossary-list-container">
              <div v-if="glossaryList.length === 0" class="empty-state">
                <span class="material-symbols-outlined empty-icon">menu_book</span>
                <p>暂无自定义词汇。您可以添加自定义词汇对，离线状态下将优先采用它们！</p>
              </div>
              <div v-else class="glossary-items-grid">
                <div v-for="item in glossaryList" :key="item.id" class="glossary-item-card">
                  <div class="glossary-card-words">
                    <span class="word-source">{{ item.sourceText }}</span>
                    <span class="word-arrow">➔</span>
                    <span class="word-target">{{ item.targetText }}</span>
                  </div>
                  <div class="glossary-card-meta">
                    <span class="meta-lang-tag">{{ item.sourceLang.toUpperCase() }} ➔ {{ item.targetLang.toUpperCase() }}</span>
                    <button class="btn-delete" type="button" @click="deleteGlossaryItem(item.id)">
                      <span class="material-symbols-outlined icon-del">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB 3: History -->
          <div v-else-if="activeTab === 'history'" class="history-tab-layout">
            <div class="history-top-bar">
              <span>历史记录最多保留 50 条</span>
              <button
                v-if="historyList.length > 0"
                class="clear-history-btn"
                type="button"
                @click="historyList = []; saveHistory()"
              >
                清空全部记录
              </button>
            </div>

            <div class="history-list-container">
              <div v-if="historyList.length === 0" class="empty-state">
                <span class="material-symbols-outlined empty-icon">history</span>
                <p>暂无历史翻译记录</p>
              </div>
              <div v-else class="history-list">
                <div
                  v-for="item in historyList"
                  :key="item.id"
                  class="history-list-item"
                  @click="sourceText = item.sourceText; sourceLang = item.sourceLang; targetLang = item.targetLang; activeTab = 'translate'"
                >
                  <div class="history-item-langs">
                    <span class="hist-lang-name">{{ languages.find(l => l.code === item.sourceLang)?.name }}</span>
                    <span class="material-symbols-outlined font-sm">arrow_right_alt</span>
                    <span class="hist-lang-name">{{ languages.find(l => l.code === item.targetLang)?.name }}</span>
                  </div>
                  <div class="history-item-content">
                    <div class="hist-src">{{ item.sourceText }}</div>
                    <div class="hist-tgt">{{ item.targetText }}</div>
                  </div>
                  <span class="material-symbols-outlined auto-load-icon">open_in_new</span>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>

    <span class="translator-widget-label">{{ title }}</span>
  </div>
</template>

<style scoped>
/* Base widget CSS variable themes */
.translator-widget-shell {
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));

  --translator-primary: #3b82f6;
  --translator-primary-hover: #2563eb;
  --translator-bg: #ffffff;
  --translator-bg-hover: #f8fafc;
  --translator-text: #1e293b;
  --translator-text-muted: #64748b;
  --translator-border: #e2e8f0;
  
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

.translator-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
}
.translator-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
}
.translator-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
}
.translator-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.translator-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}

/* Material symbols adjustments */
.material-symbols-outlined {
  font-size: 20px;
  user-select: none;
}

/* Base widget box */
.translator-widget {
  background: var(--translator-bg);
  color: var(--translator-text);
  border-radius: var(--widget-radius-2x2, 32px);
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  position: relative;
  transition: all 0.3s ease;
  overflow: hidden;
}

.translator-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.translator-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.translator-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.translator-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.translator-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

/* --- 1x1 Mini Layout --- */
.translator-1x1-card {
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 12px;
}
.translator-1x1-card:hover {
  background: var(--translator-bg-hover);
  transform: translateY(-2px);
}
.widget-main-icon {
  font-size: 36px;
  color: var(--translator-primary);
  margin-bottom: 6px;
}
.widget-main-title {
  font-size: 12px;
  font-weight: 500;
  color: var(--translator-text);
}

/* --- 1x2 Horizontal Layout --- */
.translator-1x2-card {
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.widget-header-row-mini {
  display: flex;
  align-items: center;
  gap: 6px;
}
.header-mini-icon {
  color: var(--translator-primary);
  font-size: 18px;
}
.header-mini-title {
  font-size: 13px;
  font-weight: 600;
}
.widget-1x2-body {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #f1f5f9;
  border-radius: 8px;
  padding: 4px 8px;
}
.mini-search-input {
  border: none;
  background: transparent;
  outline: none;
  font-size: 12px;
  flex: 1;
  color: var(--translator-text);
}
.mini-send-btn {
  border: none;
  background: var(--translator-primary);
  color: white;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.mini-send-btn .material-symbols-outlined {
  font-size: 14px;
}

/* --- 2x1 Vertical Layout --- */
.translator-2x1-card {
  padding: 12px 14px;
  justify-content: space-between;
}
.widget-2x1-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.widget-2x1-header .title-text {
  font-size: 13px;
  font-weight: 600;
}
.lang-tag {
  font-size: 11px;
  background: #e0f2fe;
  color: #0369a1;
  padding: 2px 6px;
  border-radius: 4px;
}
.widget-2x1-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mid-search-input {
  background: #f1f5f9;
  border: none;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 12px;
  outline: none;
  color: var(--translator-text);
}
.mid-translate-btn {
  background: var(--translator-primary);
  border: none;
  color: white;
  padding: 8px;
  font-size: 12px;
  font-weight: 500;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
}
.mid-translate-btn:hover {
  background: var(--translator-primary-hover);
}

/* --- 2x2 Standard Layout --- */
.translator-2x2-card {
  padding: 12px;
  display: flex;
  flex-direction: column;
}
.widget-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.header-title-sec {
  display: flex;
  align-items: center;
  gap: 6px;
}
.widget-header-icon {
  color: var(--translator-primary);
}
.widget-header-title {
  font-weight: 600;
  font-size: 14px;
}
.btn-icon {
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--translator-text-muted);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2px;
}
.btn-icon:hover {
  background: #f1f5f9;
  color: var(--translator-text);
}
.widget-body-2x2 {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.lang-bar {
  display: flex;
  align-items: center;
  gap: 4px;
}
.lang-select {
  flex: 1;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  font-size: 11px;
  padding: 4px 6px;
  border-radius: 6px;
  outline: none;
  cursor: pointer;
}
.swap-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border-radius: 50%;
}
.swap-btn:hover {
  background: #f1f5f9;
}
.swap-btn .material-symbols-outlined {
  font-size: 16px;
  color: var(--translator-text-muted);
}
.textarea-container {
  position: relative;
  flex: 1.2;
}
.translator-textarea {
  width: 100%;
  height: 100%;
  border: 1px solid var(--translator-border);
  border-radius: 8px;
  padding: 6px 24px 6px 8px;
  font-size: 12px;
  outline: none;
  resize: none;
  box-sizing: border-box;
}
.btn-clear-abs {
  position: absolute;
  top: 6px;
  right: 6px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--translator-text-muted);
}
.btn-clear-abs .material-symbols-outlined {
  font-size: 14px;
}
.result-container {
  flex: 1;
  background: #f8fafc;
  border-radius: 8px;
  padding: 8px;
  font-size: 12px;
  color: var(--translator-text-muted);
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.result-container.has-content {
  color: var(--translator-text);
  background: #f0fdf4;
  border: 1px solid #dcfce7;
}
.result-scroll {
  flex: 1;
  overflow-y: auto;
  word-break: break-all;
}
.result-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}
.action-btn-mini {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 2px;
  border-radius: 4px;
  color: var(--translator-text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
}
.action-btn-mini:hover {
  background: #e2e8f0;
  color: var(--translator-text);
}
.action-btn-mini .material-symbols-outlined {
  font-size: 16px;
}

/* --- 2x4 Wide Layout --- */
.translator-2x4-card {
  background: var(--translator-bg);
  border-radius: 16px;
}
.layout-2x4-wrapper {
  display: flex;
  width: 100%;
  height: 100%;
}
.split-side {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 12px;
  box-sizing: border-box;
}
.left-side {
  border-right: 1px solid var(--translator-border);
}
.side-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  justify-content: space-between;
}
.header-left-tag {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--translator-primary);
  font-weight: 500;
}
.tag-icon {
  font-size: 16px;
}
.side-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  position: relative;
}
.side-textarea {
  width: 100%;
  flex: 1;
  border: none;
  outline: none;
  resize: none;
  font-size: 13px;
  color: var(--translator-text);
  line-height: 1.5;
  background: transparent;
}
.side-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 6px;
  border-top: 1px dashed var(--translator-border);
  padding-top: 6px;
}
.char-count {
  font-size: 11px;
  color: var(--translator-text-muted);
}
.footer-btns {
  display: flex;
  gap: 8px;
}
.footer-action-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--translator-text-muted);
  width: 28px;
  height: 28px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.footer-action-btn:hover, .footer-action-btn.active {
  background: #f1f5f9;
  color: var(--translator-primary);
}
.bg-result {
  background: #f8fafc;
  border-radius: 8px;
  padding: 8px;
}
.side-result-text {
  flex: 1;
  font-size: 13px;
  color: var(--translator-text);
  line-height: 1.5;
  overflow-y: auto;
  word-break: break-all;
}
.extra-actions-right {
  display: flex;
  align-items: center;
}
.widget-text-link {
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 11px;
  color: var(--translator-text-muted);
  display: flex;
  align-items: center;
  gap: 4px;
}
.widget-text-link:hover {
  color: var(--translator-primary);
}
.font-sym {
  font-size: 14px;
}

/* Loader dots animation */
.loader-dots {
  display: flex;
  gap: 4px;
  padding: 4px;
}
.loader-dots span {
  width: 6px;
  height: 6px;
  background: var(--translator-primary);
  border-radius: 50%;
  animation: bounce 0.6s infinite alternate;
}
.loader-dots span:nth-child(2) {
  animation-delay: 0.2s;
}
.loader-dots span:nth-child(3) {
  animation-delay: 0.4s;
}
.centered-loader {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

@keyframes bounce {
  to {
    opacity: 0.3;
    transform: translateY(-4px);
  }
}

/* --- Premium Modal Overlay Styling --- */
.translator-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(12px);
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: fadeIn 250ms ease-out;
}

.translator-modal-container {
  width: 900px;
  max-width: 95vw;
  height: 600px;
  background: #f8fafc;
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.35);
  overflow: hidden;
  color: #1e293b;
}

.modal-header {
  padding: 16px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e2e8f0;
  background: #ffffff;
}
.modal-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
.header-brand-icon {
  font-size: 28px;
  color: var(--translator-primary);
}
.modal-header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}
.modal-close-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  color: #94a3b8;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border-radius: 50%;
}
.modal-close-btn:hover {
  background: #f1f5f9;
  color: #1e293b;
}

/* Tabs list */
.modal-tabs {
  display: flex;
  background: #ffffff;
  padding: 0 24px;
  border-bottom: 1px solid #e2e8f0;
}
.tab-link {
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  padding: 12px 16px;
  font-size: 14px;
  font-weight: 500;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
}
.tab-link:hover {
  color: #1e293b;
}
.tab-link.active {
  color: var(--translator-primary);
  border-bottom-color: var(--translator-primary);
}

/* Main Content Area */
.modal-main-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
  box-sizing: border-box;
}

/* Tab 1: Translation layout */
.translate-tab-layout {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.translate-columns {
  display: flex;
  flex: 1;
  gap: 16px;
  height: 100%;
}
.col-box {
  flex: 1;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #ffffff;
  display: flex;
  flex-direction: column;
}
.box-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
  border-radius: 12px 12px 0 0;
}
.box-header-title {
  font-weight: 600;
  font-size: 13px;
  color: #475569;
}
.modal-lang-select {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 12px;
  outline: none;
  cursor: pointer;
}
.box-body {
  flex: 1;
  padding: 12px;
}
.modal-textarea {
  width: 100%;
  height: 100%;
  border: none;
  outline: none;
  resize: none;
  font-size: 14px;
  line-height: 1.6;
}
.modal-result-view {
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}
.box-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-top: 1px solid #e2e8f0;
  font-size: 12px;
  color: #94a3b8;
}
.box-actions {
  display: flex;
  gap: 8px;
}
.btn-box-action {
  background: transparent;
  border: none;
  cursor: pointer;
  color: #64748b;
  width: 30px;
  height: 30px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.btn-box-action:hover, .btn-box-action.active {
  background: #f1f5f9;
  color: var(--translator-primary);
}

/* Center swap column */
.swap-col {
  display: flex;
  align-items: center;
  justify-content: center;
}
.circle-swap-btn {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  transition: all 0.2s;
}
.circle-swap-btn:hover {
  background: var(--translator-primary);
  color: white;
  border-color: var(--translator-primary);
  transform: rotate(180deg);
}

/* Tab 2: Custom Glossary */
.glossary-tab-layout {
  display: flex;
  flex-direction: column;
  gap: 20px;
  height: 100%;
}
.glossary-form-row {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}
.glossary-input {
  flex: 1.5;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 8px 12px;
  font-size: 13px;
  outline: none;
}
.glossary-select {
  flex: 0.8;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 8px;
  font-size: 13px;
  outline: none;
  background: #ffffff;
}
.lang-to-indicator {
  font-size: 12px;
  color: #64748b;
}
.glossary-add-btn {
  background: var(--translator-primary);
  border: none;
  color: white;
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.glossary-add-btn:hover {
  background: var(--translator-primary-hover);
}

.glossary-list-container {
  flex: 1;
  overflow-y: auto;
}
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  text-align: center;
  color: #94a3b8;
}
.empty-icon {
  font-size: 48px;
  margin-bottom: 12px;
}
.glossary-items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}
.glossary-item-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02);
}
.glossary-card-words {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.word-source {
  font-weight: 600;
  color: #1e293b;
}
.word-arrow {
  color: #94a3b8;
}
.word-target {
  color: #10b981;
  font-weight: 500;
}
.glossary-card-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid #f1f5f9;
  padding-top: 8px;
}
.meta-lang-tag {
  font-size: 10px;
  background: #f1f5f9;
  color: #475569;
  padding: 2px 6px;
  border-radius: 4px;
}
.btn-delete {
  background: transparent;
  border: none;
  cursor: pointer;
  color: #ef4444;
  padding: 2px;
  border-radius: 4px;
}
.btn-delete:hover {
  background: #fee2e2;
}
.icon-del {
  font-size: 18px;
}

/* Tab 3: History */
.history-tab-layout {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
}
.history-top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: #64748b;
}
.clear-history-btn {
  background: transparent;
  border: 1px solid #ef4444;
  color: #ef4444;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
}
.clear-history-btn:hover {
  background: #ef4444;
  color: white;
}
.history-list-container {
  flex: 1;
  overflow-y: auto;
}
.history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.history-list-item {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: all 0.2s;
}
.history-list-item:hover {
  border-color: var(--translator-primary);
  background: #f0fdf4;
}
.history-item-langs {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  background: #f1f5f9;
  padding: 4px 8px;
  border-radius: 6px;
  color: #475569;
}
.hist-lang-name {
  font-weight: 500;
}
.history-item-content {
  flex: 1;
  margin: 0 20px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.hist-src {
  font-weight: 500;
  font-size: 13px;
  color: #1e293b;
}
.hist-tgt {
  font-size: 12px;
  color: #64748b;
}
.auto-load-icon {
  color: #94a3b8;
  font-size: 18px;
}
.history-list-item:hover .auto-load-icon {
  color: var(--translator-primary);
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
