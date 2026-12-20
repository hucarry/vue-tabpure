import { computed, ref, onScopeDispose } from 'vue'
import { useEventListener } from '@vueuse/core'
import { useWidgetStorageState } from '../../../composables/useWidgetStorage'
import { createUniqueId } from '../../../utils/id'
import type { TodoItem, Priority } from '../types'
import { todoStorageSchema } from '../storageSchema'

export const filters = {
  all: '全部',
  today: '今日',
  soon: '即将到期',
  late: '已逾期',
  done: '已完成',
}
export type TodoFilter = keyof typeof filters
export function localInput(time?: number) {
  if (time === undefined) return ''
  const date = new Date(time)
  return new Date(time - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
function bounds(now: number) {
  const date = new Date(now)
  const start = date.setHours(0, 0, 0, 0)
  const tomorrow = date.setDate(date.getDate() + 1)
  const end = date.setDate(date.getDate() + 6)
  return { start, tomorrow, end }
}
export function matches(item: TodoItem, filter: TodoFilter, now: number) {
  const { start, tomorrow, end } = bounds(now)
  switch (filter) {
    case 'all':
      return true
    case 'done':
      return item.completed
    case 'late':
      return !item.completed && item.dueAt !== undefined && item.dueAt < now
    case 'soon':
      return !item.completed && item.dueAt !== undefined && item.dueAt >= now && item.dueAt < end
    case 'today': {
      const time = item.completed ? item.completedAt : (item.dueAt ?? item.createdAt)
      return time !== undefined && time >= start && time < tomorrow
    }
  }
}
export function useTodoEngine(widgetId?: string, preview = false) {
  const {
    data: tasks,
    status,
    flush,
  } = useWidgetStorageState<TodoItem[]>('itab-todo-list', [], {
    widgetId,
    preview,
    syncTabs: true,
    schema: todoStorageSchema,
  })
  const now = ref(Date.now())
  const refresh = () => {
    now.value = Date.now()
  }
  if (!preview) {
    const timer = window.setInterval(refresh, 30000)
    onScopeDispose(() => window.clearInterval(timer))
    useEventListener(document, 'visibilitychange', refresh)
  }
  const pending = computed(() => tasks.value.filter((t) => !t.completed))
  const today = computed(() => tasks.value.filter((t) => matches(t, 'today', now.value)))
  const doneToday = computed(() => today.value.filter((t) => t.completed).length)
  const removed = ref<TodoItem[]>([])
  function commit(list: TodoItem[]) {
    tasks.value = list.map((item, order) => ({ ...item, order }))
  }
  function save(text: string, priority: Priority = 'medium', dueAt?: number, id?: string) {
    refresh()
    text = text.trim()
    if (!text || (dueAt !== undefined && !Number.isFinite(dueAt))) return false
    if (id) {
      const item = tasks.value.find((t) => t.id === id)
      if (!item) return false
      tasks.value = tasks.value.map((t) =>
        t.id === id ? { ...t, text, priority, dueAt, updatedAt: now.value } : t,
      )
    } else
      commit([
        {
          id: createUniqueId('todo'),
          text,
          priority,
          dueAt,
          completed: false,
          order: 0,
          createdAt: now.value,
          updatedAt: now.value,
        },
        ...tasks.value,
      ])
    return true
  }
  function toggle(id: string) {
    refresh()
    tasks.value = tasks.value.map((t) =>
      t.id === id
        ? {
            ...t,
            completed: !t.completed,
            completedAt: t.completed ? undefined : now.value,
            updatedAt: now.value,
          }
        : t,
    )
  }
  function remove(id?: string) {
    const matches = tasks.value.filter((t) => (id ? t.id === id : t.completed))
    if (!matches.length) return
    removed.value = matches
    commit(tasks.value.filter((t) => !matches.includes(t)))
  }
  function undo() {
    const list = [...tasks.value]
    for (const task of removed.value)
      if (!list.some((t) => t.id === task.id)) list.splice(task.order, 0, task)
    commit(list)
    removed.value = []
  }
  function move(id: string, target: string) {
    const list = [...tasks.value]
    const from = list.findIndex((t) => t.id === id)
    const to = list.findIndex((t) => t.id === target)
    if (from < 0 || to < 0 || from === to) return
    list.splice(to, 0, ...list.splice(from, 1))
    commit(list)
  }
  return {
    tasks,
    now,
    pending,
    today,
    doneToday,
    removed,
    status,
    flush,
    save,
    toggle,
    move,
    remove,
    undo,
  }
}
export type TodoEngine = ReturnType<typeof useTodoEngine>
