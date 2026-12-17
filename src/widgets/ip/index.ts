import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const IpWidget = defineAsyncComponent(() => import('./IpWidget.vue'))

export default {
  id: 'component:ip',
  title: 'IP地址查询',
  description: '显示当前公网IP、支持任意IP归属地查询与网络延迟诊断',
  icon: 'dns',
  category: 'tools',
  network: 'required',
  keywords: ['IP', '公网IP', '归属地', '查询', '网络', '延迟'],
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office'],
  status: 'published',

  component: IpWidget,
} satisfies WidgetModule
