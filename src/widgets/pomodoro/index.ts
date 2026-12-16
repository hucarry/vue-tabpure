import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const PomodoroWidget = defineAsyncComponent(() => import('./PomodoroWidget.vue'))

export default {
  id: 'component:pomodoro',
  title: '番茄时钟',
  description: '专注与长短休息计时，支持进度恢复、白噪音和专注统计',
  icon: 'timer',
  category: 'productivity',
  network: 'offline',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: [],
  archiveOnRemove: true,
  status: 'published',

  component: PomodoroWidget,
} satisfies WidgetModule
