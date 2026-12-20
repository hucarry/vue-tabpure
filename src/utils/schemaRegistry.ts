import { getRawLocalStorageItem, getSchemaVersionKey, setStorageItem } from './storageAdapter'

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

/**
 * 全局存储 Schema 集中注册表
 * 仅管理存储版本。功能数据的迁移和验证由调用方传入。
 */
export const schemaRegistry: Record<string, SchemaConfig> = {
  'itab-todo-list': { version: 2 },
  'itab-bookmarks-folders': { version: 1 },
  'itab-bookmarks-items': { version: 1 },
  'itab-notes': { version: 2 },
  'itab-woodenfish-config': { version: 1 },
  'itab-weather-city': { version: 1 },
  'itab-offwork-config': { version: 1 },
  'itab-calendar-events': { version: 1 },
  'itab-pomodoro-history': { version: 1 },
}

export function assertStoredWidgetVersion(
  baseKey: string,
  storageKey = baseKey,
  schema?: SchemaConfig,
) {
  const config = schema ?? schemaRegistry[baseKey]
  if (!config) return 0
  const raw = getRawLocalStorageItem(getSchemaVersionKey(storageKey))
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
  schema?: SchemaConfig,
): T {
  const config = schema ?? schemaRegistry[baseKey]
  const migration = customMigration ?? (config?.migrate as ((oldData: unknown) => T) | undefined)
  if (!config) return migration ? migration(value) : (value as T)

  const versionKey = getSchemaVersionKey(storageKey)
  const storedVersion = assertStoredWidgetVersion(baseKey, storageKey, config)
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
