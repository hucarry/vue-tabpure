import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const DevToolsWidget = defineAsyncComponent(() => import('./DevToolsWidget.vue'))

export default {
  id: 'component:devtools',
  title: '开发者工具',
  description: '集成 Unix 时间戳、JSON 格式化、Base64 编解码与 UUID 生成',
  icon: 'code',
  category: 'tools',
  network: 'offline',
  keywords: ['时间戳', 'JSON', 'Base64', 'UUID', '开发'],
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office'],
  status: 'published',

  component: DevToolsWidget,
} satisfies WidgetModule
