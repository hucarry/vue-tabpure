import type { SchemaConfig } from '../../utils/schemaRegistry'
import { migrateTodos } from './types'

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

export const todoStorageSchema: SchemaConfig = {
  version: 2,
  migrate: migrateTodos,
  validate: isTodoList,
  validateSource: (value) =>
    Array.isArray(value) && value.every((item) => isRecord(item) && typeof item.text === 'string'),
}
