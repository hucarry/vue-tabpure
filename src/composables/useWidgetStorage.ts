import {
  generation,
  exclusive,
  same,
  mergeChanges,
  snapshot as cloneSnapshot,
} from '../utils/storageCoordinator'
import { mergeNotes } from '../utils/mergeNotes'
import { deferWrite, clearPending } from '../utils/storageAdapter'
import { computed, ref, watch, getCurrentScope, onScopeDispose, type Ref } from 'vue'
import { schemaRegistry } from '../utils/schemaRegistry'
import { getStorageItem, setJsonStorage, hasPendingWrite } from '../utils/storageAdapter'
import {
  getWidgetIndexedDbValue,
  isWidgetIndexedDbSupported,
  setWidgetIndexedDbValue,
} from '../utils/widgetIndexedDb'
import { logError, logWarn } from '../utils/errorTracking'
import { useWidgetRuntime } from './useWidgetRuntime'

/**
 * Widget 存储选项
 */
export interface WidgetStorageOptions<T = unknown> {
  /** Widget 实例 ID，用于实例隔离 */
  widgetId?: string
  preview?: boolean
  syncTabs?: boolean
  /** 存储作用域：widget=按实例隔离，global=全局共享 */
  scope?: 'widget' | 'global'
  /** 数据迁移函数，用于版本升级时的数据转换 */
  migrate?: (oldData: unknown) => T
  /** 防抖延迟（毫秒），减少频繁写入 */
  debounce?: number
  /** 存储媒介驱动：localStorage（默认）或 indexedDB（异步大容量） */
  driver?: 'localStorage' | 'indexedDB'
}

const memoryStore = new Map<string, unknown>()
const pendingWrites = new Map<string, Promise<void>>()

const scheduled = new Set<() => void>()
export function hasWidgetEdits() {
  return scheduled.size > 0 || pendingWrites.size > 0
}
export async function flushWidgetWrites() {
  for (const save of [...scheduled]) save()
  await Promise.all([...pendingWrites.values()])
}

export function useWidgetStorage<T>(
  baseKey: string,
  defaultValue: T,
  options?: WidgetStorageOptions<T>,
): Ref<T> {
  return useWidgetStorageState(baseKey, defaultValue, options).data
}

