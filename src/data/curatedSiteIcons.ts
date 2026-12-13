export interface CuratedSiteIcon {
  domains: string[]
  name: string
  backgroundColor: string
  iconUrl: string
  imageFit?: 'contain' | 'cover'
}

const simpleIcon = (slug: string, color = 'ffffff') =>
  `https://cdn.simpleicons.org/${slug}/${color}`

const lobeColorIcon = (slug: string) =>
  `https://unpkg.com/@lobehub/icons-static-svg@latest/icons/${slug}.svg`

const dashboardIcon = (slug: string) =>
  `https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/svg/${slug}.svg`

/**
 * 常用国内外站点精选图标配置表（基于 Simple Icons / Lobe Icons / Dashboard Icons 开源免费库）
 */
export const curatedSiteIcons: CuratedSiteIcon[] = [
  // AI 工具
  {
    domains: ['chatgpt.com', 'chat.openai.com', 'openai.com'],
    name: 'ChatGPT',
    backgroundColor: '#10a37f',
    iconUrl: simpleIcon('openai'),
  },
  {
    domains: ['deepseek.com', 'chat.deepseek.com'],
    name: 'DeepSeek',
    backgroundColor: '#ffffff',
    iconUrl: lobeColorIcon('deepseek-color'),
  },
  {
    domains: ['claude.ai', 'anthropic.com'],
    name: 'Claude',
    backgroundColor: '#d97757',
    iconUrl: simpleIcon('anthropic'),
  },
  {
    domains: ['kimi.moonshot.cn', 'kimi.ai', 'moonshot.cn'],
    name: 'Kimi',
    backgroundColor: '#111827',
    iconUrl: lobeColorIcon('kimi-color'),
  },
  {
    domains: ['gemini.google.com'],
    name: 'Gemini',
    backgroundColor: '#ffffff',
    iconUrl: lobeColorIcon('gemini-color'),
  },
  {
    domains: ['doubao.com'],
    name: '豆包',
    backgroundColor: '#ffffff',
    iconUrl: lobeColorIcon('doubao-color'),
  },
  {
    domains: ['tongyi.aliyun.com', 'qianwen.aliyun.com', 'qwen.ai'],
    name: '通义千问',
    backgroundColor: '#ffffff',
    iconUrl: lobeColorIcon('qwen-color'),
  },
  {
    domains: ['perplexity.ai'],
    name: 'Perplexity',
    backgroundColor: '#1f2937',
    iconUrl: simpleIcon('perplexity'),
  },
  {
    domains: ['huggingface.co'],
    name: 'Hugging Face',
    backgroundColor: '#ffd21e',
    iconUrl: simpleIcon('huggingface', '1f2937'),
  },

  // 开发与效率
  {
    domains: ['github.com'],
    name: 'GitHub',
    backgroundColor: '#181717',
    iconUrl: simpleIcon('github'),
  },
  {
    domains: ['gitlab.com'],
    name: 'GitLab',
    backgroundColor: '#fc6d26',
    iconUrl: simpleIcon('gitlab'),
  },
  {
    domains: ['gitee.com'],
    name: 'Gitee',
    backgroundColor: '#c71d23',
    iconUrl: simpleIcon('gitee'),
  },
  {
    domains: ['stackoverflow.com'],
    name: 'Stack Overflow',
    backgroundColor: '#f58025',
    iconUrl: simpleIcon('stackoverflow'),
  },
  {
    domains: ['npmjs.com'],
    name: 'npm',
    backgroundColor: '#cb3837',
    iconUrl: simpleIcon('npm'),
  },
  {
    domains: ['vuejs.org'],
    name: 'Vue.js',
    backgroundColor: '#4fc08d',
    iconUrl: simpleIcon('vuedotjs'),
  },
  {
    domains: ['notion.so', 'notion.site'],
    name: 'Notion',
    backgroundColor: '#111827',
    iconUrl: simpleIcon('notion'),
  },
  {
    domains: ['feishu.cn', 'larksuite.com'],
    name: '飞书',
    backgroundColor: '#ffffff',
    iconUrl: dashboardIcon('lark'),
  },
  {
    domains: ['yuque.com'],
    name: '语雀',
    backgroundColor: '#00b96b',
    iconUrl: simpleIcon('yuque'),
  },
  {
    domains: ['jianguoyun.com'],
    name: '坚果云',
    backgroundColor: '#3b82f6',
    iconUrl: simpleIcon('nextcloud'),
  },
  {
    domains: ['cloudflare.com', 'dash.cloudflare.com'],
    name: 'Cloudflare',
    backgroundColor: '#f38020',
    iconUrl: simpleIcon('cloudflare'),
  },
  {
    domains: ['vercel.com'],
    name: 'Vercel',
    backgroundColor: '#000000',
    iconUrl: simpleIcon('vercel'),
  },

  // 设计与图片
  {
    domains: ['figma.com'],
    name: 'Figma',
    backgroundColor: '#1e1e1e',
    iconUrl: dashboardIcon('figma'),
  },
  {
    domains: ['dribbble.com'],
    name: 'Dribbble',
    backgroundColor: '#ea4c89',
    iconUrl: simpleIcon('dribbble'),
  },
  {
    domains: ['behance.net'],
    name: 'Behance',
    backgroundColor: '#1769ff',
    iconUrl: simpleIcon('behance'),
  },
  {
    domains: ['pinterest.com'],
    name: 'Pinterest',
    backgroundColor: '#bd081c',
    iconUrl: simpleIcon('pinterest'),
  },
  {
    domains: ['unsplash.com'],
    name: 'Unsplash',
    backgroundColor: '#ffffff',
    iconUrl: simpleIcon('unsplash', '111827'),
  },
  {
    domains: ['canva.com', 'canva.cn'],
    name: 'Canva',
    backgroundColor: '#00c4cc',
    iconUrl: simpleIcon('canva'),
  },
  {
    domains: ['iconfont.cn'],
    name: 'Iconfont',
    backgroundColor: '#ffffff',
    iconUrl: simpleIcon('iconfont', '6b21a8'),
  },

  // 影音与娱乐
  {
    domains: ['bilibili.com'],
    name: '哔哩哔哩',
    backgroundColor: '#fb7299',
    iconUrl: simpleIcon('bilibili'),
  },
  {
    domains: ['youtube.com', 'youtu.be'],
    name: 'YouTube',
    backgroundColor: '#ffffff',
    iconUrl: dashboardIcon('youtube'),
  },
  {
    domains: ['douyin.com'],
    name: '抖音',
    backgroundColor: '#111827',
    iconUrl: simpleIcon('tiktok'),
  },
  {
    domains: ['netflix.com'],
    name: 'Netflix',
    backgroundColor: '#111827',
    iconUrl: dashboardIcon('netflix'),
  },
  {
    domains: ['music.163.com'],
    name: '网易云音乐',
    backgroundColor: '#d43c33',
    iconUrl: simpleIcon('neteasecloudmusic'),
  },
  {
    domains: ['y.qq.com'],
    name: 'QQ 音乐',
    backgroundColor: '#31c27c',
    iconUrl: simpleIcon('qq'),
  },
  {
    domains: ['spotify.com'],
    name: 'Spotify',
    backgroundColor: '#ffffff',
    iconUrl: dashboardIcon('spotify'),
  },
  {
    domains: ['twitch.tv'],
    name: 'Twitch',
    backgroundColor: '#ffffff',
    iconUrl: dashboardIcon('twitch'),
  },

  // 社交与资讯
  {
    domains: ['zhihu.com'],
    name: '知乎',
    backgroundColor: '#0066ff',
    iconUrl: simpleIcon('zhihu'),
  },
  {
    domains: ['weibo.com'],
    name: '微博',
    backgroundColor: '#e6162d',
    iconUrl: simpleIcon('sinaweibo'),
  },
  {
    domains: ['xiaohongshu.com'],
    name: '小红书',
    backgroundColor: '#ff2442',
    iconUrl: simpleIcon('xiaohongshu'),
  },
  {
    domains: ['x.com', 'twitter.com'],
    name: 'X',
    backgroundColor: '#000000',
    iconUrl: simpleIcon('x'),
  },
  {
    domains: ['reddit.com'],
    name: 'Reddit',
    backgroundColor: '#ffffff',
    iconUrl: dashboardIcon('reddit'),
  },
  {
    domains: ['discord.com'],
    name: 'Discord',
    backgroundColor: '#ffffff',
    iconUrl: dashboardIcon('discord'),
  },
  {
    domains: ['telegram.org', 'web.telegram.org'],
    name: 'Telegram',
    backgroundColor: '#ffffff',
    iconUrl: dashboardIcon('telegram'),
  },
  {
    domains: ['wx.qq.com', 'weixin.qq.com'],
    name: '微信',
    backgroundColor: '#ffffff',
    iconUrl: dashboardIcon('wechat'),
  },
  {
    domains: ['mail.qq.com'],
    name: 'QQ 邮箱',
    backgroundColor: '#12b7f5',
    iconUrl: simpleIcon('tencentqq'),
  },
  {
    domains: ['mail.google.com', 'gmail.com'],
    name: 'Gmail',
    backgroundColor: '#ffffff',
    iconUrl: dashboardIcon('gmail'),
  },

  // 购物与搜索
  {
    domains: ['taobao.com'],
    name: '淘宝',
    backgroundColor: '#ff5000',
    iconUrl: simpleIcon('taobao'),
  },
  {
    domains: ['jd.com'],
    name: '京东',
    backgroundColor: '#e1251b',
    iconUrl: simpleIcon('jd'),
  },
  {
    domains: ['amazon.com', 'amazon.cn'],
    name: 'Amazon',
    backgroundColor: '#232f3e',
    iconUrl: simpleIcon('amazon'),
  },
  {
    domains: ['google.com'],
    name: 'Google',
    backgroundColor: '#ffffff',
    iconUrl: dashboardIcon('google'),
  },
  {
    domains: ['baidu.com'],
    name: '百度',
    backgroundColor: '#ffffff',
    iconUrl: dashboardIcon('baidu'),
  },
]

export function findCuratedSiteIcon(hostname: string): CuratedSiteIcon | undefined {
  const cleanHost = hostname.trim().toLowerCase().replace(/^www\./, '')
  if (!cleanHost) return undefined

  return curatedSiteIcons.find((entry) =>
    entry.domains.some((domain) => {
      const normalized = domain.toLowerCase().replace(/^www\./, '')
      return cleanHost === normalized || cleanHost.endsWith(`.${normalized}`)
    }),
  )
}

/**
 * 根据简短关键词（如 "github"、"baidu"、"知乎"）匹配精选站点
 */
export function findCuratedSiteByKeyword(keyword: string): CuratedSiteIcon | undefined {
  const clean = keyword.trim().toLowerCase()
  if (!clean || clean.includes('.') || clean.includes('/') || clean.includes(':')) {
    return undefined
  }

  return curatedSiteIcons.find((entry) => {
    if (entry.name.toLowerCase() === clean) return true
    return entry.domains.some((domain) => {
      const firstLabel = domain.toLowerCase().replace(/^www\./, '').split('.')[0]
      return firstLabel === clean
    })
  })
}
