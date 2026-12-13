import { ref, watch, type Ref } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import { schemaRegistry } from '../utils/schemaRegistry'
import { getStorageItem, setJsonStorage } from '../utils/storageAdapter'
import {
  getWidgetIndexedDbValue,
  isWidgetIndexedDbSupported,
  setWidgetIndexedDbValue,
} from '../utils/widgetIndexedDb'
import { logError, logWarn } from '../utils/errorTracking'

/**
 * Widget 存储选项
 */
export interface WidgetStorageOptions<T = unknown> {
  /** Widget 实例 ID，用于实例隔离 */
  widgetId?: string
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

/**
 * 响应式 Widget 存储 Hook，支持同步 localStorage 或异步 indexedDB，并支持安全降级机制
 */
export function useWidgetStorage<T>(
  baseKey: string,
  defaultValue: T,
  options?: WidgetStorageOptions<T>,
): Ref<T> {
  const finalKey = getFinalKey(baseKey, options)
  const migrateFn = (options?.migrate ?? schemaRegistry[baseKey]?.migrate) as
    | ((oldData: unknown) => T)
    | undefined
  // 按当前实例判断支持情况，单个数据库操作失败不影响其他组件。
  let activeDriver = options?.driver || 'localStorage'
  if (activeDriver === 'indexedDB' && !isWidgetIndexedDbSupported()) {
    activeDriver = 'localStorage'
  }

  const data = ref<T>(loadFromStorage(finalKey, defaultValue, migrateFn)) as Ref<T>
  let hasLocalChanges = false
  let isHydrating = false

  const save = () => {
    // 在排队前拍摄快照，避免 Vue Proxy 克隆失败或后续编辑改变待写入值。
    let snapshot: T
    try {
      snapshot = JSON.parse(JSON.stringify(data.value)) as T
    } catch (error) {
      logError(`Failed to serialize storage key "${finalKey}"`, error as Error)
      return
    }
    memoryStore.set(finalKey, snapshot)

    if (activeDriver === 'localStorage' && !pendingWrites.has(finalKey)) {
      saveToLocalStorage(finalKey, snapshot)
      return
    }

    const write = (pendingWrites.get(finalKey) ?? Promise.resolve()).then(async () => {
      if (activeDriver === 'indexedDB') {
        try {
          await setWidgetIndexedDbValue(finalKey, snapshot)
          return
        } catch (error) {
          logWarn(`Failed to save to IndexedDB key "${finalKey}", falling back to localStorage`, {
            error: String(error),
          })
          activeDriver = 'localStorage'
        }
      }
      saveToLocalStorage(finalKey, snapshot)
    })
    pendingWrites.set(finalKey, write)
    void write.finally(() => {
      if (pendingWrites.get(finalKey) === write) pendingWrites.delete(finalKey)
    })
  }
  const scheduleSave = options?.debounce && options.debounce > 0
    ? useDebounceFn(save, options.debounce)
    : save

  // 同步记录深层编辑；即使防抖保存还未执行，异步读取也不能覆盖这些修改。
  watch(data, () => {
    if (isHydrating) return
    hasLocalChanges = true
    void scheduleSave()
  }, { deep: true, flush: 'sync' })

  if (activeDriver === 'indexedDB') {
    getWidgetIndexedDbValue<T>(finalKey)
      .then((val) => {
        if (hasLocalChanges) return
        if (val !== undefined) {
          isHydrating = true
          try {
            data.value = migrateFn ? migrateFn(val) : val
          } finally {
            isHydrating = false
          }
        }
        // 将旧 localStorage 数据或迁移后的数据持久化到 IndexedDB。
        if (val === undefined || migrateFn) save()
      })
      .catch((err) => {
        logWarn(`IndexedDB read failed for key "${finalKey}", falling back to localStorage`, {
          error: String(err),
        })
        activeDriver = 'localStorage'
        if (hasLocalChanges) save()
      })
  }

  return data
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
    if (memoryStore.has(key)) {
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
