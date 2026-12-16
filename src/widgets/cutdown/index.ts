import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const CutdownWidget = defineAsyncComponent(() => import('./CutdownWidget.vue'))

export default {
  id: 'component:cutdown',
  title: '倒计时与纪念日',
  description: '记录生日、考试与纪念日，支持农历年重复、自定义背景和轮播',
  icon: 'event',
  category: 'productivity',
  network: 'offline',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: [],
  archiveOnRemove: true,
  status: 'published',

  component: CutdownWidget,
} satisfies WidgetModule
