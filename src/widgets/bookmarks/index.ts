import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const BookmarksWidget = defineAsyncComponent(() => import('./BookmarksWidget.vue'))

export default {
  id: 'component:bookmarks',
  title: '书签管理',
  description: '集中管理您的网页书签，并支持批量导入到桌面导航',
  icon: 'bookmark',
  defaultSize: '2x2',
  defaultTabs: ['office'],
  status: 'unreleased',

  component: BookmarksWidget,
} satisfies WidgetModule
