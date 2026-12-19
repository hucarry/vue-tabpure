import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import type { Component } from 'vue'
import { provideWidgetContext } from '../composables/useWidgetRuntime'
import QuoteWidget from '../widgets/quote/QuoteWidget.vue'
import PoemWidget from '../widgets/poem/PoemWidget.vue'
import WeatherWidget from '../widgets/weather/WeatherWidget.vue'
import GoldWidget from '../widgets/gold/GoldWidget.vue'
import FinanceWidget from '../widgets/finance/FinanceWidget.vue'
import GithubTrendingWidget from '../widgets/githubtrending/GithubTrendingWidget.vue'
import ExchangeWidget from '../widgets/exchange/ExchangeWidget.vue'
import IpWidget from '../widgets/ip/IpWidget.vue'

const networkWidgets: Array<[string, Component, 'request' | 'timer']> = [
  ['quote', QuoteWidget, 'request'],
  ['poem', PoemWidget, 'request'],
  ['weather', WeatherWidget, 'request'],
  ['gold', GoldWidget, 'request'],
  ['finance', FinanceWidget, 'timer'],
  ['github trending', GithubTrendingWidget, 'request'],
  ['exchange', ExchangeWidget, 'request'],
  ['ip', IpWidget, 'request'],
]

function mountInWidgetContext(widget: Component, preview: boolean) {
  const Host = defineComponent({
    setup() {
      provideWidgetContext({ preview })
      return () => h(widget, { layoutSize: '2x2' })
    },
  })

  return mount(Host, {
    global: {
      stubs: {
        WidgetShell: { template: '<div><slot /></div>' },
        WidgetLayout: { template: '<div><slot /></div>' },
        WidgetPanel: { template: '<div><slot /></div>' },
        WidgetDialog: { template: '<div><slot /></div>' },
        FinanceModal: true,
        IpDetailDrawer: true,
      },
    },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe.each(networkWidgets)('%s widget network lifecycle', (_name, widget, activeEffect) => {
  it('does not start a network request in the catalog preview', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const intervalSpy = vi.spyOn(window, 'setInterval')

    const wrapper = mountInWidgetContext(widget, true)
    await nextTick()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(intervalSpy.mock.calls.some(([, delay]) => Number(delay) > 100)).toBe(false)
    wrapper.unmount()
    intervalSpy.mockRestore()
  })

  it('starts its normal effect outside preview and cleans it up on unmount', async () => {
    if (activeEffect === 'timer') {
      const intervalSpy = vi.spyOn(window, 'setInterval')
      const wrapper = mountInWidgetContext(widget, false)
      await nextTick()
      expect(intervalSpy.mock.calls.some(([, delay]) => Number(delay) > 100)).toBe(true)
      wrapper.unmount()
      intervalSpy.mockRestore()
      return
    }

    let requestSignal: AbortSignal | undefined
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init?: RequestInit) => {
        requestSignal = init?.signal ?? undefined
        return new Promise<Response>((_resolve, reject) => {
          requestSignal?.addEventListener(
            'abort',
            () => reject(new DOMException('Aborted', 'AbortError')),
            { once: true },
          )
        })
      }),
    )

    const wrapper = mountInWidgetContext(widget, false)
    await nextTick()
    expect(requestSignal).toBeDefined()
    expect(requestSignal?.aborted).toBe(false)

    wrapper.unmount()
    await flushPromises()

    expect(requestSignal?.aborted).toBe(true)
  })
})
