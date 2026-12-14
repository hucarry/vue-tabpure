import { effectScope } from 'vue'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAnswerbookEngine } from '../widgets/answerbook/composables/useAnswerbookEngine'
import { builtinAnswers } from '../widgets/answerbook/data/answers'

describe('answerbookEngine', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('initializes with default values and builtin answers', () => {
    const engine = useAnswerbookEngine('test-ab-1')
    expect(engine.history.value).toEqual([])
    expect(engine.isFlipped.value).toBe(false)
    expect(engine.allAvailableAnswers.value.length).toBeGreaterThanOrEqual(builtinAnswers.length)
    expect(engine.currentOracle.value).toBeDefined()
    expect(engine.currentOracle.value.word).toBeTruthy()
  })

  it('asks a question and generates an answer in history after shuffling', async () => {
    const engine = useAnswerbookEngine('test-ab-2')
    await engine.askQuestion('明天会更好吗？')

    expect(engine.isFlipped.value).toBe(true)
    expect(engine.history.value.length).toBe(1)
    expect(engine.history.value[0]?.question).toBe('明天会更好吗？')
    expect(engine.history.value[0]?.answer).toBeTruthy()
  })

  it('toggles favorite on history records', async () => {
    const engine = useAnswerbookEngine('test-ab-3')
    await engine.askQuestion('我该坚持吗？')

    const recordId = engine.history.value[0]!.id
    expect(engine.history.value[0]?.isFavorite).toBeFalsy()

    engine.toggleFavorite(recordId)
    expect(engine.history.value[0]?.isFavorite).toBe(true)
    expect(engine.favoriteRecords.value.length).toBe(1)

    engine.toggleFavorite(recordId)
    expect(engine.history.value[0]?.isFavorite).toBe(false)
    expect(engine.favoriteRecords.value.length).toBe(0)
  })

  it('adds and removes custom answers', () => {
    const engine = useAnswerbookEngine('test-ab-4')
    engine.addCustomAnswer('去喝杯热咖啡吧', 'healing')
    expect(engine.customAnswers.value.length).toBe(1)
    expect(engine.customAnswers.value[0]?.text).toBe('去喝杯热咖啡吧')

    const customId = engine.customAnswers.value[0]!.id
    engine.removeCustomAnswer(customId)
    expect(engine.customAnswers.value.length).toBe(0)
  })

  it('clears history and resets card', async () => {
    const engine = useAnswerbookEngine('test-ab-5')
    await engine.askQuestion('测试问题 1')
    expect(engine.history.value.length).toBe(1)
    expect(engine.isFlipped.value).toBe(true)

    engine.resetCard()
    expect(engine.isFlipped.value).toBe(false)
    expect(engine.questionText.value).toBe('')

    engine.clearHistory()
    expect(engine.history.value.length).toBe(0)
  })

  it('draws oracle and flips 1x1 mode', () => {
    const engine = useAnswerbookEngine('test-ab-6')
    const initialFlipped = engine.isFlipped.value
    engine.drawOracle()
    expect(engine.isFlipped.value).toBe(!initialFlipped)
    expect(engine.currentOracle.value.word).toBeTruthy()
  })
})

it('does not write a pending answer after its instance is unmounted', async () => {
  vi.useFakeTimers()
  try {
    const scope = effectScope()
    const engine = scope.run(() => useAnswerbookEngine('component:answerbook#cancel'))!
    const pending = engine.askQuestion('cancel me')
    scope.stop()
    await pending
    expect(engine.history.value).toEqual([])
  } finally {
    vi.useRealTimers()
  }
})
