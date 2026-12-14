import iconMapRaw from './iconMap.json'

export interface CuratedSiteIcon {
  domains: string[]
  name: string
  backgroundColor: string
  iconUrl: string
  imageFit?: 'contain' | 'cover'
}

interface RawIconMapEntry {
  icon: string
  color: string
  name: string
}

const iconMap = iconMapRaw as Record<string, RawIconMapEntry>

/**
 * 本地精选站点图标库（基于 public/icons/*.svg 与 iconMap.json，共 522 个站点映射）
 */
export const curatedSiteIcons: CuratedSiteIcon[] = Object.entries(iconMap).map(
  ([domain, entry]) => ({
    domains: [domain],
    name: entry.name,
    backgroundColor: entry.color || '#ffffff',
    iconUrl: entry.icon.startsWith('/') ? `.${entry.icon}` : entry.icon,
  }),
)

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
