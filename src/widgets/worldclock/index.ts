import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const WorldClockWidget = defineAsyncComponent(() => import('./WorldClockWidget.vue'))

export default {
  id: 'component:worldclock',
  title: '世界时钟',
  description: '多城市时区实时对比，支持 12/24 小时制切换',
  icon: 'public',
  category: 'tools',
  network: 'offline',
  keywords: ['时钟', '时区', '世界时间', '远程办公'],
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office'],
  status: 'published',

  component: WorldClockWidget,
} satisfies WidgetModule
