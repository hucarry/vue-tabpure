import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const TodoWidget = defineAsyncComponent(() => import('./TodoWidget.vue'))

export default {
  id: 'component:todo',
  title: '待办事项',
  description: '轻量好用的待办清单，支持优先级分类与历史打卡统计',
  icon: 'fact_check',
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'unreleased',

  component: TodoWidget,
} satisfies WidgetModule
