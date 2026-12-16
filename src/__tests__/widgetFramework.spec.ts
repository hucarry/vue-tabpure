import { describe, it, expect, vi, afterEach } from 'vitest'
import { defineComponent, h, markRaw, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { useLayoutStore } from '../stores/layout'
import {
  registerWidgetPlugin,
  getWidgetPlugin,
  getWidgetLayoutDefinition,
} from '../widgets/registry'
import type { WidgetPluginManifest } from '../widgets/types'
import { generateLayout } from '../utils/layout'
import { useWidgetEffect } from '../composables/useWidgetRuntime'
import { useWidgetStorageState } from '../composables/useWidgetStorage'
import WidgetPreviewCard from '../components/itab/WidgetPreviewCard.vue'
import LazyWidgetHost from '../components/itab/LazyWidgetHost.vue'

const plugin: WidgetPluginManifest = {
  id: 'component:framework-test',
  title: 'test',
  icon: 'test',
  description: 'test',
  component: () => h('div'),
  defaultSize: '1x1',
  supportedSizes: ['1x1', '2x4'],
  archiveOnRemove: true,
}
afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('widget framework', () => {
  it('rejects malformed replacements without changing registered metadata', () => {
    registerWidgetPlugin(plugin)
    const saved = getWidgetPlugin(plugin.id)
    expect(Object.isFrozen(saved?.supportedSizes)).toBe(true)
    expect(Object.isFrozen(plugin.supportedSizes)).toBe(false)
    for (const patch of [
      { title: ' ' },
      { component: null },
      { defaultSize: '1x2' },
      { supportedSizes: ['1x1', '1x1'] },
      { supportedSizes: ['1x1', '5x5'] },
      { network: 'always' },
      { permissions: ['bad'] },
      { status: 'hidden' },
    ]) {
      expect(() => registerWidgetPlugin({ ...plugin, ...patch } as WidgetPluginManifest)).toThrow(
        'Invalid',
      )
      expect(getWidgetPlugin(plugin.id)).toBe(saved)
    }
  })
  it('uses the selected size and restores archived custom instances', async () => {
    registerWidgetPlugin(plugin)
    const store = useLayoutStore(createPinia())
    store.addWidgetToTab('office', plugin.id, '2x4')
    const id = store.widgetsByTab.office!.slice(-1)[0]!
    const tile = () => store.layouts.office?.find((item) => item.i === id)
    expect(tile()).toMatchObject({ w: 4, h: 2 })
    store.setItemSize('office', id, '2x2')
    expect(tile()).toMatchObject({ w: 4, h: 2 })
    await nextTick()
    store.removeItem('office', id)
    await nextTick()
    expect(store.removedWidgets).toContain(id)
    store.addWidgetToTab('office', id)
    await nextTick()
    expect(store.widgetsByTab.office).toContain(id)
    expect(store.removedWidgets).not.toContain(id)
  })
  it('repairs unsupported cached sizes and preserves wide tiles at three columns', () => {
    registerWidgetPlugin(plugin)
    const def = getWidgetLayoutDefinition(plugin.id)!
    const layout = (w: number, cols: number) =>
      generateLayout([], cols, [def], [{ i: plugin.id, x: 0, y: 0, w, h: 2 }])[0]
    expect(layout(2, 12)).toMatchObject({ w: 1, h: 1 })
    expect(layout(4, 3)).toMatchObject({ w: 3, h: 2 })
    expect(layout(3, 12)).toMatchObject({ w: 4, h: 2 })
  })
  it('isolates preview even when the engine omits preview handling', async () => {
    const start = vi.fn()
    localStorage.setItem('framework', '42')
    const component = markRaw(
      defineComponent({
        setup() {
          useWidgetEffect(start)
          const { data, flush } = useWidgetStorageState('framework', 0, {
            preview: false,
            scope: 'global',
          })
          const initial = data.value
          data.value = 7
          void flush()
          return () => h('div', { class: 'sample' }, String(initial))
        },
      }),
    )
    const wrapper = mount(WidgetPreviewCard, {
      props: {
        widgetId: plugin.id,
        title: 'test',
        description: 'test',
        widgetComponent: component,
        sizes: ['1x1'],
        getWidgetStyle: () => ({}),
      },
    })
    expect(wrapper.get('.sample').text()).toBe('0')
    wrapper.unmount()
    await nextTick()
    expect(start).not.toHaveBeenCalled()
    expect(localStorage.getItem('framework')).toBe('42')
  })
  it('binds storage to the host, cancels effects and starts fresh on resume or replacement', async () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const signals: AbortSignal[] = []
    const cleanup = vi.fn()
    const component = markRaw(
      defineComponent({
        setup() {
          useWidgetEffect((signal) => {
            signals.push(signal)
            return cleanup
          })
          const { data } = useWidgetStorageState('framework', 0)
          const shared = useWidgetStorageState('shared', 0, { scope: 'global' })
          return () => h('div', data.value + '/' + shared.data.value)
        },
      }),
    )
    localStorage.setItem('framework-component:test#1', '11')
    localStorage.setItem('framework-component:test#2', '22')
    localStorage.setItem('shared', '33')
    const wrapper = mount(LazyWidgetHost, {
      props: {
        widgetComponent: component,
        componentProps: { widgetId: 'component:test#1' },
        layoutSize: '1x1',
        iconSize: 72,
      },
    })
    await nextTick()
    expect(wrapper.text()).toBe('11/33')
    await wrapper.setProps({ paused: true })
    expect(signals[0]?.aborted).toBe(true)
    await wrapper.setProps({ paused: false })
    await wrapper.setProps({ componentProps: { widgetId: 'component:test#2' } })
    expect(wrapper.text()).toBe('22/33')
    wrapper.unmount()
    expect(cleanup).toHaveBeenCalledTimes(3)
    expect(signals.every((s) => s.aborted)).toBe(true)
  })
})
