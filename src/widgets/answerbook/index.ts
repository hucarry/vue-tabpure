import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const AnswerbookWidget = defineAsyncComponent(() => import('./AnswerbookWidget.vue'))

export default {
  id: 'component:answerbook',
  title: '答案之书',
  description: '解答之书与禅意建议，在3D翻牌中洞见内心的方向',
  icon: 'auto_stories',
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'unreleased',

  component: AnswerbookWidget,
} satisfies WidgetModule
