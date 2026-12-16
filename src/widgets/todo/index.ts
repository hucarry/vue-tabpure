import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const TodoWidget = defineAsyncComponent(() => import('./TodoWidget.vue'))

export default {
  id: 'component:todo',
  title: '待办事项',
  description: '安排任务、设置截止时间，跟踪今日进度',
  icon: 'fact_check',
  category: 'productivity',
  network: 'offline',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: [],
  archiveOnRemove: true,
  status: 'published',

  component: TodoWidget,
} satisfies WidgetModule
