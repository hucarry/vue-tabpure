import type { AppLink, NavItem, PlaceholderTab } from '../types/itab'

export const navItems: NavItem[] = [
  { id: 'search', icon: 'search' },
  { id: 'favorite', icon: 'favorite' },
  { id: 'office', icon: 'work' },
  { id: 'games', icon: 'sports_esports' },
  { id: 'shopping', icon: 'shopping_bag' },
  { id: 'code', icon: 'code' },
  { id: 'cloud', icon: 'cloud' },
  { id: 'school', icon: 'school' },
]

export const appLinks: AppLink[] = [
  {
    id: '720yun',
    label: '720云',
    image:
      'https://files.codelife.cc/icons/60b9ed8aae5a9ba4024b4218.png?x-oss-process=image/resize,limit_0,m_fill,w_100,h_100/quality,q_92/format,webp',
    imageBgColor: '#333333',
    imageFit: 'contain',
    className: 'icon-image',
  },
  { id: 'bilibili', label: 'Bilibili', iconText: 'B', className: 'icon-bilibili' },
  { id: 'resource', label: '小众资源', iconText: 'S', className: 'icon-resource' },
  { id: 'zhihu', label: '知乎', iconText: '知', className: 'icon-zhihu' },
  { id: 'weread', label: '微信读书', symbol: 'chat', className: 'icon-weread' },
  { id: 'shell', label: '果核剥壳', symbol: 'block', className: 'icon-shell' },
  { id: 'emoji', label: 'emoji合成', iconText: '😊', className: 'icon-emoji' },
  { id: 'game2048', label: '2048', iconText: '2048', className: 'icon-2048' },
  { id: 'movie', label: '此刻电影', iconText: '此', className: 'icon-movie' },
  { id: 'garden', label: '怡鹿后花园', iconText: '✺', className: 'icon-garden' },
  { id: 'cax', label: 'CAX服务站', symbol: 'cloud_queue', className: 'icon-cax' },
  { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
]

export const placeholders: PlaceholderTab[] = [
  {
    id: 'search',
    icon: 'travel_explore',
    title: '探索搜索',
    description: '这里可以设置定制的搜索源与资讯卡片',
  },
  {
    id: 'favorite',
    icon: 'star',
    title: '我的收藏',
    description: '快速访问你最喜欢的网站与链接',
  },
  {
    id: 'games',
    icon: 'sports_esports',
    title: '游戏娱乐',
    description: '汇集在线小游戏与相关娱乐资源',
  },
  {
    id: 'shopping',
    icon: 'shopping_bag',
    title: '购物清单',
    description: '管理常用商城、优惠信息和心愿单',
  },
  {
    id: 'code',
    icon: 'code',
    title: '开发工具',
    description: '把文档、代码平台与调试工具收在一处',
  },
  {
    id: 'cloud',
    icon: 'cloud',
    title: '云端空间',
    description: '访问网盘、部署面板和同步服务',
  },
  {
    id: 'school',
    icon: 'school',
    title: '学习资料',
    description: '整理课程、笔记与知识库入口',
  },
]
