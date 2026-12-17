import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const ExchangeWidget = defineAsyncComponent(() => import('./ExchangeWidget.vue'))

export default {
  id: 'component:exchange',
  title: '汇率换算',
  description: '支持主流货币实时汇率查询与离线参考换算',
  icon: 'currency_exchange',
  category: 'tools',
  network: 'optional',
  keywords: ['汇率', '货币', '美元', '人民币', '换算'],
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'published',

  component: ExchangeWidget,
} satisfies WidgetModule
