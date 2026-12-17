import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const HolidaysWidget = defineAsyncComponent(() => import('./HolidaysWidget.vue'))

export default {
  id: 'component:holidays',
  title: '节假日倒计时',
  description: '追踪下一个法定节假日倒计时与放假天数安排',
  icon: 'celebration',
  category: 'life',
  network: 'offline',
  keywords: ['节假日', '放假', '倒计时', '春节', '国庆'],
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office', 'favorite'],
  status: 'published',

  component: HolidaysWidget,
} satisfies WidgetModule
