import { websiteUrl } from './websites'
import type { AppLink, NavItem, PlaceholderTab, TabId } from '../types/itab'

export const navItems: NavItem[] = [
  { id: 'office', icon: 'home', label: '主页' },
  { id: 'code', icon: 'build', label: '职业' },
  { id: 'games', icon: 'sports_esports', label: '摸鱼' },
  { id: 'favorite', icon: 'thumb_up', label: '产品' },
  { id: 'search', icon: 'code', label: '程序员' },
  { id: 'school', icon: 'favorite', label: '开发' },
  { id: 'cloud', icon: 'download', label: '下载' },
  { id: 'shopping', icon: 'school', label: '学习' },
]

export const appLinksByTab: Record<TabId, AppLink[]> = {
  office: [
    { id: 'bilibili', label: 'Bilibili', iconText: 'B', className: 'icon-bilibili' },
    { id: 'resource', label: '小众软件', iconText: 'S', className: 'icon-resource' },
    { id: 'zhihu', label: '知乎', iconText: '知', className: 'icon-zhihu' },
    { id: 'weread', label: '微信读书', symbol: 'chat', className: 'icon-weread' },
    { id: 'shell', label: '果核剥壳', symbol: 'block', className: 'icon-shell' },
    { id: 'emoji', label: 'emoji合成', iconText: '😊', className: 'icon-emoji' },
    { id: 'game2048', label: '2048', iconText: '2048', className: 'icon-2048' },
    { id: 'movie', label: '此刻电影', iconText: '此', className: 'icon-movie' },
    { id: 'garden', label: '恰鹿后花园', iconText: '✺', className: 'icon-garden' },
    { id: 'cax', label: 'CAX服务站', symbol: 'cloud_queue', className: 'icon-cax' },
    { id: 'baidu', label: '百度', iconText: '度', className: 'icon-zhihu' },
    { id: 'google', label: 'Google', symbol: 'search', className: 'icon-weread' },
    { id: 'github', label: 'GitHub', iconText: 'Git', className: 'icon-movie' },
    { id: 'steam', label: 'Steam', symbol: 'sports_esports', className: 'icon-movie' },
    { id: 'taobao', label: '淘宝', iconText: '淘', className: 'icon-shell' },
    { id: 'jd', label: '京东', iconText: '东', className: 'icon-bilibili' },
    { id: 'weibo', label: '微博', iconText: '博', className: 'icon-bilibili' },
    { id: 'douban', label: '豆瓣', iconText: '豆', className: 'icon-garden' },
    { id: 'xiaohongshu', label: '小红书', iconText: '书', className: 'icon-bilibili' },
    { id: 'douyin', label: '抖音', iconText: '音', className: 'icon-movie' },
    { id: 'qqmusic', label: 'QQ音乐', symbol: 'music_note', className: 'icon-weread' },
    { id: 'netease_music', label: '网易云音乐', symbol: 'music_video', className: 'icon-bilibili' },
    { id: 'juejin', label: '稀土掘金', iconText: '金', className: 'icon-resource' },
    { id: 'v2ex', label: 'V2EX', iconText: 'V2', className: 'icon-movie' },
    { id: 'npm', label: 'NPM', iconText: 'NPM', className: 'icon-shell' },
    { id: 'mdn', label: 'MDN Web Docs', iconText: 'MDN', className: 'icon-resource' },
    { id: 'stackoverflow', label: 'StackOverflow', iconText: 'SO', className: 'icon-shell' },
    { id: 'chatgpt', label: 'ChatGPT', symbol: 'smart_toy', className: 'icon-garden' },
    { id: 'deepl', label: 'DeepL翻译', symbol: 'translate', className: 'icon-zhihu' },
    { id: 'wikicn', label: '维基百科', symbol: 'school', className: 'icon-resource' },
    { id: 'aliyun', label: '阿里云', symbol: 'cloud_queue', className: 'icon-cax' },
    { id: 'tencent_cloud', label: '腾讯云', symbol: 'cloud', className: 'icon-weread' },
    { id: 'gitee', label: 'Gitee', iconText: '码', className: 'icon-shell' },
    { id: 'canva', label: 'Canva设计', symbol: 'palette', className: 'icon-garden' },
    { id: 'figma', label: 'Figma', symbol: 'draw', className: 'icon-movie' },
    { id: 'notion', label: 'Notion', symbol: 'edit_note', className: 'icon-resource' },
    { id: 'feishu', label: '飞书', symbol: 'chat_bubble', className: 'icon-weread' },
    { id: 'dingtalk', label: '钉钉', symbol: 'work', className: 'icon-zhihu' },
    { id: 'wangeditor', label: 'wangEditor', iconText: 'Ed', className: 'icon-shell' },
    { id: 'iconfont', label: 'Iconfont', symbol: 'face', className: 'icon-garden' },
    { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
  ],
  search: [
    { id: 'google', label: 'Google', symbol: 'search', className: 'icon-weread' },
    { id: 'baidu', label: '百度', iconText: '度', className: 'icon-zhihu' },
    { id: 'bing', label: 'Bing', symbol: 'travel_explore', className: 'icon-resource' },
    { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
  ],
  favorite: [
    { id: 'github', label: 'GitHub', iconText: 'Git', className: 'icon-movie' },
    { id: 'bilibili', label: 'Bilibili', iconText: 'B', className: 'icon-bilibili' },
    { id: 'zhihu', label: '知乎', iconText: '知', className: 'icon-zhihu' },
    { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
  ],
  games: [
    { id: 'game2048', label: '2048', iconText: '2048', className: 'icon-2048' },
    { id: 'steam', label: 'Steam', symbol: 'sports_esports', className: 'icon-movie' },
    { id: 'minecraft', label: 'Minecraft', iconText: 'MC', className: 'icon-shell' },
    { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
  ],
  shopping: [
    { id: 'taobao', label: '淘宝', iconText: '淘', className: 'icon-shell' },
    { id: 'jd', label: '京东', iconText: '东', className: 'icon-bilibili' },
    { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
  ],
  code: [
    { id: 'github', label: 'GitHub', iconText: 'Git', className: 'icon-movie' },
    { id: 'vscode', label: 'VS Code', symbol: 'code', className: 'icon-weread' },
    { id: 'stackoverflow', label: 'StackOverflow', iconText: 'SO', className: 'icon-shell' },
    { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
  ],
  cloud: [
    { id: 'baiduyun', label: '百度网盘', symbol: 'cloud', className: 'icon-weread' },
    { id: 'aliyundrive', label: '阿里云盘', symbol: 'cloud_queue', className: 'icon-cax' },
    { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
  ],
  school: [
    { id: 'wikipedia', label: '维基百科', symbol: 'school', className: 'icon-resource' },
    { id: 'deepl', label: 'DeepL', iconText: '译', className: 'icon-zhihu' },
    { id: 'add', label: '添加图标', symbol: 'add', className: 'icon-add', isAdd: true },
  ],
}

for (const links of Object.values(appLinksByTab)) {
  for (const link of links) if (!link.isAdd) link.url = websiteUrl(link)
}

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
