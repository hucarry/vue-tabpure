import { appLinksByTab } from '../../data/itab'
import { websiteUrls } from '../../data/websites'
export interface RecommendedWebsite {
  name: string
  desc: string
  url: string
  iconText?: string
  symbol?: string
  category: string
}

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
      name: '抖音',
      desc: '抖音-记录美好生活',
      url: websiteUrls.douyin,
      iconText: '音',
      category: '热门',
    },
    {
      name: '哔哩哔哩',
      desc: 'bilibili是国内知名的视频弹幕网站',
      url: websiteUrls.bilibili,
      iconText: 'B',
      category: '热门',
    },
    {
      name: '腾讯视频',
      desc: '腾讯视频致力于打造中国领先的在线视频媒体平台',
      url: websiteUrls.tencentVideo,
      iconText: '腾',
      category: '热门',
    },
    {
      name: 'DeepSeek',
      desc: '智能 AI 助手，解答疑问与创作支持',
      url: websiteUrls.deepseek,
      iconText: 'D',
      category: '热门',
    },
    {
      name: 'YouTube',
      desc: 'YouTube',
      url: websiteUrls.youtube,
      iconText: 'Y',
      category: '热门',
    },
  ],
  AI: [
    {
      name: 'ChatGPT',
      desc: 'OpenAI 旗下自然语言处理工具',
      url: websiteUrls.chatgpt,
      symbol: 'smart_toy',
      category: 'AI',
    },
    {
      name: 'DeepSeek',
      desc: '探索未知的 AI 智能助手',
      url: websiteUrls.deepseek,
      iconText: 'D',
      category: 'AI',
    },
    {
      name: 'Claude',
      desc: 'Anthropic 开发的下一代 AI 助手',
      url: websiteUrls.claude,
      iconText: 'C',
      category: 'AI',
    },
    {
      name: 'Kimi',
      desc: '支持超长文本的智能助手',
      url: websiteUrls.kimi,
      iconText: 'K',
      category: 'AI',
    },
  ],
}

const known = new Set(
  Object.values(predefinedWebsites)
    .flat()
    .map((w) => w.url),
)
const extra: RecommendedWebsite[] = []
for (const link of Object.values(appLinksByTab).flat()) {
  if (!link.url || known.has(link.url)) continue
  known.add(link.url)
  extra.push({
    name: link.label,
    url: link.url,
    desc: new URL(link.url).hostname,
    category: '常用',
    iconText: link.iconText,
    symbol: link.symbol,
  })
}
predefinedWebsites['常用'] = extra
export const websiteCategories = Object.keys(predefinedWebsites)
