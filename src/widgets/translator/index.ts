import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const TranslatorWidget = defineAsyncComponent(() => import('./TranslatorWidget.vue'))

export default {
  id: 'component:translator',
  title: '在线翻译',
  description: '支持多种语言互译，提供离线词库及个性化词典管理',
  icon: 'translate',
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'unreleased',

  component: TranslatorWidget,
} satisfies WidgetModule
