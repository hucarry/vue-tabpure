import { createUniqueId } from './id'

/**
 * Schema 配置定义
 */
export interface SchemaConfig {
  /** 当前版本号 */
  version: number
  /** 数据迁移逻辑 */
  migrate?: (oldData: any) => any
}

/**
 * 全局存储 Schema 集中注册表
 * 用于管理所有小组件存储主键 (Storage Key) 的版本与迁移历史
 */
export const schemaRegistry: Record<string, SchemaConfig> = {
  'itab-todo-list': {
    version: 1,
    migrate: (oldData: any) => oldData,
  },
  'itab-bookmarks-folders': {
    version: 1,
    migrate: (oldData: any) => oldData,
  },
  'itab-bookmarks-items': {
    version: 1,
    migrate: (oldData: any) => oldData,
  },
  'itab-notes': {
    version: 1,
    migrate: (old: any) => {
      // 情况 1：空数据 -> 尝试从旧版单条备忘迁移
      if (!Array.isArray(old) || old.length === 0) {
        const legacyTitle = localStorage.getItem('itab-note-date')
        const legacyContent = localStorage.getItem('itab-note-content')

        if (legacyTitle || legacyContent) {
          return [{
            id: createUniqueId('note'),
            title: legacyTitle || '2026-06-03',
            content: legacyContent || '双击卡片即可编辑备忘内容',
            createdAt: localStorage.getItem('itab-note-created-at') || '2026-06-04 10:44:52',
            updatedAt: localStorage.getItem('itab-note-updated-at') || '2026-6-4 10:44:57',
            pinned: false
          }]
        }

        // 都没有，创建默认备忘
        return [{
          id: createUniqueId('note'),
          title: '2026-06-03',
          content: '双击卡片即可编辑备忘内容',
          createdAt: '2026-06-04 10:44:52',
          updatedAt: '2026-6-4 10:44:57',
          pinned: false
        }]
      }

      // 情况 2：数组数据 -> 确保所有 note 都有 pinned 字段并过滤无效数据
      const validNotes = old
        .filter(
          (note: any) =>
            note &&
            typeof note.id === 'string' &&
            typeof note.title === 'string' &&
            typeof note.content === 'string' &&
            typeof note.createdAt === 'string' &&
            typeof note.updatedAt === 'string',
        )
        .map((note: any) => ({
          ...note,
          pinned: note.pinned ?? false
        }))

      return validNotes.length > 0 ? validNotes : [{
        id: createUniqueId('note'),
        title: '2026-06-03',
        content: '双击卡片即可编辑备忘内容',
        createdAt: '2026-06-04 10:44:52',
        updatedAt: '2026-6-4 10:44:57',
        pinned: false
      }]
    }
  },
  'itab-woodenfish-config': {
    version: 1,
    migrate: (oldData: any) => oldData,
  },
  'itab-weather-city': {
    version: 1,
    migrate: (oldData: any) => oldData,
  },
  'itab-offwork-config': {
    version: 1,
    migrate: (oldData: any) => oldData,
  },
  'itab-calendar-events': {
    version: 1,
    migrate: (oldData: any) => oldData,
  },
  'itab-pomodoro-history': {
    version: 1,
    migrate: (oldData: any) => oldData,
  },
}
