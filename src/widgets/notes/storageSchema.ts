import type { SchemaConfig } from '../../utils/schemaRegistry'
import { migrateNotes } from './types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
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

export const notesStorageSchema: SchemaConfig = {
  version: 2,
  migrate: migrateNotes,
  validate: isNoteList,
  validateSource: (value) =>
    Array.isArray(value) &&
    value.every(
      (item) =>
        isRecord(item) && (typeof item.content === 'string' || typeof item.title === 'string'),
    ),
}
