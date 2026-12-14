import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const MusicWidget = defineAsyncComponent(() => import('./MusicWidget.vue'))

export default {
  id: 'component:music',
  title: '音乐播放器',
  description: '精致的音乐卡片，支持黑胶唱片旋转、播放控制与歌词同步',
  icon: 'music_note',
  category: 'relaxation',
  network: 'required',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office'],
  status: 'unreleased',

  component: MusicWidget,
} satisfies WidgetModule
