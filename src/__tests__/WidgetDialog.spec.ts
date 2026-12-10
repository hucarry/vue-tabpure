import { afterEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import WidgetDialog from '../components/itab/WidgetDialog.vue'

describe('WidgetDialog', () => {
  let wrapper: VueWrapper | null = null

  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    document.body.innerHTML = ''
  })

  it('renders standardized size classes for sm, md, lg, and xl', async () => {
    const sizes = ['sm', 'md', 'lg', 'xl'] as const

    for (const size of sizes) {
      wrapper = mount(WidgetDialog, {
        props: {
          modelValue: true,
          size,
          title: `Dialog ${size}`,
        },
        slots: {
          default: `<p>Body ${size}</p>`,
          footer: '<button type="button">确定</button>',
        },
      })

      const panel = document.body.querySelector('.widget-dialog-panel')
      expect(panel).not.toBeNull()
      expect(panel?.classList.contains(`widget-dialog-size-${size}`)).toBe(true)
      expect(panel?.getAttribute('role')).toBe('dialog')
      expect(panel?.getAttribute('aria-modal')).toBe('true')
      expect(document.body.textContent).toContain(`Dialog ${size}`)
      expect(document.body.textContent).toContain(`Body ${size}`)
      expect(document.body.textContent).toContain('确定')

      wrapper.unmount()
      wrapper = null
    }
  })

  it('closes on overlay click and Escape key, and supports hiding header', async () => {
    wrapper = mount(WidgetDialog, {
      props: {
        modelValue: true,
        size: 'lg',
        showHeader: false,
        ariaLabel: '自定义弹窗',
      },
      slots: {
        default: '<div>自定义内容</div>',
      },
    })

    expect(document.body.querySelector('.widget-dialog-header')).toBeNull()
    const panel = document.body.querySelector('.widget-dialog-panel') as HTMLElement
    expect(panel.getAttribute('aria-label')).toBe('自定义弹窗')

    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false])
    expect(wrapper.emitted('close')).toHaveLength(1)

    const overlay = document.body.querySelector('.widget-dialog-overlay') as HTMLElement
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([false])
  })
})
