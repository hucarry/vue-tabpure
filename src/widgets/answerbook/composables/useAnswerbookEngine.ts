import { computed, ref, shallowRef, onScopeDispose, getCurrentScope } from 'vue'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import type { AnswerCategory, AnswerRecord, CustomAnswer, OracleWord } from '../types'
import { builtinAnswers, oracleWords, presetQuestions } from '../data/answers'

export function useAnswerbookEngine(widgetId?: string) {
  // 1. 持久化数据存储
  const history = useWidgetStorage<AnswerRecord[]>('itab-answerbook-history', [], {
    widgetId,
    debounce: 200,
  })

  const customAnswers = useWidgetStorage<CustomAnswer[]>('itab-answerbook-custom-answers', [], {
    widgetId,
    debounce: 200,
  })

  let disposed = false
  let cancelDraw: (() => void) | undefined
  if (getCurrentScope())
    onScopeDispose(() => {
      disposed = true
      cancelDraw?.()
    })
  // 2. 交互状态
  const isFlipped = ref(false)
  const isShuffling = ref(false)
  const questionText = ref('')
  const currentAnswer = ref('静心默念心中的困惑，翻开解答')
  const activeCategory = ref<AnswerCategory>('all')
  const currentOracle = shallowRef<OracleWord>(
    oracleWords[Math.floor(Math.random() * oracleWords.length)] ?? oracleWords[0]!,
  )

  // 3. 计算属性
  const allAvailableAnswers = computed(() => {
    const builtins = builtinAnswers.map((item) => item.text)
    const customs = customAnswers.value.map((item) => item.text)
    return [...builtins, ...customs]
  })

  const favoriteRecords = computed(() => {
    return history.value.filter((item) => Boolean(item.isFavorite))
  })

  const historyCount = computed(() => history.value.length)

  // 4. 核心功能：提问与翻牌（即时响应与动画解签）
  async function askQuestion(customQuestion?: string, category: AnswerCategory = 'all') {
    if (isShuffling.value) return

    const q = (customQuestion ?? questionText.value).trim()
    questionText.value = q || '心中默念的困惑'

    isShuffling.value = true
    await new Promise<void>((resolve) => {
      const timer = window.setTimeout(() => {
        cancelDraw = undefined
        resolve()
      }, 240)
      cancelDraw = () => {
        window.clearTimeout(timer)
        resolve()
      }
    })
    if (disposed) return

    // 过滤分类答案
    let pool = builtinAnswers
    if (category !== 'all') {
      pool = builtinAnswers.filter((item) => item.category === category)
      if (pool.length === 0) pool = builtinAnswers
    }

    const answerTexts = pool
      .map((item) => item.text)
      .concat(
        customAnswers.value
          .filter((item) => category === 'all' || item.category === category)
          .map((item) => item.text),
      )
    const randomIdx = Math.floor(Math.random() * answerTexts.length)
    const chosenAnswer = answerTexts[randomIdx] || '答案就在你心中'

    currentAnswer.value = chosenAnswer
    isShuffling.value = false
    isFlipped.value = true

    // 记录到历史
    const newRecord: AnswerRecord = {
      id: `ans_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      question: questionText.value.trim() || '默默的思索',
      answer: chosenAnswer,
      timestamp: Date.now(),
      category,
    }

    history.value.unshift(newRecord)
    if (history.value.length > 100) {
      history.value = history.value.slice(0, 100)
    }
  }

  // 5. 1x1 模式：抽取/翻转神谕字
  function drawOracle() {
    const idx = Math.floor(Math.random() * oracleWords.length)
    currentOracle.value = oracleWords[idx] || oracleWords[0]!
    isFlipped.value = !isFlipped.value
  }

  // 6. 重置卡片
  function resetCard() {
    isFlipped.value = false
    isShuffling.value = false
    questionText.value = ''
  }

  // 7. 历史管理
  function toggleFavorite(recordId: string) {
    const target = history.value.find((item) => item.id === recordId)
    if (target) {
      target.isFavorite = !target.isFavorite
    }
  }

  function removeHistoryItem(id: string) {
    history.value = history.value.filter((item) => item.id !== id)
  }

  function clearHistory() {
    history.value = []
  }

  // 8. 自定义答案管理
  function addCustomAnswer(text: string, category: string = 'classic') {
    const trimmed = text.trim()
    if (!trimmed) return
    customAnswers.value.push({
      id: `custom_${Date.now()}`,
      text: trimmed,
      category,
      createdAt: Date.now(),
    })
  }

  function removeCustomAnswer(id: string) {
    customAnswers.value = customAnswers.value.filter((item) => item.id !== id)
  }

  return {
    // 状态
    history,
    customAnswers,
    isFlipped,
    isShuffling,
    questionText,
    currentAnswer,
    activeCategory,
    currentOracle,
    presetQuestions,
    // 计算属性
    allAvailableAnswers,
    favoriteRecords,
    historyCount,
    // 方法
    askQuestion,
    drawOracle,
    resetCard,
    toggleFavorite,
    removeHistoryItem,
    clearHistory,
    addCustomAnswer,
    removeCustomAnswer,
  }
}
