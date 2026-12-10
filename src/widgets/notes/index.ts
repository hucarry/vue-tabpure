import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const NotesWidget = defineAsyncComponent(() => import('./NotesWidget.vue'))

export default {
  id: 'component:notes',
  title: '备忘录',
  description: '记录日期、提示和临时想法',
  icon: 'edit_note',
  defaultSize: '2x2',
  defaultTabs: ['office'],
  status: 'unreleased',

  component: NotesWidget,
} satisfies WidgetModule
