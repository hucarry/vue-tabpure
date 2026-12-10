export type WallpaperCategory = 'solid' | 'official' | 'bing' | 'custom' | 'favorites'

export type SolidHue = 'all' | 'pink' | 'purple' | 'blue' | 'green' | 'neutral'

export type OfficialTag =
  | 'all'
  | 'nature'
  | 'anime'
  | 'art'
  | 'architecture'
  | 'life'
  | 'texture'
  | 'people'
  | 'other'

export interface WallpaperItem {
  id: string
  url: string
  thumbUrl?: string
  title: string
  author: string
  authorUrl?: string
  downloadUrl?: string
  source: 'solid' | 'official' | 'bing' | 'custom'
  copyright?: string
  hue?: Exclude<SolidHue, 'all'>
  tag?: Exclude<OfficialTag, 'all'>
  hotScore?: number
}

export const officialTagFilters: readonly { id: OfficialTag; label: string; icon: string }[] = [
  { id: 'all', label: '全部', icon: 'grid_view' },
  { id: 'nature', label: '自然', icon: 'eco' },
  { id: 'anime', label: '动漫', icon: 'auto_awesome' },
  { id: 'art', label: '艺术', icon: 'brush' },
  { id: 'architecture', label: '建筑', icon: 'apartment' },
  { id: 'life', label: '生命', icon: 'pets' },
  { id: 'texture', label: '纹理', icon: 'texture' },
  { id: 'people', label: '人物', icon: 'person_outline' },
  { id: 'other', label: '其他', icon: 'more_horiz' },
]

export const customSolidColors: readonly string[] = [
  '#ffffff',
  '#3b82f6',
  '#0891b2',
  '#3730a3',
  '#7e22ce',
  '#047857',
  '#16a34a',
  '#84cc16',
  '#eab308',
  '#dc2626',
  '#7c2d12',
  '#475569',
]

export const solidHueFilters: readonly { id: SolidHue; label: string; swatch: string }[] = [
  { id: 'all', label: '全部', swatch: 'conic-gradient(#ef4444, #eab308, #22c55e, #3b82f6, #a855f7, #ef4444)' },
  { id: 'pink', label: '粉色系', swatch: '#f9a8d4' },
  { id: 'purple', label: '紫色系', swatch: '#8b5cf6' },
  { id: 'blue', label: '蓝色系', swatch: '#38bdf8' },
  { id: 'green', label: '绿色系', swatch: '#86efac' },
  { id: 'neutral', label: '浅灰系', swatch: '#e2e8f0' },
]

export const solidWallpapers: readonly WallpaperItem[] = [
  {
    id: 'solid:lilac-haze',
    url: 'linear-gradient(180deg, #f5b7e8 0%, #9b7ed9 100%)',
    title: '丁香薄雾',
    author: '纯色渐变',
    source: 'solid',
    hue: 'purple',
  },
  {
    id: 'solid:peach-blossom',
    url: 'linear-gradient(180deg, #ffc3e1 0%, #ff8a8a 100%)',
    title: '蜜桃绯红',
    author: '纯色渐变',
    source: 'solid',
    hue: 'pink',
  },
  {
    id: 'solid:periwinkle-dream',
    url: 'linear-gradient(180deg, #a7c0f7 0%, #f5b8e8 100%)',
    title: '长春花梦境',
    author: '纯色渐变',
    source: 'solid',
    hue: 'purple',
  },
  {
    id: 'solid:sakura-silk',
    url: 'linear-gradient(180deg, #f3e7f3 0%, #fbc2eb 100%)',
    title: '樱粉轻纱',
    author: '纯色渐变',
    source: 'solid',
    hue: 'pink',
  },
  {
    id: 'solid:sky-breeze',
    url: 'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
    title: '晴空微风',
    author: '纯色渐变',
    source: 'solid',
    hue: 'blue',
  },
  {
    id: 'solid:lime-meadow',
    url: 'linear-gradient(135deg, #d4fc79 0%, #96e6a1 100%)',
    title: '青柠草地',
    author: '纯色渐变',
    source: 'solid',
    hue: 'green',
  },
  {
    id: 'solid:mint-lagoon',
    url: 'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)',
    title: '薄荷泻湖',
    author: '纯色渐变',
    source: 'solid',
    hue: 'green',
  },
  {
    id: 'solid:silver-mist',
    url: 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)',
    title: '银灰晨雾',
    author: '纯色渐变',
    source: 'solid',
    hue: 'neutral',
  },
  {
    id: 'solid:sunset-iris',
    url: 'linear-gradient(135deg, #9face6 0%, #e67e85 100%)',
    title: '暮色鸢尾',
    author: '纯色渐变',
    source: 'solid',
    hue: 'pink',
  },
  {
    id: 'solid:soft-violet',
    url: 'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)',
    title: '柔雾紫蓝',
    author: '纯色渐变',
    source: 'solid',
    hue: 'purple',
  },
  {
    id: 'solid:flamingo-pop',
    url: 'linear-gradient(135deg, #f071d8 0%, #ff5f6d 100%)',
    title: '火烈鸟粉',
    author: '纯色渐变',
    source: 'solid',
    hue: 'pink',
  },
  {
    id: 'solid:pure-pearl',
    url: 'linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%)',
    title: '珍珠素白',
    author: '纯色渐变',
    source: 'solid',
    hue: 'neutral',
  },
  {
    id: 'solid:electric-cyan',
    url: 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)',
    title: '电光青蓝',
    author: '纯色渐变',
    source: 'solid',
    hue: 'blue',
  },
  {
    id: 'solid:emerald-wave',
    url: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    title: '翡翠浪潮',
    author: '纯色渐变',
    source: 'solid',
    hue: 'green',
  },
  {
    id: 'solid:deep-aurora',
    url: 'linear-gradient(180deg, #1e1b4b 0%, #0f766e 100%)',
    title: '深海极光',
    author: '纯色渐变',
    source: 'solid',
    hue: 'blue',
  },
  {
    id: 'solid:rose-frost',
    url: 'linear-gradient(180deg, #fde2e4 0%, #cfe8ef 100%)',
    title: '蔷薇霜雪',
    author: '纯色渐变',
    source: 'solid',
    hue: 'neutral',
  },
] as const
