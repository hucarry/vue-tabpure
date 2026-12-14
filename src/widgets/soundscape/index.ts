import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const SoundscapeWidget = defineAsyncComponent(() => import('./SoundscapeWidget.vue'))

export default {
  id: 'component:soundscape',
  title: '白噪音空间',
  description:
    '高品质 Web Audio 合成白噪音（雨声、海浪、篝火），支持独立音量微调、自然音效混合与睡眠定时。',
  icon: 'waves',
  category: 'relaxation',
  network: 'optional',
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  status: 'unreleased',

  component: SoundscapeWidget,
} satisfies WidgetModule
