import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const ConverterWidget = defineAsyncComponent(() => import('./ConverterWidget.vue'))

export default {
  id: 'component:converter',
  title: '换算器',
  description: '汇集计算器、房贷、个税、单位换算等多种实用工具',
  icon: 'calculate',
  category: 'tools',
  network: 'offline',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office'],
  status: 'unreleased',

  component: ConverterWidget,
} satisfies WidgetModule
