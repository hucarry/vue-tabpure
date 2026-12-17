import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const NetSpeedWidget = defineAsyncComponent(() => import('./NetSpeedWidget.vue'))

export default {
  id: 'component:netspeed',
  title: '网速及网络诊断',
  description: '实时监控与诊断网络状况，包含网速测量、节点延迟和网络检测',
  icon: 'speed',
  category: 'tools',
  network: 'required',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office'],
  status: 'experimental',

  component: NetSpeedWidget,
} satisfies WidgetModule
