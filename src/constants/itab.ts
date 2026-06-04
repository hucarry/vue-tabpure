import type { Layout } from 'grid-layout-plus'
import type { LayoutSize, TabId } from '../types/itab'

export const tabDisplayNames: Record<TabId, string> = {
  search: '搜索探索',
  favorite: '我的收藏',
  office: '主页办公',
  games: '游戏娱乐',
  shopping: '购物清单',
  code: '开发工具',
  cloud: '云端空间',
  school: '学习资料',
}

export const layoutSizeMap: Record<LayoutSize, Pick<Layout[number], 'w' | 'h'>> = {
  '1x1': { w: 1, h: 1 },
  '1x2': { w: 2, h: 1 },
  '2x1': { w: 1, h: 2 },
  '2x2': { w: 2, h: 2 },
  '2x4': { w: 4, h: 2 },
}
