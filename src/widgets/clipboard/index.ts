import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const ClipboardWidget = defineAsyncComponent(() => import('./ClipboardWidget.vue'))

export default {
  id: 'component:clipboard',
  title: '剪贴板',
  description: '轻量高效的快捷剪贴板工具，支持一键复制与多列表自定义管理',
  icon: 'content_paste',
  category: 'tools',
  network: 'offline',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'unreleased',

  component: ClipboardWidget,
} satisfies WidgetModule
