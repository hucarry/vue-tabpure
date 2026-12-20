import { onScopeDispose, watch, type Ref } from 'vue'
import {
  getRawLocalStorageItem,
  getStorageItem,
  setJsonStorage,
  deferWrite,
} from './storageAdapter'

// A restore supersedes every snapshot already open in other tabs.
export const restoreKey = 'tabpure:restore-generation'
export function generation() {
  return getStorageItem(restoreKey)
}

const writes = new Set<Promise<void>>()
export function hasQueuedWrites() {
  return writes.size > 0
}
export async function drainWrites() {
  while (writes.size) await Promise.all([...writes])
}

// Keep the fallback synchronous for contexts without Web Locks. Every writer still
// re-reads the current snapshot, but separate processes cannot be serialized there.
export function exclusive<T>(run: () => T): T | Promise<Awaited<T>> {
  if (!navigator.locks) return run()
  return navigator.locks.request('tabpure:storage', run) as Promise<Awaited<T>>
}
export function coordinate(run: () => void, failed: () => void) {
  try {
    const result = exclusive(run)
    if (result) {
      const task = result.catch(failed).finally(() => writes.delete(task))
      writes.add(task)
    }
  } catch {
    failed()
  }
}

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
export function snapshot<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
function identity(value: unknown) {
  return record(value) ? (value.id ?? value.i) : value
}

// Apply only changes made since the page's last successful read. Missing members
// of the base are deletions. Keep remote additions and a remote reorder on edits.
export function mergeChanges(base: unknown, local: unknown, remote: unknown): unknown {
  if (same(base, local)) return remote
  if (same(base, remote) || same(local, remote)) return local
  if (base !== undefined && (local === undefined || remote === undefined)) return undefined
  if (record(local) && record(remote) && (record(base) || base === undefined)) {
    const prior = base ?? {}
    const keys = new Set([...Object.keys(local), ...Object.keys(remote)])
    return Object.fromEntries(
      [...keys]
        .map((k) => [k, mergeChanges(prior[k], local[k], remote[k])])
        .filter(([, v]) => v !== undefined),
    )
  }
  if (
    Array.isArray(local) &&
    Array.isArray(remote) &&
    (Array.isArray(base) || base === undefined)
  ) {
    const index = (list: unknown[]) => new Map(list.map((v) => [identity(v), v]))
    const b = index(base ?? []),
      l = index(local),
      r = index(remote)
    if ([b, l, r].some((x) => x.has(undefined))) return local
    const order = [...l.keys()].filter((k) => b.has(k))
    const reordered = !same(
      order,
      [...b.keys()].filter((k) => l.has(k)),
    )
    const ids = new Set(reordered ? [...l.keys(), ...r.keys()] : [...r.keys(), ...l.keys()])
    if (ids.delete('add')) ids.add('add')
    return [...ids]
      .map((id) => mergeChanges(b.get(id), l.get(id), r.get(id)))
      .filter((v) => v !== undefined)
  }
  return local
}

export function persistShared<T>(
  key: string,
  state: Ref<T>,
  read: () => T,
  after?: (value: T, external: boolean) => void,
) {
  const opened = generation()
  let base = snapshot(state.value)
  let raw = getStorageItem(key)
  let queued = false
  function apply(value: T, external = true) {
    base = snapshot(value)
    raw = getStorageItem(key)
    if (!same(state.value, value)) state.value = value
    after?.(value, external)
  }
  function save(force = false) {
    if (queued || (!force && same(base, state.value))) return
    queued = true
    const fail = () => {
      queued = false
      deferWrite(key, () => save(true))
    }
    coordinate(() => {
      queued = false
      if (generation() !== opened) return fail()
      const local = snapshot(state.value)
      const latest = getRawLocalStorageItem(key)
      const next = latest === raw ? local : (mergeChanges(base, local, read()) as T)
      if (!setJsonStorage(key, next)) return fail()
      apply(next, latest !== raw)
    }, fail)
  }
  watch(state, () => save(), { deep: true })
  function receive(event: StorageEvent) {
    if (
      generation() !== opened ||
      event.key !== key ||
      queued ||
      !same(state.value, base) ||
      raw === getStorageItem(key)
    )
      return
    apply(read())
  }
  window.addEventListener('storage', receive)
  onScopeDispose(() => window.removeEventListener('storage', receive))
  return () => save(raw === null)
}
