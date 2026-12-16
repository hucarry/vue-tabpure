import { migrateTodos } from '../widgets/todo/types'
import { migrateNotes } from '../widgets/notes/types'
import { getJsonStorage, getSchemaVersionKey, setJsonStorage } from './storageAdapter'

/**
 * Schema 配置定义
 */
export interface SchemaConfig {
  /** 当前版本号 */
  version: number
  /** 数据迁移逻辑 */
  migrate?: (oldData: unknown) => unknown
  /** Validate the current shape after migration before exposing persisted data. */
  validate?: (data: unknown) => boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function isTodoList(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        isRecord(item) &&
        typeof item.id === 'string' &&
        typeof item.text === 'string' &&
        typeof item.completed === 'boolean' &&
        ['low', 'medium', 'high'].includes(String(item.priority)) &&
        Number.isFinite(item.order) &&
        Number.isFinite(item.createdAt) &&
        Number.isFinite(item.updatedAt),
    )
  )
}

function isNoteList(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        isRecord(item) &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.content === 'string' &&
        typeof item.createdAt === 'string' &&
        typeof item.updatedAt === 'string' &&
        typeof item.pinned === 'boolean' &&
        ['cream', 'mint', 'sky', 'rose', 'lilac', 'night', 'glass'].includes(String(item.color)) &&
        (item.deletedAt === undefined || Number.isFinite(item.deletedAt)),
    )
  )
}

/**
 * 全局存储 Schema 集中注册表
 * 用于管理所有小组件存储主键 (Storage Key) 的版本与迁移历史
 */
export const schemaRegistry: Record<string, SchemaConfig> = {
  'itab-todo-list': {
    version: 2,
    migrate: migrateTodos,
    validate: isTodoList,
  },
  'itab-bookmarks-folders': {
    version: 1,
    migrate: (oldData: unknown) => oldData,
  },
  'itab-bookmarks-items': {
    version: 1,
    migrate: (oldData: unknown) => oldData,
  },
  'itab-notes': { version: 2, migrate: migrateNotes, validate: isNoteList },
  'itab-woodenfish-config': {
    version: 1,
    migrate: (oldData: unknown) => oldData,
  },
  'itab-weather-city': {
    version: 1,
    migrate: (oldData: unknown) => oldData,
  },
  'itab-offwork-config': {
    version: 1,
    migrate: (oldData: unknown) => oldData,
  },
  'itab-calendar-events': {
    version: 1,
    migrate: (oldData: unknown) => oldData,
  },
  'itab-pomodoro-history': {
    version: 1,
    migrate: (oldData: unknown) => oldData,
  },
}

/** Run the registered migration and reject output that does not match its current schema. */
export function migrateStoredWidgetValue<T>(
  baseKey: string,
  value: unknown,
  customMigration?: (oldData: unknown) => T,
  storageKey = baseKey,
): T {
  const config = schemaRegistry[baseKey]
  const migration = customMigration ?? (config?.migrate as ((oldData: unknown) => T) | undefined)
  if (!config) return migration ? migration(value) : (value as T)

  const versionKey = getSchemaVersionKey(storageKey)
  const storedVersion = getJsonStorage<unknown>(versionKey, 0)
  if (typeof storedVersion !== 'number' || !Number.isInteger(storedVersion) || storedVersion < 0) {
    throw new Error('Stored schema version is invalid for ' + baseKey)
  }
  if (storedVersion > config.version)
    throw new Error('Stored schema version is newer than this app for ' + baseKey)

  // A completed migration can be skipped only if its current shape still validates.
  const hasCurrentShape = config.validate?.(value) === true
  const alreadyCurrent = storedVersion === config.version && hasCurrentShape
  const migrated = alreadyCurrent ? (value as T) : migration ? migration(value) : (value as T)
  if (config.validate && !config.validate(migrated))
    throw new Error('Stored data failed schema validation for ' + baseKey)

  // Only mark raw values that already have the current shape. A migration result
  // held in memory is not a persisted conversion, so its old source must migrate
  // again on the next read until the normal write path stores the new value.
  if (storedVersion < config.version && hasCurrentShape) setJsonStorage(versionKey, config.version)
  return migrated
}
