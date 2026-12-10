import { defineComponent, h, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import WidgetPanel from '../components/itab/WidgetPanel.vue'

const PanelHarness = defineComponent({
  setup() {
    const isOpen = ref(false)

    return () =>
      h('div', [
        h(
          'button',
          {
            id: 'panel-opener',
            type: 'button',
            onClick: () => {
              isOpen.value = true
            },
          },
          'Open panel',
        ),
        h(
          WidgetPanel,
          {
            show: isOpen.value,
            title: 'Panel title',
            'onUpdate:show': (show: boolean) => {
              isOpen.value = show
            },
          },
          {
            default: () =>
              h('div', [
                h('button', { id: 'panel-first-action', type: 'button' }, 'First action'),
                h('button', { id: 'panel-last-action', type: 'button' }, 'Last action'),
              ]),
          },
        ),
      ])
  },
})

describe('WidgetPanel', () => {
  it('provides dialog semantics, traps focus, and restores focus on Escape', async () => {
    const wrapper = mount(PanelHarness, { attachTo: document.body })
    const opener = wrapper.get('#panel-opener').element as HTMLButtonElement
    opener.focus()

    await wrapper.get('#panel-opener').trigger('click')
    await flushPromises()

    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!
    const closeButton = dialog.querySelector<HTMLButtonElement>('[data-dialog-initial-focus]')!
    const lastAction = dialog.querySelector<HTMLButtonElement>('#panel-last-action')!

    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toBe(
      'Panel title',
    )
    expect(document.activeElement).toBe(closeButton)

    lastAction.focus()
    const tabForward = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
    })
    lastAction.dispatchEvent(tabForward)
    expect(tabForward.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(closeButton)

    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    })
    closeButton.dispatchEvent(escape)
    await flushPromises()

    expect(wrapper.findComponent(WidgetPanel).emitted('update:show')).toEqual([[false]])
    expect(document.activeElement).toBe(opener)
    wrapper.unmount()
  })
})
