import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const QuoteWidget = defineAsyncComponent(() => import('./QuoteWidget.vue'))

export default {
  id: 'component:quote',
  title: '每日一言',
  description: '中英文励志名言及文学金句，支持卡片分享导出',
  icon: 'format_quote',
  category: 'relaxation',
  network: 'required',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'unreleased',

  component: QuoteWidget,
} satisfies WidgetModule
