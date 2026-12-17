import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const GithubTrendingWidget = defineAsyncComponent(() => import('./GithubTrendingWidget.vue'))

export default {
  id: 'component:githubtrending',
  title: 'GitHub 热榜',
  description: '浏览近期热门开源项目，支持按编程语言筛选',
  icon: 'terminal',
  category: 'tools',
  network: 'optional',
  keywords: ['GitHub', '开源', '热榜', '代码', 'Trending'],
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  defaultSize: '2x2',
  defaultTabs: ['office'],
  status: 'published',

  component: GithubTrendingWidget,
} satisfies WidgetModule
