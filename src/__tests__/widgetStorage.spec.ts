import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useWidgetStorage, useWidgetStorageState } from '../composables/useWidgetStorage'
import { notesStorageSchema } from '../widgets/notes/storageSchema'
import { todoStorageSchema } from '../widgets/todo/storageSchema'
import { clearPending, hasPendingWrite, retrySaving } from '../utils/storageAdapter'
import { nextTick } from 'vue'
import { getDefaultWidgetsByTab } from '../widgets/registry'
import {
  cloneWidgetsByTab,
  loadWidgetsByTab,
  saveWidgetsByTab,
  widgetsStorageKey,
} from '../utils/widgetStorage'

describe('widgetStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('loads a cloned default widget map when storage is empty', () => {
    const defaults = getDefaultWidgetsByTab()
    const widgets = loadWidgetsByTab()

    expect(widgets.office).toEqual(defaults.office)
    expect(widgets.office).not.toBe(defaults.office)
  })

  it('uses saved widgets as the source of truth for saved tabs', () => {
    localStorage.setItem(
      widgetsStorageKey,
      JSON.stringify({
        search: ['component:notes'],
      }),
    )

    const widgets = loadWidgetsByTab()

    expect(widgets.search).toEqual(['component:notes'])
  })

  it('keeps saved empty widget lists empty after reload', () => {
    localStorage.setItem(
      widgetsStorageKey,
      JSON.stringify({
        office: [],
      }),
    )

    expect(loadWidgetsByTab().office).toEqual([])
  })

  it('keeps unknown widget ids for later versions and excludes malformed ids', () => {
    localStorage.setItem(
      widgetsStorageKey,
      JSON.stringify({
        office: ['component:notes', 'component:not-real', 'bad', 'component:todo#1#2'],
      }),
    )

    expect(loadWidgetsByTab().office).toContain('component:notes')
    expect(loadWidgetsByTab().office).toEqual(['component:notes', 'component:not-real'])
  })

  it('falls back to defaults when storage is invalid', () => {
    localStorage.setItem(widgetsStorageKey, '{broken')

    expect(loadWidgetsByTab().office).toEqual(getDefaultWidgetsByTab().office)
  })

  it('saves widgets to localStorage', () => {
    const widgets = cloneWidgetsByTab(getDefaultWidgetsByTab())

    saveWidgetsByTab(widgets)

    expect(localStorage.getItem(widgetsStorageKey)).toContain('"office"')
  })
})

