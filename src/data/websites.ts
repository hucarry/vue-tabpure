import type { AppLink } from '../types/itab'
import { findCuratedSiteIcon } from './curatedSiteIcons'

export const websiteUrls = {
  resource: 'https://www.appinn.com/',
  shell: 'https://www.ghxi.com/',
  emoji: 'https://emojikitchen.dev/',
  game2048: 'https://play2048.co/',
  movie: 'https://www.cikeee.com/',
  garden: 'https://hou.qialu999.com/',
  cax: 'https://www.caxfwz.com/',
  wangeditor: 'https://www.wangeditor.com/',
  aliyundrive: 'https://www.alipan.com/',
  deepseek: 'https://chat.deepseek.com/',
  youtube: 'https://www.youtube.com/',
  tencentVideo: 'https://v.qq.com/',
  claude: 'https://claude.ai/',
  kimi: 'https://kimi.moonshot.cn/',
  aliyun: 'https://www.aliyun.com/',
  baidu: 'https://www.baidu.com/',
  baiduyun: 'https://pan.baidu.com/',
  bilibili: 'https://www.bilibili.com/',
  bing: 'https://www.bing.com/',
  canva: 'https://www.canva.com/',
  chatgpt: 'https://chatgpt.com/',
  deepl: 'https://www.deepl.com/translator',
  dingtalk: 'https://www.dingtalk.com/',
  douban: 'https://www.douban.com/',
  douyin: 'https://www.douyin.com/',
  feishu: 'https://www.feishu.cn/',
  figma: 'https://www.figma.com/',
  gitee: 'https://gitee.com/',
  github: 'https://github.com/',
  google: 'https://www.google.com/',
  iconfont: 'https://www.iconfont.cn/',
  jd: 'https://www.jd.com/',
  juejin: 'https://juejin.cn/',
  mdn: 'https://developer.mozilla.org/',
  minecraft: 'https://www.minecraft.net/',
  netease_music: 'https://music.163.com/',
  notion: 'https://www.notion.so/',
  npm: 'https://www.npmjs.com/',
  qqmusic: 'https://y.qq.com/',
  stackoverflow: 'https://stackoverflow.com/',
  steam: 'https://store.steampowered.com/',
  taobao: 'https://www.taobao.com/',
  tencent_cloud: 'https://cloud.tencent.com/',
  v2ex: 'https://www.v2ex.com/',
  vscode: 'https://code.visualstudio.com/',
  weibo: 'https://weibo.com/',
  weread: 'https://weread.qq.com/',
  wikipedia: 'https://www.wikipedia.org/',
  wikicn: 'https://zh.wikipedia.org/',
  xiaohongshu: 'https://www.xiaohongshu.com/',
  zhihu: 'https://www.zhihu.com/',
}

export function websiteUrl(link: Pick<AppLink, 'id' | 'url' | 'children'>) {
  if (link.children) return undefined
  return (
    link.url ||
    (Object.prototype.hasOwnProperty.call(websiteUrls, link.id)
      ? websiteUrls[link.id as keyof typeof websiteUrls]
      : undefined)
  )
}

export function brandImage(url: string) {
  let host: string
  try {
    host = new URL(url).hostname
  } catch {
    return {}
  }
  const brand = findCuratedSiteIcon(host)
  return brand
    ? {
        image: brand.iconUrl,
        imageBgColor: brand.backgroundColor,
        imageFit: brand.imageFit ?? ('contain' as const),
      }
    : {}
}
