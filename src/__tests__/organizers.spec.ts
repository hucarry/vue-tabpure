import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, type EffectScope } from 'vue'
import { createPinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { getDefaultWidgetsByTab, widgetDefinitionsById } from '../widgets/registry'
import { useItabStore } from '../stores/itab'
import { useTodoEngine, localInput, matches } from '../widgets/todo/composables/useTodoEngine'
import { migrateTodos } from '../widgets/todo/types'
import TodoWidget from '../widgets/todo/TodoWidget.vue'
import NotesWidget from '../widgets/notes/NotesWidget.vue'
import { useNotesEngine } from '../widgets/notes/composables/useNotesEngine'
import { collectBackupData } from '../utils/backupSync'
import { retrySaving } from '../utils/storageAdapter'

let scope: EffectScope
beforeEach(() => {
  localStorage.clear()
  scope = effectScope()
})
afterEach(() => {
  scope.stop()
  vi.restoreAllMocks()
  vi.useRealTimers()
  retrySaving()
  document.body.innerHTML = ''
})
describe('organizer release', () => {
  it('publishes both widgets without changing new desktop defaults', () => {
    for (const id of ['component:todo', 'component:notes'] as const) {
      expect(widgetDefinitionsById[id]?.status).toBe('published')
      expect(Object.values(getDefaultWidgetsByTab()).flat()).not.toContain(id)
    }
  })
  it('archives and restores the exact instance after removing it', async () => {
    const s = useItabStore(createPinia())
    s.addWidgetToTab('office', 'component:todo')
    await nextTick()
    const id = s.widgetsByTab.office.find((w) => w.startsWith('component:todo#'))!
    s.removeItem('office', id)
    await nextTick()
    const next = useItabStore(createPinia())
    expect(next.removedWidgets).toContain(id)
    next.addWidgetToTab('search', id)
    await nextTick()
    expect(next.removedWidgets).not.toContain(id)
    expect(next.widgetsByTab.search).toContain(id)
  })
  it('previews every size without disclosing or saving personal content', () => {
    localStorage.setItem('itab-note-content', '私密内容')
    localStorage.setItem('itab-todo-list', JSON.stringify([{ text: '私密内容' }]))
    for (const layoutSize of ['1x1', '1x2', '2x1', '2x2', '2x4'] as const) {
      const todo = mount(TodoWidget, { props: { layoutSize, preview: true } })
      const notes = mount(NotesWidget, { props: { layoutSize, preview: true } })
      expect(todo.text() + notes.text()).not.toContain('私密内容')
      todo.unmount()
      notes.unmount()
    }
    expect(localStorage.length).toBe(2)
  })
})
describe('tasks', () => {
  it('keeps old tasks, normalizes invalid fields and never creates seed tasks', () => {
    expect(migrateTodos([])).toEqual([])
    const old = migrateTodos([
      { id: 'one', text: '旧任务', completed: true },
      { text: '另一项', priority: 'x' },
      null,
    ])
    expect(old).toMatchObject([
      { id: 'one', completed: true, order: 0 },
      { priority: 'medium', order: 1 },
    ])
  })
  it('filters deadlines using local calendar days and refreshes at midnight', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 45))
    const e = scope.run(() => useTodoEngine('test'))!
    const at = new Date(2027, 0, 1, 0, 0).getTime()
    expect(localInput(at)).toBe('2027-01-01T00:00')
    e.save('元旦', 'high', at)
    expect(e.today.value).toHaveLength(0)
    expect(matches(e.tasks.value[0]!, 'soon', e.now.value)).toBe(true)
    vi.advanceTimersByTime(30000)
    expect(e.today.value).toHaveLength(1)
    expect(matches(e.tasks.value[0]!, 'late', e.now.value)).toBe(true)
    e.toggle(e.tasks.value[0]!.id)
    expect(e.doneToday.value).toBe(1)
    expect(matches(e.tasks.value[0]!, 'late', e.now.value)).toBe(false)
  })
  it('edits, reorders, clears, undoes and keeps instances separate', () => {
    const e = scope.run(() => useTodoEngine('a'))!
    expect(e.save('   ')).toBe(false)
    e.save('A')
    e.save('B')
    e.save('C')
    const [c, b, a] = e.tasks.value.map((t) => t.id)
    e.move(a!, c!)
    e.save('B2', 'high', 1000, b)
    e.toggle(b!)
    e.toggle(a!)
    e.remove()
    expect(e.tasks.value.map((t) => t.text)).toEqual(['C'])
    e.undo()
    expect(e.tasks.value.map((t) => t.text)).toEqual(['A', 'C', 'B2'])
    e.toggle(a!)
    expect(e.tasks.value[0]?.completedAt).toBeUndefined()
    e.remove(c)
    e.undo()
    expect(scope.run(() => useTodoEngine('a'))!.tasks.value).toEqual(e.tasks.value)
    expect(scope.run(() => useTodoEngine('b'))!.tasks.value).toEqual([])
  })
  it('opens on a click but not a drag, and shares quick add with the manager', async () => {
    const w = mount(TodoWidget, { props: { layoutSize: '2x2' } })
    try {
      await w.get('input').setValue('回电')
      await w.get('form').trigger('submit')
      expect(w.text()).toContain('回电')
      const card = w.get('article').element
      function gesture(x: number) {
        for (const type of ['pointerdown', 'pointerup'])
          card.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              button: 0,
              clientX: type === 'pointerdown' ? 0 : x,
            }),
          )
      }
      gesture(20)
      await nextTick()
      expect(document.querySelector('.todo-manager')).toBeNull()
      gesture(1)
      await nextTick()
      expect(document.querySelector('.todo-manager')?.textContent).toContain('回电')
    } finally {
      w.unmount()
    }
  })
})
describe('notes', () => {
  it('keeps search, pinning, paper, trash and current id isolated per instance', async () => {
    const e = scope.run(() => useNotesEngine('a'))!
    const other = scope.run(() => useNotesEngine('b'))!
    e.add()
    const first = e.active.value!
    e.update(first, { title: 'One', content: '正文', color: 'mint', pinned: true })
    e.add()
    const second = e.active.value!
    expect(e.ordered.value[0]?.title).toBe('One')
    e.search.value = '正文'
    expect(e.visible.value).toHaveLength(1)
    e.remove(first)
    expect(e.deleted.value).toHaveLength(1)
    e.restore(first)
    expect(e.current.value?.color).toBe('mint')
    e.remove(second)
    e.purge(second)
    expect(e.deleted.value).toHaveLength(0)
    expect(other.live.value).toEqual([])
    await e.flush()
    expect(localStorage.getItem('itab-active-note-id-a')).toBe(first.id)
    expect(localStorage.getItem('itab-active-note-id-b')).toBeNull()
  })
  it('never recreates deleted legacy content after an explicit empty list', () => {
    localStorage.setItem('itab-note-content', 'legacy')
    localStorage.setItem('itab-notes', '[]')
    expect(scope.run(() => useNotesEngine())!.live.value).toHaveLength(0)
  })
  it('writes debounced edits before backup and disposal and handles a failed save', async () => {
    const e = scope.run(() => useNotesEngine('flush'))!
    e.add()
    e.update(e.active.value!, { content: '最后一行' })
    expect(e.status.value).toBe('保存中')
    const backup = await collectBackupData()
    expect(backup.localStorage['itab-notes-flush']).toContain('最后一行')
    expect(e.status.value).toBe('已保存')
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    e.update(e.active.value!, { content: '保留' })
    await e.flush()
    expect(e.status.value).toBe('保存失败')
    spy.mockRestore()
    await e.flush()
    expect(e.status.value).toBe('已保存')
    e.update(e.active.value!, { content: '切换频道' })
    scope.stop()
    expect(localStorage.getItem('itab-notes-flush')).toContain('切换频道')
  })
  it('handles multiline editing, explicit save, new and trash actions in the dialog', async () => {
    const w = mount(NotesWidget, { props: { layoutSize: '2x2', widgetId: 'editor' } })
    try {
      await w.get('button').trigger('click')
      const field = document.querySelector<HTMLTextAreaElement>('.note-editor-content')!
      field.value = 'line1\nline2'
      field.dispatchEvent(new Event('input'))
      await nextTick()
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true }))
      await nextTick()
      expect(JSON.parse(localStorage.getItem('itab-notes-editor')!)[0].content).toBe('line1\nline2')
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', ctrlKey: true, bubbles: true }))
      await nextTick()
      expect(document.querySelectorAll('.note-list-card')).toHaveLength(2)
      document.querySelector<HTMLButtonElement>('[aria-label="删除备忘"]')!.click()
      await nextTick()
      expect(document.querySelector('.note-tools')?.textContent).toContain('回收站 1')
    } finally {
      w.unmount()
    }
  })
})
