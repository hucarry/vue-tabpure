import { defineComponent, toRef } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { useDialogFocus } from '../components/itab/useDialogFocus'

const DialogHarness = defineComponent({
  props: {
    isOpen: {
      type: Boolean,
      required: true,
    },
  },
  setup(props) {
    const { dialogRef, handleDialogKeydown } = useDialogFocus(toRef(props, 'isOpen'))
    return { dialogRef, handleDialogKeydown }
  },
  template: `
    <div>
      <button id="opener" type="button">Open</button>
      <div
        v-if="isOpen"
        ref="dialogRef"
        role="dialog"
        tabindex="-1"
        @keydown="handleDialogKeydown"
      >
        <button data-dialog-initial-focus type="button">First</button>
        <button type="button">Last</button>
        <button style="display: none" type="button">Hidden</button>
      </div>
    </div>
  `,
})

describe('useDialogFocus', () => {
  it('moves focus into the dialog and restores it when the dialog closes', async () => {
    const wrapper = mount(DialogHarness, {
      attachTo: document.body,
      props: { isOpen: false },
    })
    const opener = wrapper.get('#opener').element as HTMLButtonElement
    opener.focus()

    await wrapper.setProps({ isOpen: true })
    await flushPromises()

    expect(document.activeElement).toBe(wrapper.get('[data-dialog-initial-focus]').element)

    await wrapper.setProps({ isOpen: false })
    expect(document.activeElement).toBe(opener)
    wrapper.unmount()
  })

  it('wraps keyboard focus at both ends of the dialog', async () => {
    const wrapper = mount(DialogHarness, {
      attachTo: document.body,
      props: { isOpen: true },
    })
    await flushPromises()

    const first = wrapper.get('[data-dialog-initial-focus]').element as HTMLButtonElement
    const last = wrapper.findAll('button')[2]!.element as HTMLButtonElement
    const dialog = wrapper.get('[role="dialog"]').element

    last.focus()
    const forwardTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    dialog.dispatchEvent(forwardTab)
    expect(forwardTab.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(first)

    first.focus()
    const backwardTab = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    })
    dialog.dispatchEvent(backwardTab)
    expect(backwardTab.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(last)
    wrapper.unmount()
  })
})
