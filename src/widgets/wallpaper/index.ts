import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const WallpaperWidget = defineAsyncComponent(() => import('./WallpaperWidget.vue'))

export default {
  id: 'component:wallpaper',
  title: '壁纸库',
  description: '浏览、替换与收藏主页壁纸',
  icon: 'wallpaper',
  category: 'life',
  network: 'optional',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office'],
  dialogSize: 'xl',
  status: 'published',

  component: WallpaperWidget,
} satisfies WidgetModule
