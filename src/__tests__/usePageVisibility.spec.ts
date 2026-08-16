import { defineComponent, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { usePageVisibility } from '../composables/usePageVisibility'

describe('usePageVisibility', () => {
  const originalHidden = document.hidden
  const originalVisibilityState = document.visibilityState

  afterEach(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: originalHidden,
    })
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: originalVisibilityState,
    })
  })

  it('tracks document visibility changes', async () => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })

    const TestComponent = defineComponent({
      setup() {
        return usePageVisibility()
      },
      template: '<span>{{ isPageVisible }}</span>',
    })

    const wrapper = mount(TestComponent)
    expect(wrapper.text()).toBe('true')

    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
    await nextTick()

    expect(wrapper.text()).toBe('false')
    wrapper.unmount()
  })
})
