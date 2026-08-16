import { ref, watch, type Ref } from 'vue'
import { get, set, createStore } from 'idb-keyval'
import { watchDebounced } from '@vueuse/core'
import { schemaRegistry } from '../utils/schemaRegistry'
import { getStorageItem, setJsonStorage } from '../utils/storageAdapter'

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

const DB_NAME = 'itab-widgets-db'
const STORE_NAME = 'widget-store'

let customStore: ReturnType<typeof createStore> | null = null
const getCustomStore = () => {
  if (!customStore && typeof indexedDB !== 'undefined') {
    customStore = createStore(DB_NAME, STORE_NAME)
  }
  return customStore
}

let isIDBSupported = typeof indexedDB !== 'undefined'
const memoryStore = new Map<string, unknown>()

async function getIDBValue<T>(key: string): Promise<T | undefined> {
  const store = getCustomStore()
  if (!store || !isIDBSupported) {
    throw new Error('IndexedDB is not supported')
  }
  return await get<T>(key, store)
}

async function setIDBValue<T>(key: string, value: T): Promise<void> {
  const store = getCustomStore()
  if (!store || !isIDBSupported) {
    throw new Error('IndexedDB is not supported')
  }
  await set(key, value, store)
}

/**
 * 响应式 Widget 存储 Hook，支持同步 localStorage 或异步 indexedDB，并支持安全降级机制
 */
export function useWidgetStorage<T>(
  baseKey: string,
  defaultValue: T,
  options?: WidgetStorageOptions<T>
): Ref<T> {
  const finalKey = getFinalKey(baseKey, options)
  const migrateFn = (options?.migrate ?? schemaRegistry[baseKey]?.migrate) as
    | ((oldData: unknown) => T)
    | undefined
  const processEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
  const isTest = processEnv?.NODE_ENV === 'test'

  // 判断当前驱动类型，若 IndexedDB 失败或在测试环境中未配置，降级回退
  let activeDriver = options?.driver || 'localStorage'
  if (activeDriver === 'indexedDB' && (!isIDBSupported || isTest)) {
    activeDriver = 'localStorage'
  }

  const isIDB = activeDriver === 'indexedDB'

  // 1. 初始化状态
  const data = ref<T>(isIDB ? defaultValue : loadFromStorage(finalKey, defaultValue, migrateFn)) as Ref<T>

  // 2. 如果是 IndexedDB，触发异步加载并附带 localStorage/Memory 容错读取
  if (isIDB) {
    getIDBValue<T>(finalKey)
      .then((val) => {
        let parsed = val !== undefined ? val : loadFromStorage(finalKey, defaultValue, migrateFn)
        if (migrateFn) {
          parsed = migrateFn(parsed)
        }
        data.value = parsed
      })
      .catch((err) => {
        console.warn(`[useWidgetStorage] IndexedDB read failed for key "${finalKey}", falling back to localStorage:`, err)
        isIDBSupported = false
        let parsed = loadFromStorage(finalKey, defaultValue, migrateFn)
        if (migrateFn) {
          parsed = migrateFn(parsed)
        }
        data.value = parsed
      })
  }

  // 3. 监听变化并自动保存
  setupAutoSave(data, finalKey, { ...options, driver: activeDriver })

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
function loadFromStorage<T>(
  key: string,
  defaultValue: T,
  migrateFn?: (oldData: unknown) => T
): T {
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
    console.warn(`[useWidgetStorage] Failed to load from key "${key}" via localStorage:`, e)
    return defaultValue
  }
}

/**
 * 设置自动保存监听器
 */
function setupAutoSave<T>(
  data: Ref<T>,
  key: string,
  options?: WidgetStorageOptions<T>
): void {
  const saveAction = (newValue: T) => {
    saveData(key, newValue, options?.driver)
  }

  if (options?.debounce && options.debounce > 0) {
    watchDebounced(data, saveAction, { deep: true, debounce: options.debounce })
  } else {
    watch(data, saveAction, { deep: true })
  }
}

/**
 * 保存数据到指定存储介质，具备自动降级策略
 */
function saveData(key: string, value: unknown, driver?: 'localStorage' | 'indexedDB'): void {
  const processEnv = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env
  const isTest = processEnv?.NODE_ENV === 'test'

  // 更新内存缓存，保持数据最新
  memoryStore.set(key, value)

  if (driver === 'indexedDB' && !isTest && isIDBSupported) {
    // 使用深拷贝断开 Vue Proxy 的关联，防止 structuredClone 克隆异常
    const pureVal = JSON.parse(JSON.stringify(value))
    setIDBValue(key, pureVal).catch((e) => {
      console.warn(`[useWidgetStorage] Failed to save to IndexedDB key "${key}", falling back to localStorage:`, e)
      isIDBSupported = false
      saveToLocalStorage(key, value)
    })
  } else {
    saveToLocalStorage(key, value)
  }
}

/**
 * 保存到 localStorage 的安全包装器（异常捕获）
 */
function saveToLocalStorage(key: string, value: unknown): void {
  try {
    setJsonStorage(key, value)
  } catch (e) {
    console.error(`[useWidgetStorage] Failed to save to localStorage key "${key}" (Memory fallback active):`, e)
  }
}
