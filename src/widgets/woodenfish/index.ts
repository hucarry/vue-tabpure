import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const WoodenFishWidget = defineAsyncComponent(() => import('./WoodenFishWidget.vue'))

export default {
  id: 'component:woodenfish',
  title: '电子木鱼',
  description: '敲电子木鱼，积赛博功德。支持音效、浮动文字与敲击统计。',
  icon: 'self_improvement',
  category: 'relaxation',
  network: 'offline',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: [],
  status: 'experimental',

  component: WoodenFishWidget,
} satisfies WidgetModule
