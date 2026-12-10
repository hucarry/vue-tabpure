import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const IpWidget = defineAsyncComponent(() => import('./IpWidget.vue'))

export default {
  id: 'component:ip',
  title: 'IP地址',
  description: '显示当前公网IP、地理位置、运营商及网络延迟诊断',
  icon: 'dns',
  defaultSize: '2x2',
  defaultTabs: ['office'],
  status: 'unreleased',

  component: IpWidget,
} satisfies WidgetModule
