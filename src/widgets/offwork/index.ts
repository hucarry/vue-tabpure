import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const OffworkWidget = defineAsyncComponent(() => import('./OffworkWidget.vue'))

export default {
  id: 'component:offwork',
  title: '下班倒计时',
  description: '摸鱼达人专属的下班与发薪倒计时看板，带动态工资计算器',
  icon: 'celebration',
  category: 'productivity',
  network: 'offline',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  dialogSize: 'xl',
  status: 'published',

  component: OffworkWidget,
} satisfies WidgetModule
