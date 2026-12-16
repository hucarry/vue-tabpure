import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const WeatherWidget = defineAsyncComponent(() => import('./WeatherWidget.vue'))

export default {
  id: 'component:weather',
  title: '天气预报',
  description: '实时天气预报、多尺寸磁贴及详细气象面板',
  icon: 'wb_sunny',
  category: 'life',
  network: 'required',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'experimental',

  component: WeatherWidget,
} satisfies WidgetModule
