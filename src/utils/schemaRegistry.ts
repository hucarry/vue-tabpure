import { migrateTodos } from '../widgets/todo/types'
import { migrateNotes } from '../widgets/notes/types'

/**
 * Schema 配置定义
 */
export interface SchemaConfig {
  /** 当前版本号 */
  version: number
  /** 数据迁移逻辑 */
  migrate?: (oldData: unknown) => unknown
}

/**
 * 全局存储 Schema 集中注册表
 * 用于管理所有小组件存储主键 (Storage Key) 的版本与迁移历史
 */
export const schemaRegistry: Record<string, SchemaConfig> = {
  'itab-todo-list': {
    version: 2,
    migrate: migrateTodos,
  },
  'itab-bookmarks-folders': {
    version: 1,
    migrate: (oldData: unknown) => oldData,
  },
  'itab-bookmarks-items': {
    version: 1,
    migrate: (oldData: unknown) => oldData,
  },
  'itab-notes': { version: 2, migrate: migrateNotes },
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
