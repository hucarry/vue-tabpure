import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const NotesWidget = defineAsyncComponent(() => import('./NotesWidget.vue'))

export default {
  id: 'component:notes',
  title: '备忘录',
  description: '记录想法，支持搜索、置顶、便签配色与导出',
  icon: 'edit_note',
  category: 'productivity',
  network: 'offline',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: [],
  archiveOnRemove: true,
  status: 'published',

  component: NotesWidget,
} satisfies WidgetModule
