import { defineComponent, markRaw, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import LazyWidgetHost from '../components/itab/LazyWidgetHost.vue'

const DummyWidget = defineComponent({
  props: {
    layoutSize: { type: String, required: true },
    widgetId: { type: String, required: false },
  },
  template: '<div class="dummy-widget">{{ layoutSize }} {{ widgetId }}</div>',
})

const FailingWidget = defineComponent({
  setup() {
    throw new Error('Test render failure')
  },
  template: '<div>Should not render</div>',
})

describe('LazyWidgetHost', () => {
  const originalIntersectionObserver = window.IntersectionObserver

  afterEach(() => {
    vi.unstubAllGlobals()
    Object.defineProperty(window, 'IntersectionObserver', {
      configurable: true,
      value: originalIntersectionObserver,
    })
  })

  it('mounts immediately when IntersectionObserver is unavailable', async () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    Object.defineProperty(window, 'IntersectionObserver', {
      configurable: true,
      value: undefined,
    })

    const wrapper = mount(LazyWidgetHost, {
      props: {
        widgetComponent: markRaw(DummyWidget),
        componentProps: { widgetId: 'component:dummy#1' },
        layoutSize: '1x1',
        iconSize: 72,
      },
    })

    await nextTick()
    expect(wrapper.find('.dummy-widget').text()).toContain('1x1')
  })

  it('waits for intersection before mounting the widget', async () => {
    let observerInstance: { trigger: (isIntersecting: boolean) => void } | undefined

    class MockIntersectionObserver {
      private callback: IntersectionObserverCallback

      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback
        observerInstance = {
          trigger: (isIntersecting) =>
            this.callback(
              [{ isIntersecting } as IntersectionObserverEntry],
              this as unknown as IntersectionObserver,
            ),
        }
      }

      observe() {}
      disconnect() {}
      unobserve() {}
      takeRecords() {
        return []
      }
      root = null
      rootMargin = ''
      thresholds = []
    }

    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
    Object.defineProperty(window, 'IntersectionObserver', {
      configurable: true,
      value: MockIntersectionObserver,
    })

    const wrapper = mount(LazyWidgetHost, {
      props: {
        widgetComponent: markRaw(DummyWidget),
        componentProps: { widgetId: 'component:dummy#1' },
        layoutSize: '1x1',
        iconSize: 72,
      },
    })

    expect(wrapper.find('.dummy-widget').exists()).toBe(false)

    observerInstance?.trigger(false)
    await nextTick()
    expect(wrapper.find('.dummy-widget').exists()).toBe(false)

    observerInstance?.trigger(true)
    await nextTick()
    expect(wrapper.find('.dummy-widget').text()).toContain('component:dummy#1')
  })

  it('gracefully catches runtime exceptions with error fallback', async () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    Object.defineProperty(window, 'IntersectionObserver', {
      configurable: true,
      value: undefined,
    })

    const wrapper = mount(LazyWidgetHost, {
      props: {
        widgetComponent: markRaw(FailingWidget),
        componentProps: {},
        layoutSize: '1x1',
        iconSize: 72,
      },
    })

    await nextTick()
    expect(wrapper.find('.widget-error-fallback').exists()).toBe(true)
    expect(wrapper.find('.error-title').text()).toBe('组件加载异常')
  })
})
