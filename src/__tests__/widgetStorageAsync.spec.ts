import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, type EffectScope } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { useWidgetStorage } from '../composables/useWidgetStorage'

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
    data.value.count = 2
    await flushPromises()
    expect(db.set.mock.calls).toEqual([['itab-order', { count: 1 }]])
    firstWrite.resolve()
    read.resolve({ count: -1 })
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

  it('keeps user input and uses localStorage after an asynchronous read failure', async () => {
    const read = deferred<unknown>()
    db.get.mockReturnValue(read.promise)
    const data = scope.run(() => useWidgetStorage('itab-fail-read', '', { driver: 'indexedDB' }))!
    data.value = 'typed'
    read.reject(new Error('database unavailable'))
    await flushPromises()
    expect(data.value).toBe('typed')
    expect(localStorage.getItem('itab-fail-read')).toBe(JSON.stringify('typed'))
    data.value = 'next edit'
    expect(localStorage.getItem('itab-fail-read')).toBe(JSON.stringify('next edit'))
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
})
