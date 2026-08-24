import { describe, it, expect } from 'vitest'
import { defineComponent, h } from 'vue'
import {
  registerWidgetPlugin,
  getWidgetPlugin,
  getAllWidgetPlugins,
  widgetDefinitionsById,
  widgetComponentRegistry,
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
    expect(retrieved).toBeDefined()
    expect(retrieved?.title).toBe('自定义插件')

    const allPlugins = getAllWidgetPlugins()
    expect(allPlugins.some((p) => p.id === 'component:custom-sample-plugin')).toBe(true)

    expect(widgetDefinitionsById['component:custom-sample-plugin' as WidgetId]?.title).toBe(
      '自定义插件',
    )
    expect(widgetComponentRegistry['component:custom-sample-plugin' as WidgetId]).toBe(
      dummyComponent,
    )
  })
})
