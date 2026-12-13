import 'fake-indexeddb/auto'
import { effectScope } from 'vue'
import { expect, it, vi } from 'vitest'
import { useNotesEngine } from '../widgets/notes/composables/useNotesEngine'
import { useTodoEngine } from '../widgets/todo/composables/useTodoEngine'
import { getWidgetIndexedDbValue } from '../utils/widgetIndexedDb'
import type { NoteEntry } from '../widgets/notes/types'

it('keeps both versions of a note edited before either page receives a change event', async () => {
  const scope = effectScope()
  try {
    const a = scope.run(() => useNotesEngine('race'))!
    await vi.waitFor(() => expect(a.loading.value).toBe(false))
    a.add()
    await a.flush()
    const b = scope.run(() => useNotesEngine('race'))!
    await vi.waitFor(() => expect(b.loading.value).toBe(false))
    a.update(a.active.value!, { content: 'first' })
    b.update(b.active.value!, { content: 'second' })
    await Promise.all([a.flush(), b.flush()])
    const rows = await getWidgetIndexedDbValue<NoteEntry[]>('itab-notes-race')
    expect(rows?.map((n) => n.content).sort()).toEqual(['first', 'second'])
    expect(new Set(rows?.map((n) => n.id)).size).toBe(2)
  } finally {
    scope.stop()
  }
})
it('merges tasks added in stale pages', () => {
  const scope = effectScope()
  try {
    const a = scope.run(() => useTodoEngine('race'))!,
      b = scope.run(() => useTodoEngine('race'))!
    a.save('first')
    b.save('second')
    expect(b.tasks.value.map((x) => x.text).sort()).toEqual(['first', 'second'])
  } finally {
    scope.stop()
  }
})

it('retries a failed save against the latest stored tasks', async () => {
  const scope = effectScope()
  try {
    const a = scope.run(() => useTodoEngine('retry'))!
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('quota')
    })
    a.save('mine')
    spy.mockRestore()
    localStorage.setItem(
      'itab-todo-list-retry',
      JSON.stringify([{ id: 'other', text: 'theirs', order: 0 }]),
    )
    const { retrySaving } = await import('../utils/storageAdapter')
    retrySaving()
    expect(a.tasks.value.map((x) => x.text).sort()).toEqual(['mine', 'theirs'])
  } finally {
    scope.stop()
  }
})
