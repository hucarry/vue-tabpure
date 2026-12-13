import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import {
  useCutdownEngine,
  calculateCutdownStats,
  formatDateYMD,
} from '../widgets/cutdown/composables/useCutdownEngine'
import type { CutdownItem } from '../widgets/cutdown/types'

describe('Cutdown Engine & Calculation Tests', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('calculates days elapsed for past relationship anniversary (countup mode)', () => {
    const today = new Date(2026, 7, 24) // 2026-08-24
    const pastItem: CutdownItem = {
      id: 'test-love',
      title: '我们在一起',
      category: 'love',
      targetDate: '2024-05-20',
      countMode: 'countup',
      repeat: 'yearly',
      theme: 'rose',
      illustration: 'love-heart',
      createdAt: Date.now(),
    }

    const stats = calculateCutdownStats(pastItem, today)
    expect(stats.prefix).toBe('已相爱')
    expect(stats.diffDays).toBeGreaterThan(800) // ~826 days
    expect(stats.unit).toBe('天')
    expect(stats.categoryLabel).toBe('恋爱天数')
    expect(stats.nextMilestones.length).toBeGreaterThan(0)
  })

  it('calculates days remaining for upcoming exam (countdown mode)', () => {
    const today = new Date(2026, 7, 24) // 2026-08-24
    const examItem: CutdownItem = {
      id: 'test-exam',
      title: '考研冲刺',
      category: 'exam',
      targetDate: '2026-12-26',
      countMode: 'countdown',
      repeat: 'none',
      theme: 'blue',
      illustration: 'exam-study',
      createdAt: Date.now(),
    }

    const stats = calculateCutdownStats(examItem, today)
    expect(stats.prefix).toBe('还有')
    expect(stats.diffDays).toBe(124) // Aug 24 to Dec 26 is 124 days
    expect(stats.isPassed).toBe(false)
    expect(stats.categoryLabel).toBe('考试倒计时')
  })

  it('calculates yearly repeating birthday correctly', () => {
    const today = new Date(2026, 7, 24) // 2026-08-24
    // Birthday earlier in the year (e.g. Feb 10)
    const birthdayPassedThisYear: CutdownItem = {
      id: 'test-bday-1',
      title: '生日倒计时',
      category: 'special',
      targetDate: '2020-02-10',
      countMode: 'countdown',
      repeat: 'yearly',
      theme: 'amber',
      illustration: 'special-cake',
      createdAt: Date.now(),
    }

    const statsPassed = calculateCutdownStats(birthdayPassedThisYear, today)
    // Should target next year's Feb 10 (2027-02-10)
    expect(statsPassed.actualTargetDateStr).toBe('2027-02-10')
    expect(statsPassed.diffDays).toBeGreaterThan(0)

    // Birthday later in the year (e.g. Oct 18)
    const birthdayUpcoming: CutdownItem = {
      id: 'test-bday-2',
      title: 'TA的生日',
      category: 'special',
      targetDate: '2020-10-18',
      countMode: 'countdown',
      repeat: 'yearly',
      theme: 'rose',
      illustration: 'special-gift',
      createdAt: Date.now(),
    }

    const statsUpcoming = calculateCutdownStats(birthdayUpcoming, today)
    expect(statsUpcoming.actualTargetDateStr).toBe('2026-10-18')
    expect(statsUpcoming.diffDays).toBe(55)
  })

  it('manages items in useCutdownEngine with CRUD and active switching', () => {
    const engine = useCutdownEngine('test-widget-cutdown-1')
    expect(engine.items.value).toHaveLength(0)
    expect(engine.activeItem.value).toBeUndefined()

    // Add new item
    const newItem = engine.addItem({
      title: '新的纪念日',
      category: 'love',
      targetDate: '2025-01-01',
      countMode: 'countup',
      repeat: 'yearly',
      theme: 'purple',
      illustration: 'love-bouquet',
      notes: '测试寄语',
    })

    expect(engine.items.value).toHaveLength(1)
    expect(engine.activeItem.value?.id).toBe(newItem.id)

    // Update item
    engine.updateItem(newItem.id, { title: '修改后的纪念日' })
    expect(engine.items.value.find((i) => i.id === newItem.id)?.title).toBe('修改后的纪念日')

    engine.addItem({ ...newItem, title: '另一项' })
    engine.setActiveItem(newItem.id)
    // Switch item
    engine.switchNextItem()
    expect(engine.activeItem.value?.id).not.toBe(newItem.id)

    // Remove item
    engine.removeItem(newItem.id)
    expect(engine.items.value.find((i) => i.id === newItem.id)).toBeUndefined()
  })

  it('formats dates properly with formatDateYMD', () => {
    const d = new Date(2026, 4, 20)
    expect(formatDateYMD(d)).toBe('2026-05-20')
  })
})
