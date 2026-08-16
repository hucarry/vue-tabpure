import { describe, it, expect } from 'vitest'
import {
  mockTranslateWord,
  getHashCode,
  OFFLINE_DICT,
} from '../widgets/translator/composables/useTranslatorEngine'
import { defaultGlossary } from '../widgets/translator/types'

describe('Translator Engine Tests', () => {
  it('computes positive deterministic hash code for strings', () => {
    const hash1 = getHashCode('test')
    const hash2 = getHashCode('test')
    expect(hash1).toBe(hash2)
    expect(hash1).toBeGreaterThanOrEqual(0)
  })

  it('matches custom glossary entries with highest priority', () => {
    const translated = mockTranslateWord('itab', 'en', 'zh', defaultGlossary)
    expect(translated).toBe('新标签页组件库')
  })

  it('matches offline dictionary correctly', () => {
    const translated = mockTranslateWord('hello', 'en', 'zh', [])
    expect(translated).toBe(OFFLINE_DICT['hello']!['zh'])

    const translatedFr = mockTranslateWord('thank you', 'en', 'fr', [])
    expect(translatedFr).toBe(OFFLINE_DICT['thank you']!['fr'])
  })

  it('returns fallback deterministic pseudo-translation for unknown words', () => {
    const translated = mockTranslateWord('randomwordxyz', 'en', 'zh', [])
    expect(translated).toBeTruthy()
    expect(typeof translated).toBe('string')
  })
})
