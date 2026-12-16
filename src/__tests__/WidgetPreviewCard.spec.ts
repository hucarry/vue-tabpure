import { describe, expect, it } from 'vitest'
import { defineComponent, h, markRaw } from 'vue'
import { mount } from '@vue/test-utils'
import WidgetPreviewCard from '../components/itab/WidgetPreviewCard.vue'
import type { WidgetId } from '../types/itab'

const dummyWidget = markRaw(
  defineComponent({
    render() {
      return h('div', 'Widget Preview')
    },
  }),
)

const getWidgetStyle = () => ({ width: '100px', height: '100px' })

describe('WidgetPreviewCard release status', () => {
  it('allows adding published widgets', async () => {
    const wrapper = mount(WidgetPreviewCard, {
      props: {
        widgetId: 'component:notes' as WidgetId,
        title: '备忘录',
        description: '记录想法',
        widgetComponent: dummyWidget,
        sizes: ['1x1', '2x2'],
        status: 'published',
        initialSizeIndex: 1,
        getWidgetStyle,
      },
    })

    const addBtn = wrapper.find('.add-widget-promo-btn')
    expect(addBtn.text()).toBe('添加')
    expect((addBtn.element as HTMLButtonElement).disabled).toBe(false)
    expect(wrapper.find('.unreleased-badge').exists()).toBe(false)

    await wrapper.get('.right-arrow').trigger('click')
    await addBtn.trigger('click')
    expect(wrapper.emitted('add')).toEqual([['component:notes', '1x1']])
  })

  it('marks unreleased widgets as disabled and blocks adding', async () => {
    const wrapper = mount(WidgetPreviewCard, {
      props: {
        widgetId: 'component:wip-demo' as WidgetId,
        title: '测试新组件',
        description: '开发中示例',
        widgetComponent: null,
        sizes: ['1x1', '2x2'],
        status: 'unreleased',
        initialSizeIndex: 1,
        getWidgetStyle,
      },
    })

    expect(wrapper.find('.unreleased-badge').text()).toBe('未发布')
    expect(wrapper.find('.unreleased-placeholder').text()).toContain('开发中，敬请期待')
    expect(wrapper.find('.plus-overlay-badge').exists()).toBe(false)

    const addBtn = wrapper.find('.add-widget-promo-btn')
    expect(addBtn.text()).toBe('未发布')
    expect((addBtn.element as HTMLButtonElement).disabled).toBe(true)

    await addBtn.trigger('click')
    expect(wrapper.emitted('add')).toBeUndefined()
  })
})
