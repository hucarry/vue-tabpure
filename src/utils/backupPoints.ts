import { createStore, get, update } from 'idb-keyval'
import { packBackupContainer } from './backupCrypto'
import type { ItabBackupPayload } from './backupSync'
import { createUniqueId } from './id'

interface Point {
  id: string
  label: string
  time: string
  bytes: Uint8Array
}
let store: ReturnType<typeof createStore> | undefined
function database() {
  if (typeof indexedDB === 'undefined') throw new Error('无法使用 IndexedDB 保存本地恢复点')
  return (store ??= createStore('tabpure-recovery', 'snapshots'))
}
async function read() {
  return (await get<Point[]>('recent', database())) ?? []
}
export async function listPoints() {
  return (await read()).map(({ id, label, time, bytes }) => ({
    id,
    label,
    time,
    size: bytes.byteLength,
  }))
}
export async function readPoint(id: string) {
  const point = (await read()).find((point) => point.id === id)
  if (!point) throw new Error('恢复点已过期或已删除，请刷新列表')
  return point.bytes
}
export async function deletePoint(id: string) {
  await update<Point[]>(
    'recent',
    (points) => (points ?? []).filter((point) => point.id !== id),
    database(),
  )
}
export async function savePoint(payload: ItabBackupPayload, label: string) {
  if (!Object.keys(payload.localStorage).length && !Object.keys(payload.indexedDB).length)
    throw new Error('当前没有可保存的数据')
  const point = {
    id: createUniqueId('backup'),
    time: payload.exportedAt,
    label,
    bytes: await packBackupContainer(payload),
  }
  try {
    await update<Point[]>('recent', (points) => [point, ...(points ?? [])].slice(0, 5), database())
  } catch {
    throw new Error('本地恢复点保存失败，请检查存储空间。未覆盖现有数据。')
  }
  return point.id
}
