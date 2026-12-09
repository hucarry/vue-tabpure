import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { useHotlistEngine } from '../widgets/hotlist/composables/useHotlistEngine'

describe('hotlist engine lifecycle', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('clears ticker and pending refresh timers when the widget unmounts', () => {
    vi.useFakeTimers()
    let engine: ReturnType<typeof useHotlistEngine> | undefined
    const wrapper = mount(
      defineComponent({
        setup() {
          engine = useHotlistEngine()
          return () => h('div')
        },
      }),
    )

    engine!.handleRefresh()
    expect(vi.getTimerCount()).toBe(2)

    wrapper.unmount()

    expect(vi.getTimerCount()).toBe(0)
  })
})
