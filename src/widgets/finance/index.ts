import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const FinanceWidget = defineAsyncComponent(() => import('./FinanceWidget.vue'))

export default {
  id: 'component:finance',
  title: '股市基金',
  description: '自选股票与基金的实时看板，包含大盘指数走势与自选组管理',
  icon: 'trending_up',
  category: 'life',
  network: 'required',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'unreleased',

  component: FinanceWidget,
} satisfies WidgetModule
