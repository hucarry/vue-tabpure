import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const PoemWidget = defineAsyncComponent(() => import('./PoemWidget.vue'))

export default {
  id: 'component:poem',
  title: '今日诗词',
  description: '精选中国古诗词名句，支持查阅全诗与翻译赏析',
  icon: 'auto_stories',
  category: 'relaxation',
  network: 'required',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'unreleased',

  component: PoemWidget,
} satisfies WidgetModule
