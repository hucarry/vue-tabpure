import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const WeatherWidget = defineAsyncComponent(() => import('./WeatherWidget.vue'))

export default {
  id: 'component:weather',
  title: '天气预报',
  description: '实时天气预报、多尺寸磁贴及详细气象面板',
  icon: 'wb_sunny',
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'unreleased',

  component: WeatherWidget,
} satisfies WidgetModule
