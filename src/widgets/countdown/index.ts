import CountdownWidget from './CountdownWidget.vue'
import type { WidgetModule } from '../types'

export default {
  id: 'component:countdown',
  title: '倒数日',
  description: '记录纪念日与倒数日，支持多种模板与日历展示',
  icon: 'calendar_today',
  defaultSize: '2x2',
  defaultTabs: ['office'],
  component: CountdownWidget,
} satisfies WidgetModule
