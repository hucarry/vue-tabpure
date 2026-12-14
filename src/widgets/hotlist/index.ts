import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const HotlistWidget = defineAsyncComponent(() => import('./HotlistWidget.vue'))

export default {
  id: 'component:hotlist',
  title: '热搜榜单',
  description: '聚合微博、知乎、百度等平台实时热搜，支持多种卡片布局',
  icon: 'trending_up',
  category: 'life',
  network: 'required',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['favorite', 'search'],
  status: 'unreleased',

  component: HotlistWidget,
} satisfies WidgetModule
