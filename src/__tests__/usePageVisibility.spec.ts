import { defineComponent, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { usePageVisibility } from '../composables/usePageVisibility'

describe('usePageVisibility', () => {
  const originalHidden = document.hidden

  afterEach(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: originalHidden,
    })
  })

  it('tracks document visibility changes', async () => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })

    const TestComponent = defineComponent({
      setup() {
        return usePageVisibility()
      },
      template: '<span>{{ isPageVisible }}</span>',
    })

    const wrapper = mount(TestComponent)
    expect(wrapper.text()).toBe('true')

    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    await nextTick()

    expect(wrapper.text()).toBe('false')
    wrapper.unmount()
  })
})
