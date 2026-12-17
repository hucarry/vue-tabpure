import { describe, it, expect } from 'vitest'
import { defineComponent, h } from 'vue'
import {
  registerWidgetPlugin,
  getWidgetPlugin,
  getAllWidgetPlugins,
  widgetDefinitionsById,
  widgetDefinitions,
  getPublishedWidget,
  getWidgetLayoutDefinition,
} from '../widgets/registry'
import type { WidgetPluginManifest } from '../widgets/types'
import type { WidgetId } from '../types/itab'

describe('Widget Plugin Registry Tests', () => {
  it('registers and retrieves dynamic widget plugins', () => {
    const dummyComponent = defineComponent({
      render() {
        return h('div', 'Plugin Test')
      },
    })

    const samplePlugin: WidgetPluginManifest = {
      id: 'component:custom-sample-plugin' as WidgetId,
      title: '自定义插件',
      description: '这是一个测试插件',
      icon: 'extension',
      defaultSize: '2x2',
      defaultTabs: ['office'],
      supportedSizes: ['2x2', '2x4'],
      permissions: ['storage', 'network'],
      component: dummyComponent,
    }

    registerWidgetPlugin(samplePlugin)

    const retrieved = getWidgetPlugin('component:custom-sample-plugin')
    expect(() => registerWidgetPlugin({ ...samplePlugin, id: 'component:calendar' })).toThrow(
      'Reserved',
    )
    expect(() => registerWidgetPlugin({ ...samplePlugin, id: 'component:sample#1' })).toThrow(
      'Invalid',
    )
    expect(retrieved).toBeDefined()
    expect(retrieved?.title).toBe('自定义插件')

    const allPlugins = getAllWidgetPlugins()
    expect(allPlugins.some((p) => p.id === 'component:custom-sample-plugin')).toBe(true)

    expect(widgetDefinitionsById['component:custom-sample-plugin' as WidgetId]?.title).toBe(
      '自定义插件',
    )
    expect(getPublishedWidget(samplePlugin.id)?.component).toBe(dummyComponent)
    const replacement = defineComponent({ render: () => h('div', 'Updated') })
    registerWidgetPlugin({
      ...samplePlugin,
      title: '更新',
      component: replacement,
      defaultSize: '1x1',
      supportedSizes: ['1x1'],
    })
    const matches = widgetDefinitions.value.filter((w) => w.id === samplePlugin.id)
    expect(matches).toHaveLength(1)
    expect(matches[0]).toBe(getWidgetPlugin(samplePlugin.id))
    expect(matches[0]?.title).toBe('更新')
    expect(getPublishedWidget(`${samplePlugin.id}#xyz`)?.component).toBe(replacement)
    expect(getWidgetLayoutDefinition(`${samplePlugin.id}#xyz`)).toMatchObject({ w: 1, h: 1 })
    expect(getPublishedWidget('component:weather')).toBeDefined()
    expect(getPublishedWidget('component:future')).toBeUndefined()
    expect(getWidgetLayoutDefinition('component:future#42')).toMatchObject({
      instanceId: 'component:future#42',
    })
  })
})