describe('useWidgetStorage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('reads defaultValue when no storage data exists', () => {
    const data = useWidgetStorage('test-key-none', 'default-val')
    expect(data.value).toBe('default-val')
  })

  it('saves changes to localStorage', async () => {
    const data = useWidgetStorage('test-key-save', 'initial')
    data.value = 'updated'
    await nextTick()
    expect(localStorage.getItem('test-key-save')).toBe(JSON.stringify('updated'))
  })

  it('automatically applies migration from registry if baseKey matches', () => {
    const options = { schema: notesStorageSchema }
    expect(useWidgetStorage('itab-notes', [], options).value).toEqual([])
    localStorage.setItem(
      'itab-notes',
      JSON.stringify([{ id: 'old', title: '旧记录', content: '正文' }]),
    )
    expect(useWidgetStorage('itab-notes', [], options).value).toMatchObject([
      { title: '旧记录', pinned: false },
    ])
  })

  it('protects data when localStorage cannot be read', async () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })

    const data = useWidgetStorage('test-key-fallback', 'fallback-default')
    data.value = 'fallback-updated'
    await nextTick()

    const data2 = useWidgetStorage('test-key-fallback', 'fallback-default')
    expect(data2.value).toBe('fallback-default')

    setItemSpy.mockRestore()
    getItemSpy.mockRestore()
  })

  it('protects newer-schema data from replacement and direct edits', async () => {
    const key = 'itab-todo-list'
    const original = JSON.stringify([{ id: 'future', text: 'keep me' }])
    localStorage.setItem(key, original)
    localStorage.setItem('itab-schema-version:' + key, '3')

    const state = useWidgetStorage<{ id: string }[]>(key, [{ id: 'default' }])
    expect(state.value).toEqual([{ id: 'default' }])
    state.value = [{ id: 'replacement' }]
    await nextTick()

    expect(localStorage.getItem(key)).toBe(original)
    expect(localStorage.getItem('itab-schema-version:' + key)).toBe('3')
  })

  it('protects malformed stored JSON instead of replacing it with defaults on edit', async () => {
    const key = 'itab-todo-list'
    const original = '{broken-json'
    localStorage.setItem(key, original)

    const state = useWidgetStorage<{ id: string }[]>(key, [])
    state.value = [{ id: 'replacement' }]
    await nextTick()

    expect(localStorage.getItem(key)).toBe(original)
  })

  it('rechecks the schema after a queued write obtains the cross-tab lock', async () => {
    const pending: Array<() => void> = []
    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: {
        request: vi.fn(
          (_name, callback) =>
            new Promise((resolve, reject) => {
              pending.push(() => Promise.resolve(callback()).then(resolve, reject))
            }),
        ),
      },
    })
    try {
      const key = 'itab-todo-list'
      const raw = JSON.stringify([{ id: 'future', text: 'keep me' }])
      localStorage.setItem(key, raw)
      const state = useWidgetStorage<{ id: string }[]>(key, [], { syncTabs: true })
      state.value = [{ id: 'mine' }]
      await nextTick()
      expect(pending).toHaveLength(1)

      localStorage.setItem('itab-schema-version:' + key, '3')
      pending.splice(0).forEach((run) => run())
      await nextTick()
      expect(localStorage.getItem(key)).toBe(raw)
      expect(localStorage.getItem('itab-schema-version:' + key)).toBe('3')
    } finally {
      Reflect.deleteProperty(navigator, 'locks')
    }
  })

  it('does not let a deferred schema marker downgrade a version updated by another page', () => {
    const key = 'itab-todo-list-version-retry'
    const versionKey = 'itab-schema-version:' + key
    const original = JSON.stringify([
      {
        id: 'saved',
        text: 'keep',
        completed: false,
        priority: 'medium',
        order: 0,
        createdAt: 1,
        updatedAt: 1,
      },
    ])
    localStorage.setItem(key, original)
    const write = Storage.prototype.setItem
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      name,
      value,
    ) {
      if (name === versionKey) throw new Error('quota for schema marker')
      write.call(this, name, value)
    })
    const state = useWidgetStorageState<unknown[]>('itab-todo-list', [], {
      widgetId: 'version-retry',
      schema: todoStorageSchema,
    })
    spy.mockRestore()
    try {
      localStorage.setItem(versionKey, '3')
      state.data.value = [{ text: 'replacement' }]
      expect(state.protected.value).toBe(true)
      retrySaving()
      expect(localStorage.getItem(versionKey)).toBe('3')
      expect(localStorage.getItem(key)).toBe(original)
      expect(hasPendingWrite(versionKey)).toBe(false)
    } finally {
      clearPending(key)
      clearPending(versionKey)
    }
  })

  it.each(['{broken', '"3"', '-1', '1.5', '{}'])(
    'protects an invalid schema marker and allows a fresh instance after repair (%s)',
    async (marker) => {
      const key = 'itab-todo-list-invalid-version'
      const versionKey = 'itab-schema-version:' + key
      const original = JSON.stringify([{ text: 'kept original' }])
      localStorage.setItem(key, original)
      localStorage.setItem(versionKey, marker)
      const protectedState = useWidgetStorageState<{ text: string }[]>('itab-todo-list', [], {
        widgetId: 'invalid-version',
        schema: todoStorageSchema,
      })
      expect(protectedState.protected.value).toBe(true)
      expect(protectedState.readError.value).toContain('有效备份恢复')
      const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
      protectedState.data.value.push({ text: 'nested replacement' })
      warning.mockRestore()
      await protectedState.flush()
      expect(localStorage.getItem(key)).toBe(original)
      expect(localStorage.getItem(versionKey)).toBe(marker)

      localStorage.removeItem(versionKey)
      const repairedState = useWidgetStorageState<{ text: string }[]>('itab-todo-list', [], {
        widgetId: 'invalid-version',
        schema: todoStorageSchema,
      })
      expect(repairedState.protected.value).toBe(false)
      repairedState.data.value[0]!.text = 'fresh instance can edit'
      await repairedState.flush()
      expect(localStorage.getItem(key)).toContain('fresh instance can edit')
      expect(protectedState.protected.value).toBe(true)
    },
  )
})
