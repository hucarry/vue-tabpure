import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { migrateStoredWidgetValue } from '../utils/schemaRegistry'
import { notesStorageSchema } from '../widgets/notes/storageSchema'
import { todoStorageSchema } from '../widgets/todo/storageSchema'
import { getSchemaVersionKey, hydrateStorageFromExtension } from '../utils/storageAdapter'

describe('persisted widget schemas', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.unstubAllGlobals()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('migrates legacy todo rows into the registered current shape', () => {
    const todos = migrateStoredWidgetValue(
      'itab-todo-list',
      [{ text: 'legacy task' }],
      undefined,
      'itab-todo-list',
      todoStorageSchema,
    )

    expect(todos).toMatchObject([
      {
        text: 'legacy task',
        completed: false,
        priority: 'medium',
        order: 0,
      },
    ])
    expect(() =>
      migrateStoredWidgetValue(
        'itab-todo-list',
        [{ text: '' }],
        undefined,
        'itab-todo-list',
        todoStorageSchema,
      ),
    ).not.toThrow()
  })

  it('migrates legacy notes while rejecting custom migration output with an invalid shape', () => {
    const notes = migrateStoredWidgetValue(
      'itab-notes',
      [{ content: 'legacy note' }],
      undefined,
      'itab-notes',
      notesStorageSchema,
    )
    expect(notes).toMatchObject([
      { title: '', content: 'legacy note', pinned: false, color: 'cream' },
    ])

    expect(() =>
      migrateStoredWidgetValue(
        'itab-notes',
        [],
        () => [{ id: 'broken', content: 'missing fields' }],
        'itab-notes',
        notesStorageSchema,
      ),
    ).toThrow('Stored data failed schema validation for itab-notes')
  })

  it('leaves unregistered widget payloads unchanged', () => {
    const value = { future: ['payload'] }
    expect(migrateStoredWidgetValue('itab-future-widget', value)).toBe(value)
  })

  it('uses persisted versions to skip migrations only for data in the current shape', () => {
    const storageKey = 'itab-notes-component:notes#one'
    const current = [
      {
        id: 'n1',
        title: 'title',
        content: 'text',
        createdAt: '2026-01-01 00:00:00',
        updatedAt: '2026-01-01 00:00:00',
        pinned: false,
        color: 'cream',
      },
    ]
    const migrated = migrateStoredWidgetValue(
      'itab-notes',
      current,
      undefined,
      storageKey,
      notesStorageSchema,
    )
    expect(migrated).toEqual(current)
    expect(localStorage.getItem(getSchemaVersionKey(storageKey))).toBe('2')

    const migration = vi.fn(() => {
      throw new Error('migration should have been skipped')
    })
    expect(
      migrateStoredWidgetValue('itab-notes', current, migration, storageKey, notesStorageSchema),
    ).toEqual(current)
    expect(migration).not.toHaveBeenCalled()
  })

  it('keeps old raw values migratable and does not claim an unpersisted conversion is current', () => {
    const storageKey = 'itab-todo-list'
    const todos = migrateStoredWidgetValue(
      'itab-todo-list',
      [{ text: 'legacy task' }],
      undefined,
      storageKey,
      todoStorageSchema,
    )
    expect(todos).toMatchObject([{ text: 'legacy task', priority: 'medium' }])
    expect(localStorage.getItem(getSchemaVersionKey(storageKey))).toBeNull()
  })

  it('hydrates version sidecars from Chrome storage before widget data is read', async () => {
    const key = getSchemaVersionKey('itab-notes')
    vi.stubGlobal('chrome', {
      storage: {
        local: {
          get: vi.fn().mockResolvedValue({
            [key]: '2',
            ['itab-sync-meta:' + key]: { updatedAt: Date.now() + 1000 },
          }),
          set: vi.fn().mockResolvedValue(undefined),
        },
      },
    })
    await hydrateStorageFromExtension()
    expect(localStorage.getItem(key)).toBe('2')
  })

  it('does not trust a sidecar to skip migrations without a shape validator', () => {
    const key = 'itab-woodenfish-config'
    const migration = vi.fn((value: unknown) => value)
    migrateStoredWidgetValue('itab-woodenfish-config', { customText: 'raw' }, migration, key)
    migrateStoredWidgetValue('itab-woodenfish-config', { customText: 'raw' }, migration, key)

    expect(migration).toHaveBeenCalledTimes(2)
    expect(localStorage.getItem(getSchemaVersionKey(key))).toBeNull()
  })
})
