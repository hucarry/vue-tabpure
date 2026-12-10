import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const WallpaperWidget = defineAsyncComponent(() => import('./WallpaperWidget.vue'))

export default {
  id: 'component:wallpaper',
  title: '壁纸库',
  description: '浏览、替换与收藏主页壁纸',
  icon: 'wallpaper',
  defaultSize: '2x2',
  defaultTabs: ['office'],
  dialogSize: 'xl',
  status: 'published',

  component: WallpaperWidget,
} satisfies WidgetModule
