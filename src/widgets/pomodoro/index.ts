import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const PomodoroWidget = defineAsyncComponent(() => import('./PomodoroWidget.vue'))

export default {
  id: 'component:pomodoro',
  title: '番茄时钟',
  description: '经典番茄工作法时钟，支持自定义专注与休息时间，并自带白噪音控制与历史专注统计',
  icon: 'timer',
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'unreleased',

  component: PomodoroWidget,
} satisfies WidgetModule
