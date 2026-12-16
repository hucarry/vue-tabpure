import { defineComponent, markRaw, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import LazyWidgetHost from '../components/itab/LazyWidgetHost.vue'
import { useWidgetStorage } from '../composables/useWidgetStorage'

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

const ProtectedWidget = defineComponent({
  setup() {
    useWidgetStorage('itab-todo-list', [])
  },
  template: '<div>不可编辑数据</div>',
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
    expect(wrapper.get('[role="alert"]').attributes('role')).toBe('alert')
    expect(wrapper.get('button[aria-label="重试加载组件"]').text()).toContain('重试')
    expect(wrapper.find('.error-title').text()).toBe('组件加载异常')
  })

  it('shows the protected data state and does not mount the widget editor', async () => {
    localStorage.setItem('itab-todo-list', JSON.stringify([{ text: 'saved' }]))
    localStorage.setItem('itab-schema-version:itab-todo-list', '3')
    vi.stubGlobal('IntersectionObserver', undefined)

    const wrapper = mount(LazyWidgetHost, {
      props: {
        widgetComponent: markRaw(ProtectedWidget),
        componentProps: {},
        layoutSize: '1x1',
        iconSize: 72,
      },
    })

    await nextTick()
    expect(wrapper.find('.widget-protected-state').text()).toContain('组件数据已保护')
    expect(wrapper.find('.widget-protected-state').text()).toContain('升级 TabPure')
    expect(wrapper.find('.dummy-widget').exists()).toBe(false)
    wrapper.unmount()
    vi.unstubAllGlobals()
  })
})

it('unmounts paused instances, blocks experimental widgets, and remounts on resume', async () => {
  vi.stubGlobal('IntersectionObserver', undefined)
  const wrapper = mount(LazyWidgetHost, {
    props: {
      widgetComponent: markRaw(DummyWidget),
      componentProps: { widgetId: 'component:dummy#1' },
      layoutSize: '1x1',
      iconSize: 72,
    },
  })
  await nextTick()
  expect(wrapper.find('.dummy-widget').exists()).toBe(true)
  await wrapper.setProps({ paused: true })
  expect(wrapper.text()).toContain('此组件已暂停')
  expect(wrapper.find('.dummy-widget').exists()).toBe(false)
  await wrapper.setProps({ paused: false, experimentalBlocked: true })
  expect(wrapper.text()).toContain('实验性组件已关闭')
  await wrapper.setProps({ experimentalBlocked: false })
  expect(wrapper.find('.dummy-widget').exists()).toBe(true)
  wrapper.unmount()
  vi.unstubAllGlobals()
})

it('uses unified offline states for network-required widgets without blocking offline widgets', async () => {
  vi.stubGlobal('IntersectionObserver', undefined)
  const wrapper = mount(LazyWidgetHost, {
    props: {
      widgetComponent: markRaw(DummyWidget),
      componentProps: {},
      layoutSize: '1x1',
      iconSize: 72,
      network: 'required',
    },
  })
  window.dispatchEvent(new Event('offline'))
  await nextTick()
  expect(wrapper.text()).toContain('当前处于离线状态')
  expect(wrapper.find('.dummy-widget').exists()).toBe(false)
  await wrapper.setProps({ network: 'offline' })
  expect(wrapper.find('.dummy-widget').exists()).toBe(true)
  window.dispatchEvent(new Event('online'))
  wrapper.unmount()
  vi.unstubAllGlobals()
})
