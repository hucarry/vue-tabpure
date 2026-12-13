import { createUniqueId } from '../../utils/id'
export const papers = {
  cream: ['奶油黄', '#fff0b8', '#503d13'],
  mint: ['薄荷绿', '#d3f4df', '#164934'],
  sky: ['天空蓝', '#d8eeff', '#174064'],
  rose: ['樱花粉', '#ffe0e7', '#702942'],
  lilac: ['淡紫色', '#eae1ff', '#49326d'],
  night: ['深色', '#243142', '#f5f7fb'],
  glass: ['玻璃', 'var(--app-surface)', 'var(--app-text-primary)'],
} as const
export type Paper = keyof typeof papers
export interface NoteEntry {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
  pinned: boolean
  color: Paper
  deletedAt?: number
}
export function timestamp(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}
export function migrateNotes(old: unknown): NoteEntry[] {
  if (!Array.isArray(old)) return []
  const seen = new Set<string>()
  return old.flatMap((item): NoteEntry[] => {
    if (typeof item?.content !== 'string' && typeof item?.title !== 'string') return []
    const id =
      typeof item.id === 'string' && item.id && !seen.has(item.id)
        ? item.id
        : createUniqueId('note')
    seen.add(id)
    const createdAt = typeof item.createdAt === 'string' ? item.createdAt : timestamp()
    return [
      {
        id,
        title: typeof item.title === 'string' ? item.title : '',
        content: typeof item.content === 'string' ? item.content : '',
        createdAt,
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : createdAt,
        pinned: Boolean(item.pinned),
        color: Object.prototype.hasOwnProperty.call(papers, item.color) ? item.color : 'cream',
        deletedAt: Number.isFinite(item.deletedAt) ? item.deletedAt : undefined,
      },
    ]
  })
}
