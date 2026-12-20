import type { ItabBackupPayload } from './backupSync'
import { findStorageNamespace } from './storageCatalog'
export const labels = {
  settings: '偏好设置与壁纸',
  desktop: '频道、网站、图标与布局',
  widgets: '小组件内容与其他数据',
}
export type BackupGroup = keyof typeof labels
export const groups = Object.keys(labels) as BackupGroup[]
export function groupOf(key: string): BackupGroup {
  const registeredGroup = findStorageNamespace(key)?.backup
  if (registeredGroup && registeredGroup !== 'excluded') return registeredGroup

  // Retain the old grouping for unregistered and excluded legacy keys until
  // the catalog has passed a real-profile compatibility audit.
  const schemaPrefix = 'itab-schema-version:'
  if (key.startsWith(schemaPrefix)) return groupOf(key.slice(schemaPrefix.length))
  if (/^itab-(settings$|wallpaper-|bing-wallpapers-)/.test(key)) return 'settings'
  if (
    /^itab-(active-tab$|sidebar-|links-by-tab$|layout|icon-image:|widgets-by-tab$|removed-organizers$|widget-preferences$)/.test(
      key,
    )
  )
    return 'desktop'
  return 'widgets'
}
export function countGroups(payload: ItabBackupPayload) {
  const counts = { settings: 0, desktop: 0, widgets: 0 }
  for (const key of [...Object.keys(payload.localStorage), ...Object.keys(payload.indexedDB)])
    counts[groupOf(key)]++
  return counts
}
export function mergeSelection(
  before: ItabBackupPayload,
  incoming: ItabBackupPayload,
  selected: BackupGroup[],
) {
  const counts = countGroups(incoming)
  if (!selected.length || selected.some((group) => !groups.includes(group) || !counts[group]))
    throw new Error('请选择备份中存在的数据组')
  function merge<T>(local: Record<string, T>, remote: Record<string, T>) {
    return Object.fromEntries([
      ...Object.entries(local).filter(([key]) => !selected.includes(groupOf(key))),
      ...Object.entries(remote).filter(([key]) => selected.includes(groupOf(key))),
    ])
  }
  return {
    ...incoming,
    localStorage: merge(before.localStorage, incoming.localStorage),
    indexedDB: merge(before.indexedDB, incoming.indexedDB),
  }
}
export function bytes(value: unknown) {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength
}
export function formatBytes(n: number) {
  return n < 1024
    ? `${n} B`
    : n < 1048576
      ? `${(n / 1024).toFixed(1)} KB`
      : `${(n / 1048576).toFixed(2)} MB`
}