export function useWidgetStorageState<T>(
  baseKey: string,
  defaultValue: T,
  options?: WidgetStorageOptions<T>,
) {
  const opened = generation()
  const runtime = useWidgetRuntime()
  const key = getFinalKey(baseKey, options)
  const migrate = (options?.migrate ?? schemaRegistry[baseKey]?.migrate) as
    | ((value: unknown) => T)
    | undefined
  const preview = options?.preview === true
  const useDb = !preview && options?.driver === 'indexedDB' && isWidgetIndexedDbSupported()
  const data = ref(preview ? defaultValue : loadFromStorage(key, defaultValue, migrate)) as Ref<T>
  let rawBase = getStorageItem(key)
  let base = options?.syncTabs ? cloneSnapshot(data.value) : defaultValue
  // A page can disappear before its last asynchronous transaction commits.
  const journalKey = `tabpure:pending:${key}`
  let journal = !preview && options?.driver === 'indexedDB' ? getStorageItem(journalKey) : null
  if (journal !== null) {
    try {
      const draft = JSON.parse(journal) as T
      data.value = migrate ? migrate(draft) : draft
    } catch {
      journal = null
    }
  }
  const loading = ref(useDb)
  if (runtime && useDb) runtime.loading.value = true
  const saving = ref(false)
  const failed = ref(false)
  const status = computed(() =>
    loading.value
      ? '读取中'
      : saving.value
        ? '保存中'
        : failed.value || hasPendingWrite(key)
          ? '保存失败'
          : '已保存',
  )
  let dirty = false
  let hydrating = false
  let revision = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let database = useDb
  const signal = `tabpure:changed:${key}`
  const fallbackKey = `itab-widget-local:${key}`
  function save() {
    clearTimeout(timer)
    scheduled.delete(save)
    if (!dirty || preview) return
    dirty = false
    const version = revision
    let snapshot: T
    try {
      snapshot = JSON.parse(JSON.stringify(data.value)) as T
    } catch (error) {
      if (runtime) runtime.error.value = '组件数据序列化失败'
      failed.value = true
      saving.value = false
      logError('无法保存小组件', error as Error)
      return
    }
    const original = snapshot
    const shared = options?.syncTabs && !baseKey.startsWith('itab-pomodoro-state')
    function merge(remote: T | undefined) {
      if (!shared || remote === undefined || same(remote, base)) return
      snapshot = (
        baseKey === 'itab-notes' &&
        Array.isArray(base) &&
        Array.isArray(snapshot) &&
        Array.isArray(remote)
          ? mergeNotes(base, snapshot, remote)
          : mergeChanges(base, snapshot, remote)
      ) as T
    }
    memoryStore.set(key, original)
    const finished = () => {
      if (shared && !hasPendingWrite(key)) {
        if (revision === version || same(original, snapshot)) rawBase = getStorageItem(key)
        base = revision === version ? snapshot : original
        if (revision === version && !same(data.value, snapshot)) {
          hydrating = true
          try {
            data.value = cloneSnapshot(snapshot)
          } finally {
            hydrating = false
          }
        }
      }
      if (revision !== version) return
      if (journal !== null && !hasPendingWrite(key) && getStorageItem(journalKey) === journal) {
        try {
          localStorage.removeItem(journalKey)
          journal = null
        } catch {
          /* retain the recovery copy */
        }
      }
      if (!hasPendingWrite(key) && memoryStore.get(key) === original) memoryStore.delete(key)
      saving.value = false
      if (options?.syncTabs && options.driver === 'indexedDB' && !hasPendingWrite(key)) {
        try {
          localStorage.setItem(signal, `${Date.now()}-${Math.random()}`)
        } catch {
          /* sync is optional */
        }
      }
    }
    function failure() {
      if (version !== revision) return
      failed.value = true
      saving.value = false
      deferWrite(key, () => {
        void flush()
      })
    }
    const local = () => {
      if (generation() !== opened) return failure()
      const raw = getStorageItem(key)
      if (shared && raw !== rawBase && raw !== null) {
        try {
          merge(JSON.parse(raw))
        } catch {
          return failure()
        }
      }
      saveToLocalStorage(key, snapshot)
      if (hasPendingWrite(key)) return failure()
      if (options?.driver === 'indexedDB' && !setJsonStorage(fallbackKey, true)) return failure()
      finished()
    }
    if (!database && !pendingWrites.has(key) && !(shared && navigator.locks)) {
      local()
      return
    }
    const commit = async () => {
      if (generation() !== opened) return failure()
      if (database) {
        try {
          if (
            shared &&
            !(getStorageItem(fallbackKey) === 'true' && getStorageItem(key) === rawBase)
          ) {
            const latest =
              getStorageItem(fallbackKey) === 'true'
                ? (JSON.parse(localStorage.getItem(key) ?? 'null') ?? undefined)
                : await getWidgetIndexedDbValue<T>(key)
            merge(latest)
          }
          await setWidgetIndexedDbValue(key, snapshot)
          if (getStorageItem(fallbackKey) === 'true' && !setJsonStorage(fallbackKey, false))
            return failure()
          clearPending(key)
          finished()
          return
        } catch (error) {
          if (runtime) runtime.error.value = '本地数据读取失败'
          database = false
          logWarn(`IndexedDB 写入失败，改用本地存储 ${key}`, { error: String(error) })
        }
      }
      local()
    }
    const write = (pendingWrites.get(key) ?? Promise.resolve())
      .then(() => exclusive(commit))
      .catch(failure)
    pendingWrites.set(key, write)
    void write.finally(() => {
      if (pendingWrites.get(key) === write) pendingWrites.delete(key)
    })
  }
  function flush() {
    if (failed.value || hasPendingWrite(key)) {
      dirty = true
      failed.value = false
      saving.value = true
    }
    save()
    return pendingWrites.get(key) ?? Promise.resolve()
  }
  if (!preview)
    watch(
      data,
      () => {
        if (hydrating) return
        revision++
        dirty = true
        saving.value = true
        failed.value = false
        if (options?.debounce) {
          clearTimeout(timer)
          scheduled.add(save)
          timer = setTimeout(save, options.debounce)
        } else save()
      },
      { deep: true, flush: 'sync' },
    )
  if (!preview && getCurrentScope()) {
    let readId = 0
    async function receive(event: StorageEvent) {
      if (
        generation() !== opened ||
        event.key !== (options?.driver === 'indexedDB' ? signal : key) ||
        saving.value ||
        failed.value ||
        hasPendingWrite(key)
      )
        return
      const id = ++readId
      const before = revision
      try {
        const value =
          database && getStorageItem(fallbackKey) !== 'true'
            ? await getWidgetIndexedDbValue<T>(key)
            : loadFromStorage(key, defaultValue)
        if (id !== readId || before !== revision || value === undefined) return
        hydrating = true
        data.value = migrate ? migrate(value) : value
        if (options?.syncTabs) {
          base = cloneSnapshot(data.value)
          rawBase = getStorageItem(key)
        }
      } catch (error) {
        if (runtime) runtime.error.value = '本地数据读取失败'
        logWarn('无法读取其他标签页的更改', { error: String(error) })
      } finally {
        hydrating = false
      }
    }
    if (options?.syncTabs) window.addEventListener('storage', receive)
    function onPageHide() {
      if (generation() !== opened) return
      if (saving.value && database) {
        try {
          const raw = JSON.stringify(data.value)
          localStorage.setItem(journalKey, raw)
          journal = raw
        } catch {
          /* still flush the queued write below */
        }
      }
      save()
    }
    window.addEventListener('pagehide', onPageHide)
    if (runtime) runtime.loading.value = false
    onScopeDispose(() => {
      readId++
      window.removeEventListener('storage', receive)
      window.removeEventListener('pagehide', onPageHide)
      save()
    })
  }
  async function hydrate() {
    try {
      const previous = pendingWrites.get(key)
      if (previous) await previous
      const fallback = getStorageItem(fallbackKey) === 'true' && getStorageItem(key) !== null
      const value = fallback ? undefined : await getWidgetIndexedDbValue<T>(key)
      if (revision || hasPendingWrite(key)) return
      if (value !== undefined) {
        hydrating = true
        try {
          data.value = migrate ? migrate(value) : value
          if (options?.syncTabs) {
            base = cloneSnapshot(data.value)
            rawBase = getStorageItem(key)
          }
        } finally {
          hydrating = false
        }
      }
      if (
        value === undefined &&
        (getStorageItem(key) !== null ||
          (baseKey === 'itab-notes' && Array.isArray(data.value) && data.value.length))
      ) {
        dirty = true
        saving.value = true
        save()
      }
    } catch (error) {
      if (runtime) runtime.error.value = '本地数据读取失败'
      database = false
      logWarn(`IndexedDB 读取失败，改用本地存储 ${key}`, { error: String(error) })
      if (revision) {
        dirty = true
        save()
      }
    } finally {
      loading.value = false
      if (runtime) runtime.loading.value = false
    }
  }
  if (journal !== null) {
    loading.value = false
    if (runtime) runtime.loading.value = false
    dirty = true
    saving.value = true
    save()
  } else if (useDb) void hydrate()
  else if (runtime) runtime.loading.value = false
  return { data, loading, status, flush }
}

