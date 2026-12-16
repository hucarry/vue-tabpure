import { migrateTodos } from '../widgets/todo/types'
import { migrateNotes } from '../widgets/notes/types'
import { getSchemaVersionKey, setStorageItem } from './storageAdapter'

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
  /** Reject corrupt source containers before a permissive legacy migration can discard them. */
  validateSource?: (data: unknown) => boolean
}

export class WidgetSchemaError extends Error {
  constructor(
    message: string,
    readonly kind: 'schema-newer' | 'schema-invalid' | 'data-invalid',
  ) {
    super(message)
    this.name = 'WidgetSchemaError'
  }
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
    validateSource: (value) =>
      Array.isArray(value) &&
      value.every((item) => isRecord(item) && typeof item.text === 'string'),
  },
  'itab-bookmarks-folders': {
    version: 1,
    migrate: (oldData: unknown) => oldData,
  },
  'itab-bookmarks-items': {
    version: 1,
    migrate: (oldData: unknown) => oldData,
  },
  'itab-notes': {
    version: 2,
    migrate: migrateNotes,
    validate: isNoteList,
    validateSource: (value) =>
      Array.isArray(value) &&
      value.every(
        (item) =>
          isRecord(item) && (typeof item.content === 'string' || typeof item.title === 'string'),
      ),
  },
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

export function assertStoredWidgetVersion(baseKey: string, storageKey = baseKey) {
  const config = schemaRegistry[baseKey]
  if (!config) return 0
  const raw = localStorage.getItem(getSchemaVersionKey(storageKey))
  let storedVersion: unknown = 0
  try {
    if (raw !== null) storedVersion = JSON.parse(raw)
  } catch {
    throw new WidgetSchemaError('Stored schema version is invalid for ' + baseKey, 'schema-invalid')
  }
  if (typeof storedVersion !== 'number' || !Number.isInteger(storedVersion) || storedVersion < 0) {
    throw new WidgetSchemaError('Stored schema version is invalid for ' + baseKey, 'schema-invalid')
  }
  if (storedVersion > config.version)
    throw new WidgetSchemaError(
      'Stored schema version is newer than this app for ' + baseKey,
      'schema-newer',
    )
  return storedVersion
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
  const storedVersion = assertStoredWidgetVersion(baseKey, storageKey)
  if (config.validateSource && !config.validateSource(value)) {
    throw new WidgetSchemaError(
      'Stored data failed schema validation for ' + baseKey,
      'data-invalid',
    )
  }

  // A completed migration can be skipped only if its current shape still validates.
  const hasCurrentShape = config.validate?.(value) === true
  const alreadyCurrent = storedVersion === config.version && hasCurrentShape
  const migrated = alreadyCurrent ? (value as T) : migration ? migration(value) : (value as T)
  if (config.validate && !config.validate(migrated))
    throw new WidgetSchemaError(
      'Stored data failed schema validation for ' + baseKey,
      'data-invalid',
    )

  // Only mark raw values that already have the current shape. A migration result
  // held in memory is not a persisted conversion, so its old source must migrate
  // again on the next read until the normal write path stores the new value.
  // A failed marker write is optional: reading the raw value will migrate again.
  // Do not queue its old version as a plain retry, which could downgrade a later
  // schema written by another page before the user retries storage failures.
  if (storedVersion < config.version && hasCurrentShape)
    setStorageItem(versionKey, JSON.stringify(config.version))
  return migrated
}
