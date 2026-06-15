import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const AnswersWidget = defineAsyncComponent(() => import('./AnswersWidget.vue'))

export default {
  id: 'component:answers',
  title: '答案之书',
  description: '解答之书与禅意建议，在3D翻牌中指引你的方向',
  icon: 'help_center',
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  component: AnswersWidget,
} satisfies WidgetModule