/**
 * 计算最终的存储 key
 */
function getFinalKey(baseKey: string, options?: WidgetStorageOptions<unknown>): string {
  if (options?.widgetId && options?.scope !== 'global') {
    return `${baseKey}-${options.widgetId}`
  }
  return baseKey
}

/**
 * 从 localStorage (或 memoryStore 内存暂存) 加载数据
 */
function loadFromStorage<T>(key: string, defaultValue: T, migrateFn?: (oldData: unknown) => T): T {
  try {
    // 优先尝试从内存，防止 localStorage 完全被禁用抛错
    if ((pendingWrites.has(key) || hasPendingWrite(key)) && memoryStore.has(key)) {
      return memoryStore.get(key) as T
    }

    const raw = getStorageItem(key)
    let parsed = (raw !== null ? JSON.parse(raw) : defaultValue) as T

    // 应用数据迁移
    if (migrateFn) {
      parsed = migrateFn(parsed)
    }

    return parsed
  } catch (e) {
    logWarn(`Failed to load from key "${key}" via localStorage`, { error: String(e) })
    return defaultValue
  }
}

/**
 * 保存到 localStorage 的安全包装器（异常捕获）
 */
function saveToLocalStorage(key: string, value: unknown): void {
  try {
    if (!setJsonStorage(key, value)) {
      throw new Error('localStorage write failed')
    }
  } catch (e) {
    logError(
      `Failed to save to localStorage key "${key}" (Memory fallback active)`,
      e instanceof Error ? e : new Error(String(e)),
    )
  }
}
