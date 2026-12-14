import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const AnswerbookWidget = defineAsyncComponent(() => import('./AnswerbookWidget.vue'))

export default {
  id: 'component:answerbook',
  title: '答案之书',
  description: '解答之书与禅意建议，在3D翻牌中洞见内心的方向',
  icon: 'auto_stories',
  category: 'relaxation',
  network: 'offline',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: [],
  status: 'experimental',

  component: AnswerbookWidget,
} satisfies WidgetModule
