import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const CutdownWidget = defineAsyncComponent(() => import('./CutdownWidget.vue'))

export default {
  id: 'component:cutdown',
  title: '倒计时与纪念日',
  description: '精美倒计时与纪念日小组件，记录恋爱天数、考试倒计时与特殊纪念日',
  icon: 'event',
  defaultSize: '2x2',
  defaultTabs: ['office', 'favorite'],
  status: 'unreleased',

  component: CutdownWidget,
} satisfies WidgetModule
