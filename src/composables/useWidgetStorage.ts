import {
  generation,
  exclusive,
  same,
  mergeChanges,
  snapshot as cloneSnapshot,
} from '../utils/storageCoordinator'
import { mergeNotes } from '../utils/mergeNotes'
import { deferWrite, clearPending, mirrorStoredValue } from '../utils/storageAdapter'
import { computed, readonly, ref, watch, getCurrentScope, onScopeDispose, type Ref } from 'vue'
import {
  assertStoredWidgetVersion,
  migrateStoredWidgetValue,
  WidgetSchemaError,
} from '../utils/schemaRegistry'
import {
  protectWidgetStorage,
  clearWidgetStorageIssue,
  type WidgetStorageProblem,
} from '../utils/widgetStorageProtection'
import {
  getSchemaVersionKey,
  getStorageItem,
  setStorageItem,
  setJsonStorage,
  hasPendingWrite,
  getRawLocalStorageItem,
  setRawLocalStorageItem,
  removeRawLocalStorageItem,
} from '../utils/storageAdapter'
import {
  getWidgetIndexedDbValue,
  isWidgetIndexedDbSupported,
  setWidgetIndexedDbValue,
} from '../utils/widgetIndexedDb'
import { logError, logWarn } from '../utils/errorTracking'
import { useWidgetRuntime, useWidgetContext } from './useWidgetRuntime'
import { scheduleStorageFlush, trackStorageWrite } from '../utils/storageRuntime'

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
  /** Feature-owned schema rules for migration and persisted shape validation. */
  schema?: import('../utils/schemaRegistry').SchemaConfig
  /** 防抖延迟（毫秒），减少频繁写入 */
  debounce?: number
  /** 存储媒介驱动：localStorage（默认）或 indexedDB（异步大容量） */
  driver?: 'localStorage' | 'indexedDB'
}

