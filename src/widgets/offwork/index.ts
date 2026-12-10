import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const OffworkWidget = defineAsyncComponent(() => import('./OffworkWidget.vue'))

export default {
  id: 'component:offwork',
  title: '下班倒计时',
  description: '摸鱼达人专属的下班与发薪倒计时看板，带动态工资计算器',
  icon: 'celebrate',
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  dialogSize: 'lg',
  status: 'published',

  component: OffworkWidget,
} satisfies WidgetModule
