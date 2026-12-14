import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const GoldWidget = defineAsyncComponent(() => import('./GoldWidget.vue'))

export default {
  id: 'component:gold',
  title: '今日金价',
  description: '实时追踪国内现货黄金与国际金价行情，自带资产价值计算器',
  icon: 'payments',
  category: 'life',
  network: 'required',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'unreleased',

  component: GoldWidget,
} satisfies WidgetModule