const memoryStore = new Map<string, unknown>()
const pendingWrites = new Map<string, Promise<void>>()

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
  const context = useWidgetContext()
  const preview = context?.preview === true || options?.preview === true
  const opened = preview ? 0 : generation()
  const runtime = useWidgetRuntime()
  const key = getFinalKey(baseKey, { ...options, widgetId: context?.widgetId ?? options?.widgetId })
  const migrate = options?.migrate
  const readData = (value: unknown) =>
    migrateStoredWidgetValue<T>(baseKey, value, migrate, key, options?.schema)
  const useDb = !preview && options?.driver === 'indexedDB' && isWidgetIndexedDbSupported()
  const protectedData = ref(false)
  const readError = ref('')
  const loading = ref(useDb)
  const saving = ref(false)
  const failed = ref(false)
  function protect(error: unknown, problem?: WidgetStorageProblem) {
    const issue = protectWidgetStorage(
      key,
      error,
      error instanceof WidgetSchemaError ? error.kind : problem,
    )
    protectedData.value = true
    readError.value = issue.reason
    loading.value = false
    saving.value = false
    clearPending(key)
    // Retry the whole guarded save, never a stale schema or routing marker.
    clearPending(getSchemaVersionKey(key))
    clearPending('itab-widget-local:' + key)
    if (runtime) {
      runtime.protected.value = true
      runtime.error.value = issue.reason
      runtime.retry.value = undefined
    }
    logWarn('已保护无法安全读取的小组件数据', { key, problem: issue.problem })
  }
  let initial = defaultValue
  if (!preview) {
    try {
      assertStoredWidgetVersion(baseKey, key, options?.schema)
      initial = loadFromStorage(key, defaultValue, readData)
      clearWidgetStorageIssue(key)
    } catch (error) {
      protect(error)
    }
  }
  const state = ref(initial) as Ref<T>
  const data = computed({
    get: () =>
      protectedData.value && state.value && typeof state.value === 'object'
        ? (readonly(state.value as object) as T)
        : state.value,
    set: (value: T) => {
      if (!protectedData.value) state.value = value
    },
  }) as Ref<T>
  let rawBase = preview ? null : getStorageItem(key)
  let base = options?.syncTabs ? cloneSnapshot(data.value) : defaultValue
  // A page can disappear before its last asynchronous transaction commits.
  const journalKey = `tabpure:pending:${key}`
  let journal: string | null = null
  if (!preview && !protectedData.value && options?.driver === 'indexedDB') {
    try {
      journal = getRawLocalStorageItem(journalKey)
    } catch (error) {
      protect(error)
    }
  }
  if (journal !== null) {
    try {
      const draft = JSON.parse(journal) as T
      data.value = readData(draft)
    } catch (error) {
      protect(error)
    }
  }
  const finishLoad = useDb && !protectedData.value ? runtime?.beginLoad() : undefined
  let disposed = false
  const status = computed(() =>
    protectedData.value
      ? '数据已保护'
      : loading.value
        ? '读取中'
        : saving.value
          ? '保存中'
          : failed.value || (!preview && hasPendingWrite(key))
            ? '保存失败'
            : '已保存',
  )
  let dirty = false
  let hydrating = false
  let revision = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let unscheduleFlush: (() => void) | undefined
  let database = useDb
  const signal = `tabpure:changed:${key}`
  const fallbackKey = `itab-widget-local:${key}`
  function canWrite() {
    if (protectedData.value) return false
    try {
      assertStoredWidgetVersion(baseKey, key, options?.schema)
      const raw = getRawLocalStorageItem(key)
      if (raw !== null) readData(JSON.parse(raw))
      const draft = options?.driver === 'indexedDB' ? getRawLocalStorageItem(journalKey) : null
      if (draft !== null) readData(JSON.parse(draft))
      return true
    } catch (error) {
      protect(error)
      return false
    }
  }
  function save() {
    clearTimeout(timer)
    unscheduleFlush?.()
    unscheduleFlush = undefined
    if (!dirty || preview || !canWrite()) return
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
          removeRawLocalStorageItem(journalKey)
          journal = null
        } catch {
          /* retain the recovery copy */
        }
      }
      if (!hasPendingWrite(key) && memoryStore.get(key) === original) memoryStore.delete(key)
      saving.value = false
      if (options?.syncTabs && options.driver === 'indexedDB' && !hasPendingWrite(key)) {
        try {
          setRawLocalStorageItem(signal, `${Date.now()}-${Math.random()}`)
        } catch {
          /* sync is optional */
        }
      }
    }
    function failure() {
      if (protectedData.value) return
      if (version !== revision) return
      failed.value = true
      saving.value = false
      deferWrite(key, () => {
        void flush()
      })
    }
    const local = () => {
      if (generation() !== opened) return failure()
      if (!canWrite()) return
      const raw = getRawLocalStorageItem(key)
      if (shared && raw !== rawBase && raw !== null) {
        try {
          merge(readData(JSON.parse(raw)))
        } catch (error) {
          protect(error)
          return
        }
      }
      saveToLocalStorage(key, snapshot)
      if (hasPendingWrite(key)) return failure()
      if (options?.driver === 'indexedDB' && !setStorageItem(fallbackKey, 'true')) return failure()
      if (options?.driver === 'indexedDB') mirrorStoredValue(key)
      finished()
    }
    if (!database && !pendingWrites.has(key) && !(shared && navigator.locks)) {
      local()
      return
    }
    const commit = async () => {
      if (generation() !== opened) return failure()
      if (!canWrite()) return
      if (database) {
        let writingIndexedDb = false
        try {
          const indexedFallback = getStorageItem(fallbackKey) === 'true'
          const latest = indexedFallback
            ? (() => {
                const raw = getRawLocalStorageItem(key)
                return raw === null ? undefined : readData(JSON.parse(raw))
              })()
            : await getWidgetIndexedDbValue<T>(key)
          const validated = latest === undefined ? undefined : readData(latest)
          if (shared && !(indexedFallback && getStorageItem(key) === rawBase)) {
            merge(validated)
          }
          if (!canWrite()) return
          writingIndexedDb = true
          await setWidgetIndexedDbValue(key, snapshot)
          if (getStorageItem(fallbackKey) === 'true' && !setStorageItem(fallbackKey, 'false'))
            return failure()
          clearPending(key)
          finished()
          return
        } catch (error) {
          if (error instanceof WidgetSchemaError || error instanceof SyntaxError) {
            protect(error)
            return
          }
          if (!writingIndexedDb) {
            protect(error, 'data-unavailable')
            return
          }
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
    trackStorageWrite(write)
    void write.finally(() => {
      if (pendingWrites.get(key) === write) pendingWrites.delete(key)
    })
  }
  function flush() {
    if (preview || protectedData.value) return Promise.resolve()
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
        if (hydrating || protectedData.value) return
        revision++
        dirty = true
        saving.value = true
        failed.value = false
        if (options?.debounce) {
          clearTimeout(timer)
          unscheduleFlush ??= scheduleStorageFlush(save)
          timer = setTimeout(save, options.debounce)
        } else save()
      },
      { deep: true, flush: 'sync' },
    )
  if (!preview && getCurrentScope()) {
    let readId = 0
    async function receive(event: StorageEvent) {
      if (generation() !== opened || protectedData.value) return
      if (event.key === `itab-schema-version:${key}`) {
        canWrite()
        return
      }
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
        assertStoredWidgetVersion(baseKey, key, options?.schema)
        const value =
          database && getStorageItem(fallbackKey) !== 'true'
            ? await getWidgetIndexedDbValue<T>(key)
            : loadFromStorage(key, defaultValue, readData)
        if (id !== readId || before !== revision || value === undefined) return
        hydrating = true
        data.value = readData(value)
        if (options?.syncTabs) {
          base = cloneSnapshot(data.value)
          rawBase = getStorageItem(key)
        }
      } catch (error) {
        if (disposed || id !== readId) return
        protect(error)
        logWarn('无法读取其他标签页的更改', { error: String(error) })
      } finally {
        hydrating = false
      }
    }
    if (options?.syncTabs) window.addEventListener('storage', receive)
    function onPageHide() {
      if (generation() !== opened || !canWrite()) return
      if (saving.value && database) {
        try {
          const raw = JSON.stringify(data.value)
          setRawLocalStorageItem(journalKey, raw)
          journal = raw
        } catch {
          /* still flush the queued write below */
        }
      }
      save()
    }
    window.addEventListener('pagehide', onPageHide)
    onScopeDispose(() => {
      disposed = true
      finishLoad?.()
      readId++
      window.removeEventListener('storage', receive)
      window.removeEventListener('pagehide', onPageHide)
      save()
    })
  }
  async function hydrate() {
    try {
      if (protectedData.value) return
      const previous = pendingWrites.get(key)
      if (previous) await previous
      const fallback = getStorageItem(fallbackKey) === 'true' && getStorageItem(key) !== null
      const value = fallback ? undefined : await getWidgetIndexedDbValue<T>(key)
      if (disposed) return
      assertStoredWidgetVersion(baseKey, key, options?.schema)
      // Validate the saved row even when an edit was made while loading.
      // An unreadable row must never be replaced by that edit.
      const stored = value === undefined ? undefined : readData(value)
      if (revision || hasPendingWrite(key)) return
      if (value !== undefined) {
        hydrating = true
        try {
          data.value = stored as T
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
      if (!disposed) protect(error, 'data-unavailable')
    } finally {
      loading.value = false
      finishLoad?.()
    }
  }
  if (protectedData.value) {
    loading.value = false
  } else if (journal !== null) {
    loading.value = false
    finishLoad?.()
    dirty = true
    saving.value = true
    save()
  } else if (useDb) void hydrate()
  return { data, loading, status, flush, protected: protectedData, readError }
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
  // 优先尝试从内存，防止 localStorage 完全被禁用抛错
  if ((pendingWrites.has(key) || hasPendingWrite(key)) && memoryStore.has(key)) {
    return memoryStore.get(key) as T
  }

  const raw = getRawLocalStorageItem(key)
  let parsed = (raw !== null ? JSON.parse(raw) : defaultValue) as T

  // 应用数据迁移
  if (migrateFn) {
    parsed = migrateFn(parsed)
  }

  return parsed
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
