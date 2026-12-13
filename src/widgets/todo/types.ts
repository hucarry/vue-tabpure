import { createUniqueId } from '../../utils/id'
export const priorityLabels = { high: '高', medium: '中', low: '低' }
export type Priority = keyof typeof priorityLabels
export interface TodoItem {
  id: string
  text: string
  completed: boolean
  priority: Priority
  dueAt?: number
  order: number
  createdAt: number
  updatedAt: number
  completedAt?: number
}
export function migrateTodos(old: unknown): TodoItem[] {
  if (!Array.isArray(old)) return []
  const seen = new Set<string>()
  return old
    .flatMap((item, index): TodoItem[] => {
      if (typeof item?.text !== 'string' || !item.text.trim()) return []
      const id =
        typeof item.id === 'string' && item.id && !seen.has(item.id)
          ? item.id
          : createUniqueId('todo')
      seen.add(id)
      const createdAt = Number.isFinite(item.createdAt) ? item.createdAt : Date.now()
      return [
        {
          id,
          text: item.text,
          completed: item.completed === true,
          priority: ['low', 'medium', 'high'].includes(item.priority) ? item.priority : 'medium',
          createdAt,
          updatedAt: Number.isFinite(item.updatedAt) ? item.updatedAt : createdAt,
          order: Number.isFinite(item.order) ? item.order : index,
          dueAt:
            Number.isFinite(item.dueAt) && Math.abs(item.dueAt) < 8640000000000000
              ? item.dueAt
              : undefined,
          completedAt:
            item.completed && Number.isFinite(item.completedAt) ? item.completedAt : undefined,
        },
      ]
    })
    .sort((a, b) => a.order - b.order)
}
