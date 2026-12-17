import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const MovieCalendarWidget = defineAsyncComponent(() => import('./MovieCalendarWidget.vue'))

export default {
  id: 'component:moviecalendar',
  title: '电影日历',
  description: '每日精选一部经典电影，展示豆瓣评分、经典台词与剧情简介',
  icon: 'movie',
  category: 'relaxation',
  network: 'offline',
  keywords: ['电影', '日历', '豆瓣', '影评', '台词'],
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'published',

  component: MovieCalendarWidget,
} satisfies WidgetModule
