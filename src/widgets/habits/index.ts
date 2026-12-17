import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const HabitsWidget = defineAsyncComponent(() => import('./HabitsWidget.vue'))

export default {
  id: 'component:habits',
  title: '习惯打卡',
  description: '记录每日喝水、阅读、运动等小习惯，统计连续打卡天数',
  icon: 'check_circle',
  category: 'life',
  network: 'offline',
  keywords: ['习惯', '打卡', '喝水', '自律', '连签'],
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office'],
  status: 'published',

  component: HabitsWidget,
} satisfies WidgetModule
