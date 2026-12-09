import { describe, it, expect, afterEach, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import {
  getTencentSymbol,
  getSinaSymbol,
  getSvgPath,
  useFinanceEngine,
} from '../widgets/finance/composables/useFinanceEngine'

describe('Finance Engine Tests', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('converts stock codes to Tencent symbols correctly', () => {
    expect(getTencentSymbol('AAPL')).toBe('usAAPL')
    expect(getTencentSymbol('00700')).toBe('hk00700')
    expect(getTencentSymbol('000001')).toBe('sh000001')
    expect(getTencentSymbol('600519')).toBe('sh600519')
    expect(getTencentSymbol('000858')).toBe('sz000858')
  })

  it('converts stock codes to Sina symbols correctly', () => {
    expect(getSinaSymbol('AAPL')).toBe('gb_aapl')
    expect(getSinaSymbol('00700')).toBe('rt_hk00700')
    expect(getSinaSymbol('000001')).toBe('sh000001')
    expect(getSinaSymbol('600519')).toBe('sh600519')
    expect(getSinaSymbol('000858')).toBe('sz000858')
  })

  it('generates SVG sparkline paths from number history', () => {
    const history = [100, 105, 95, 110]
    const path = getSvgPath(history)
    expect(path).toMatch(/^M 0,\d+(\.\d+)? L \d+(\.\d+)?,\d+(\.\d+)?/)

    expect(getSvgPath([100])).toBe('')
  })

  it('allows adding and removing watchlist items', () => {
    const engine = useFinanceEngine('test-finance-widget')
    const initialCount = engine.watchlist.value.length

    engine.newItemName.value = '测试股票'
    engine.newItemCode.value = '999999'
    engine.newItemPrice.value = 88.88
    engine.addItem()

    expect(engine.watchlist.value.length).toBe(initialCount + 1)
    const added = engine.watchlist.value.find((item) => item.code === '999999')
    expect(added).toBeDefined()
    expect(added?.name).toBe('测试股票')

    if (added) {
      engine.removeItem(added.id)
      expect(engine.watchlist.value.some((item) => item.id === added.id)).toBe(false)
    }
  })

  it('clears a pending suggestion search when the widget unmounts', async () => {
    vi.useFakeTimers()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    let engine: ReturnType<typeof useFinanceEngine> | undefined
    const wrapper = mount(
      defineComponent({
        setup() {
          engine = useFinanceEngine('test-finance-unmount')
          return () => h('div')
        },
      }),
    )

    engine!.newItemName.value = '测试股票'
    await nextTick()
    wrapper.unmount()
    vi.advanceTimersByTime(300)

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('aborts an active suggestion request when the widget unmounts', async () => {
    vi.useFakeTimers()
    let requestSignal: AbortSignal | undefined
    const fetchMock = vi.fn((_url: string, options?: RequestInit) => {
      requestSignal = options?.signal as AbortSignal
      return new Promise<Response>((_resolve, reject) => {
        requestSignal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'))
        })
      })
    })
    vi.stubGlobal('fetch', fetchMock)

    let engine: ReturnType<typeof useFinanceEngine> | undefined
    const wrapper = mount(
      defineComponent({
        setup() {
          engine = useFinanceEngine('test-finance-request-unmount')
          return () => h('div')
        },
      }),
    )

    engine!.newItemName.value = '测试股票'
    await nextTick()
    await vi.advanceTimersByTimeAsync(300)
    expect(fetchMock).toHaveBeenCalledOnce()

    wrapper.unmount()

    expect(requestSignal?.aborted).toBe(true)
  })
})
