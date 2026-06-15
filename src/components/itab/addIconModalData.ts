export interface RecommendedWebsite {
  name: string
  desc: string
  url: string
  iconText?: string
  symbol?: string
  category: string
}

export const websiteCategories = [
  '浏览器',
  'AI',
  '热门',
  '应用',
  '新闻',
  '影音',
  '科技',
  '图片',
  '效率',
  '学习',
  '游戏',
  '购物',
  '社交',
  '阅读',
  '出行',
  '金融',
  '其他',
]

export const iconColors = [
  '#3b82f6',
  '#eab308',
  '#ef4444',
  '#78350f',
  '#22c55e',
  '#1e3a8a',
  '#d97706',
  '#450a0a',
  '#dc2626',
  '#09333f',
  '#86efac',
  'linear-gradient(135deg, #1e293b, #0f172a)',
  'linear-gradient(135deg, #f43f5e, #10b981)',
]

export const predefinedWebsites: Record<string, RecommendedWebsite[]> = {
  热门: [
    {
      name: '添加图标',
      desc: '添加到桌面后，可以通过此图标快速打开添加图标功能',
      url: '',
      symbol: 'add',
      category: '热门',
    },
    {
      name: '书签',
      desc: '快速打开浏览器书签管理',
      url: 'chrome://bookmarks/',
      symbol: 'bookmarks',
      category: '热门',
    },
    {
      name: '组件商城',
      desc: '添加至桌面后，快速打开iTab组件商店',
      url: '',
      symbol: 'storefront',
      category: '热门',
    },
    {
      name: '历史记录',
      desc: '快速打开浏览器历史记录',
      url: 'chrome://history/',
      symbol: 'history',
      category: '热门',
    },
    {
      name: '下载管理',
      desc: '快速打开浏览器的下载管理',
      url: 'chrome://downloads/',
      symbol: 'download',
      category: '热门',
    },
    {
      name: '设置',
      desc: 'iTab设置，iTab设置的快捷访问图标',
      url: '',
      symbol: 'settings',
      category: '热门',
    },
    {
      name: '扩展管理',
      desc: '浏览器扩展中心',
      url: 'chrome://extensions/',
      symbol: 'extension',
      category: '热门',
    },
    {
      name: '抖音',
      desc: '抖音-记录美好生活',
      url: 'https://www.douyin.com/',
      iconText: '音',
      category: '热门',
    },
    {
      name: '哔哩哔哩',
      desc: 'bilibili是国内知名的视频弹幕网站',
      url: 'https://www.bilibili.com/',
      iconText: 'B',
      category: '热门',
    },
    {
      name: '腾讯视频',
      desc: '腾讯视频致力于打造中国领先的在线视频媒体平台',
      url: 'https://v.qq.com/',
      iconText: '腾',
      category: '热门',
    },
    {
      name: 'DeepSeek',
      desc: '智能 AI 助手，解答疑问与创作支持',
      url: 'https://chat.deepseek.com/',
      iconText: 'D',
      category: '热门',
    },
    {
      name: 'YouTube',
      desc: 'YouTube',
      url: 'https://www.youtube.com/',
      iconText: 'Y',
      category: '热门',
    },
  ],
  AI: [
    {
      name: 'ChatGPT',
      desc: 'OpenAI 旗下自然语言处理工具',
      url: 'https://chatgpt.com/',
      symbol: 'smart_toy',
      category: 'AI',
    },
    {
      name: 'DeepSeek',
      desc: '探索未知的 AI 智能助手',
      url: 'https://chat.deepseek.com/',
      iconText: 'D',
      category: 'AI',
    },
    {
      name: 'Claude',
      desc: 'Anthropic 开发的下一代 AI 助手',
      url: 'https://claude.ai/',
      iconText: 'C',
      category: 'AI',
    },
    {
      name: 'Kimi',
      desc: '支持超长文本的智能助手',
      url: 'https://kimi.moonshot.cn/',
      iconText: 'K',
      category: 'AI',
    },
  ],
}
