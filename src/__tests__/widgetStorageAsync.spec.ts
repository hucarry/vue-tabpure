import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, type EffectScope } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { useWidgetStorage, useWidgetStorageState } from '../composables/useWidgetStorage'
import { clearPending, hasPendingWrite, retrySaving } from '../utils/storageAdapter'
import { notesStorageSchema } from '../widgets/notes/storageSchema'
import { todoStorageSchema } from '../widgets/todo/storageSchema'

const db = vi.hoisted(() => ({
  supported: vi.fn(() => true),
  get: vi.fn<() => Promise<unknown>>(),
  set: vi.fn<(key: string, value: unknown) => Promise<void>>(),
}))
vi.mock('../utils/widgetIndexedDb', () => ({
  isWidgetIndexedDbSupported: db.supported,
  getWidgetIndexedDbValue: db.get,
  setWidgetIndexedDbValue: db.set,
}))

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: Error) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('asynchronous widget storage', () => {
  let scope: EffectScope
  beforeEach(() => {
    scope = effectScope()
    localStorage.clear()
    db.supported.mockReturnValue(true)
    db.get.mockReset()
    db.set.mockReset().mockResolvedValue()
  })
  afterEach(() => {
    scope.stop()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('keeps deep edits made before a delayed read, including during debounce', async () => {
    vi.useFakeTimers()
    const read = deferred<unknown>()
    db.get.mockReturnValue(read.promise)
    const data = scope.run(() =>
      useWidgetStorage('itab-race', { content: '' }, { driver: 'indexedDB', debounce: 100 }),
    )!
    data.value.content = 'new input'
    read.resolve({ content: 'old saved value' })
    await flushPromises()
    expect(data.value.content).toBe('new input')
    expect(db.set).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(100)
    expect(db.set).toHaveBeenCalledWith('itab-race', { content: 'new input' })
  })

  it('serializes writes with separate snapshots so older writes cannot finish last', async () => {
    const read = deferred<unknown>()
    const firstWrite = deferred<void>()
    db.get.mockReturnValue(read.promise)
    db.set.mockReturnValueOnce(firstWrite.promise)
    const data = scope.run(() =>
      useWidgetStorage('itab-order', { count: 0 }, { driver: 'indexedDB' }),
    )!
    data.value.count = 1
    await flushPromises()
    read.resolve({ count: 0 })
    await flushPromises()
    data.value.count = 2
    await flushPromises()
    firstWrite.resolve()
    await flushPromises()
    expect(db.set.mock.calls).toEqual([
      ['itab-order', { count: 1 }],
      ['itab-order', { count: 2 }],
    ])
    expect(data.value.count).toBe(2)
  })

  it('persists the latest queued value to localStorage when IndexedDB writes fail', async () => {
    const read = deferred<unknown>()
    const write = deferred<void>()
    db.get.mockReturnValue(read.promise)
    db.set.mockReturnValueOnce(write.promise)
    const data = scope.run(() =>
      useWidgetStorage('itab-fail-write', 'default', { driver: 'indexedDB' }),
    )!
    data.value = 'first'
    await flushPromises()
    data.value = 'latest'
    write.reject(new Error('quota'))
    read.resolve('stale')
    await flushPromises()
    expect(localStorage.getItem('itab-fail-write')).toBe(JSON.stringify('latest'))
    expect(db.set).toHaveBeenCalledTimes(1)
    expect(data.value).toBe('latest')
  })

  it('protects data when an asynchronous read fails instead of overwriting it with new input', async () => {
    const read = deferred<unknown>()
    db.get.mockReturnValue(read.promise)
    const data = scope.run(() => useWidgetStorage('itab-fail-read', '', { driver: 'indexedDB' }))!
    data.value = 'typed'
    read.reject(new Error('database unavailable'))
    await flushPromises()
    expect(data.value).toBe('typed')
    expect(localStorage.getItem('itab-fail-read')).toBeNull()
    data.value = 'next edit'
    expect(localStorage.getItem('itab-fail-read')).toBeNull()
  })

  it('migrates legacy localStorage values into IndexedDB', async () => {
    localStorage.setItem('itab-legacy-idb', JSON.stringify({ text: 'old' }))
    db.get.mockResolvedValue(undefined)
    const data = scope.run(() =>
      useWidgetStorage(
        'itab-legacy-idb',
        { text: '', version: 2 },
        {
          driver: 'indexedDB',
          migrate: (value) => ({ text: (value as { text: string }).text, version: 2 }),
        },
      ),
    )!
    await flushPromises()
    expect(data.value).toEqual({ text: 'old', version: 2 })
    expect(db.set).toHaveBeenCalledWith('itab-legacy-idb', { text: 'old', version: 2 })
  })
  it('recovers a pagehide snapshot ahead of stale IndexedDB rows and releases it after commit', async () => {
    const write = deferred<void>()
    db.get.mockResolvedValue(['old'])
    db.set.mockReturnValueOnce(write.promise)
    const data = scope.run(() =>
      useWidgetStorage<string[]>('itab-journal', [], { driver: 'indexedDB', debounce: 300 }),
    )!
    await flushPromises()
    data.value = ['latest']
    window.dispatchEvent(new Event('pagehide'))
    expect(localStorage.getItem('tabpure:pending:itab-journal')).toBe('["latest"]')
    const restored = scope.run(() =>
      useWidgetStorage<string[]>('itab-journal', [], { driver: 'indexedDB' }),
    )!
    expect(restored.value).toEqual(['latest'])
    write.resolve()
    await flushPromises()
    expect(localStorage.getItem('tabpure:pending:itab-journal')).toBeNull()
    expect(db.set).toHaveBeenLastCalledWith('itab-journal', ['latest'])
  })

  it('retains a damaged journal and does not write on flush, pagehide or scope disposal', async () => {
    const key = 'itab-journal-damaged'
    const journalKey = 'tabpure:pending:' + key
    localStorage.setItem(journalKey, '{broken')
    const state = scope.run(() =>
      useWidgetStorageState<string[]>(key, [], { driver: 'indexedDB', debounce: 100 }),
    )!
    expect(state.protected.value).toBe(true)
    expect(state.status.value).toBe('数据已保护')
    state.data.value = ['replacement']
    await state.flush()
    window.dispatchEvent(new Event('pagehide'))
    scope.stop()
    await flushPromises()

    expect(localStorage.getItem(journalKey)).toBe('{broken')
    expect(localStorage.getItem(key)).toBeNull()
    expect(db.set).not.toHaveBeenCalled()
  })

  it('protects invalid IndexedDB rows without degrading into writable localStorage', async () => {
    const key = 'itab-notes-broken'
    db.get.mockResolvedValue({ invalid: true })
    const state = scope.run(() =>
      useWidgetStorageState<unknown[]>('itab-notes', [], {
        driver: 'indexedDB',
        widgetId: 'broken',
        schema: notesStorageSchema,
      }),
    )!
    await flushPromises()
    expect(state.protected.value).toBe(true)
    await state.flush()
    window.dispatchEvent(new Event('pagehide'))
    expect(db.set).not.toHaveBeenCalled()
    expect(localStorage.getItem(key)).toBeNull()
  })

  it('leaves another instance writable when one instance has newer-version data', async () => {
    localStorage.setItem('itab-schema-version:itab-todo-list-blocked', '3')
    const blocked = scope.run(() =>
      useWidgetStorageState<unknown[]>('itab-todo-list', [], {
        widgetId: 'blocked',
        schema: todoStorageSchema,
      }),
    )!
    const healthy = scope.run(() =>
      useWidgetStorageState<unknown[]>('itab-todo-list', [], {
        widgetId: 'healthy',
        schema: todoStorageSchema,
      }),
    )!
    blocked.data.value = [{ text: 'blocked edit' }]
    healthy.data.value = [{ text: 'saved edit' }]
    await healthy.flush()

    expect(blocked.protected.value).toBe(true)
    expect(localStorage.getItem('itab-todo-list-blocked')).toBeNull()
    expect(localStorage.getItem('itab-todo-list-healthy')).toContain('saved edit')
  })

  it('retries a failed fallback marker through the guarded save instead of a stale plain flag', async () => {
    const key = 'itab-notes-routing-retry'
    const marker = 'itab-widget-local:' + key
    db.get.mockResolvedValue(undefined)
    db.set.mockRejectedValue(new Error('IndexedDB quota'))
    const write = Storage.prototype.setItem
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      name,
      value,
    ) {
      if (name === marker) throw new Error('routing marker quota')
      write.call(this, name, value)
    })
    const state = scope.run(() =>
      useWidgetStorageState<unknown[]>('itab-notes', [], {
        driver: 'indexedDB',
        widgetId: 'routing-retry',
        schema: notesStorageSchema,
      }),
    )!
    state.data.value = [
      {
        id: 'note-1',
        title: '',
        content: 'saved locally',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        pinned: false,
        color: 'cream',
      },
    ]
    await flushPromises()
    expect(hasPendingWrite(key)).toBe(true)
    expect(hasPendingWrite(marker)).toBe(false)
    spy.mockRestore()

    try {
      localStorage.setItem('itab-schema-version:' + key, '3')
      retrySaving()
      await flushPromises()
      expect(state.protected.value).toBe(true)
      expect(localStorage.getItem(marker)).toBeNull()
      expect(localStorage.getItem('itab-schema-version:' + key)).toBe('3')
      expect(hasPendingWrite(key)).toBe(false)
    } finally {
      clearPending(key)
      clearPending(marker)
    }
  })
})
