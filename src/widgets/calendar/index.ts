import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const CalendarWidget = defineAsyncComponent(() => import('./CalendarWidget.vue'))

export default {
  id: 'component:calendar',
  title: '万年历',
  description: '提供公农历转换、节气、黄历宜忌查询以及日程代办管理',
  icon: 'calendar_month',
  category: 'productivity',
  network: 'offline',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'published',

  component: CalendarWidget,
} satisfies WidgetModule
