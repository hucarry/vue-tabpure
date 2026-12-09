import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import {
  getTodayStr,
  useWoodenFishEngine,
} from '../widgets/woodenfish/composables/useWoodenFishEngine'
import { defaultWoodenFishConfig } from '../widgets/woodenfish/types'

vi.mock('../utils/audioManager', () => ({
  playSynthesizedWoodenFish: vi.fn(),
  getSharedAudioContext: vi.fn(() => null),
}))

describe('woodenFishEngine', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('formats today date string properly', () => {
    const d = new Date(2026, 7, 24)
    expect(getTodayStr(d)).toBe('2026-08-24')
  })

  it('initializes with default config and zero stats', () => {
    const engine = useWoodenFishEngine('test-wf-1')
    expect(engine.totalCount.value).toBe(0)
    expect(engine.todayCount.value).toBe(0)
    expect(engine.config.value.theme).toBe('classic')
    expect(engine.zenTitle.value).toBe('初学行者')
  })

  it('increments stats on thump and enqueues floating text', () => {
    const engine = useWoodenFishEngine('test-wf-2')
    engine.thump()
    expect(engine.totalCount.value).toBe(1)
    expect(engine.todayCount.value).toBe(1)
    expect(engine.floatingTexts.value.length).toBe(1)
    expect(engine.floatingTexts.value[0]?.text).toBe(defaultWoodenFishConfig.customText)
  })

  it('calculates zen title according to total count', () => {
    const engine = useWoodenFishEngine('test-wf-3')
    engine.stats.value.total = 120
    expect(engine.zenTitle.value).toBe('静心居士')
    engine.stats.value.total = 600
    expect(engine.zenTitle.value).toBe('般若沙门')
    engine.stats.value.total = 2500
    expect(engine.zenTitle.value).toBe('破妄禅师')
    engine.stats.value.total = 15000
    expect(engine.zenTitle.value).toBe('妙觉大士')
  })

  it('clears pending thump animations when the widget unmounts', () => {
    vi.useFakeTimers()
    let engine: ReturnType<typeof useWoodenFishEngine> | undefined
    const wrapper = mount(
      defineComponent({
        setup() {
          engine = useWoodenFishEngine('test-wf-unmount')
          return () => h('div')
        },
      }),
    )

    engine!.thump()
    wrapper.unmount()
    vi.advanceTimersByTime(1000)

    expect(engine!.isThumping.value).toBe(true)
    expect(engine!.stickHit.value).toBe(true)
    expect(engine!.floatingTexts.value).toHaveLength(1)
  })
})
