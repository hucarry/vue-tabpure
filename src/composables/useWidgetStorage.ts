import { ref, watch, type Ref } from 'vue'
import { schemaRegistry } from '../utils/schemaRegistry'
import { getStorageItem, setJsonStorage } from '../utils/storageAdapter'

/**
 * Widget 存储选项
 */
export interface WidgetStorageOptions {
  /** Widget 实例 ID，用于实例隔离 */
  widgetId?: string
  /** 存储作用域：widget=按实例隔离，global=全局共享 */
  scope?: 'widget' | 'global'
  /** 数据迁移函数，用于版本升级时的数据转换 */
  migrate?: (oldData: any) => any
  /** 防抖延迟（毫秒），减少频繁写入 */
  debounce?: number
  /** 存储媒介驱动：localStorage（默认）或 indexedDB（异步大容量） */
  driver?: 'localStorage' | 'indexedDB'
}

/**
 * 微型原生 IndexedDB 读写适配器，已增强健壮性与异常检测
 */
const DB_NAME = 'itab-widgets-db'
const STORE_NAME = 'widget-store'

let isIDBSupported = typeof indexedDB !== 'undefined'
const memoryStore = new Map<string, any>()

function getIDBValue(key: string): Promise<any> {
  return new Promise((resolve, reject) => {
    if (!isIDBSupported) {
      reject(new Error('IndexedDB is not supported or marked as failed'))
      return
    }
    try {
      const request = indexedDB.open(DB_NAME, 1)
      
      // 设置超时保护，以防在某些浏览器环境下 open 挂起不响应
      const timeoutId = setTimeout(() => {
        isIDBSupported = false
        reject(new Error('IndexedDB open timeout'))
      }, 150)

      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE_NAME)
      }
      request.onsuccess = () => {
        clearTimeout(timeoutId)
        const db = request.result
        try {
          const tx = db.transaction(STORE_NAME, 'readonly')
          const store = tx.objectStore(STORE_NAME)
          const getReq = store.get(key)
          getReq.onsuccess = () => resolve(getReq.result)
          getReq.onerror = () => reject(getReq.error)
        } catch (e) {
          reject(e)
        }
      }
      request.onerror = () => {
        clearTimeout(timeoutId)
        isIDBSupported = false
        reject(request.error)
      }
    } catch (e) {
      isIDBSupported = false
      reject(e)
    }
  })
}

function setIDBValue(key: string, value: any): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!isIDBSupported) {
      reject(new Error('IndexedDB is not supported or marked as failed'))
      return
    }
    try {
      const request = indexedDB.open(DB_NAME, 1)
      
      const timeoutId = setTimeout(() => {
        isIDBSupported = false
        reject(new Error('IndexedDB open timeout'))
      }, 150)

      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE_NAME)
      }
      request.onsuccess = () => {
        clearTimeout(timeoutId)
        const db = request.result
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite')
          const store = tx.objectStore(STORE_NAME)
          store.put(value, key)
          tx.oncomplete = () => resolve()
          tx.onerror = () => reject(tx.error)
        } catch (e) {
          reject(e)
        }
      }
      request.onerror = () => {
        clearTimeout(timeoutId)
        isIDBSupported = false
        reject(request.error)
      }
    } catch (e) {
      isIDBSupported = false
      reject(e)
    }
  })
}

/**
 * 响应式 Widget 存储 Hook，支持同步 localStorage 或异步 indexedDB，并支持安全降级机制
 */
export function useWidgetStorage<T>(
  baseKey: string,
  defaultValue: T,
  options?: WidgetStorageOptions
): Ref<T> {
  const finalKey = getFinalKey(baseKey, options)
  const migrateFn = options?.migrate || schemaRegistry[baseKey]?.migrate
  const isTest = typeof (globalThis as any).process !== 'undefined' && (globalThis as any).process.env?.NODE_ENV === 'test'
  
  // 判断当前驱动类型，若 IndexedDB 失败，自动降级回退到 localStorage
  let activeDriver = options?.driver || 'localStorage'
  if (activeDriver === 'indexedDB' && (!isIDBSupported || isTest)) {
    activeDriver = 'localStorage'
  }

  const isIDB = activeDriver === 'indexedDB'

  // 1. 初始化状态
  // 如果是 IndexedDB 驱动，首帧使用 defaultValue，后续异步覆盖；若在 localStorage，立即读取
  const data = ref<T>(isIDB ? defaultValue : loadFromStorage(finalKey, defaultValue, migrateFn)) as Ref<T>

  // 2. 如果是 IndexedDB，触发异步加载并附带 localStorage/Memory 容错读取
  if (isIDB) {
    getIDBValue(finalKey)
      .then((val) => {
        let parsed = val !== undefined ? val : loadFromStorage(finalKey, defaultValue, migrateFn)
        if (migrateFn) {
          parsed = migrateFn(parsed)
        }
        data.value = parsed
      })
      .catch((err) => {
        console.warn(`[useWidgetStorage] IndexedDB read failed for key "${finalKey}", falling back to localStorage:`, err)
        // 标记并降级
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
function getFinalKey(baseKey: string, options?: WidgetStorageOptions): string {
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
  migrateFn?: (oldData: any) => any
): T {
  try {
    // 优先尝试从内存，防止 localStorage 完全被禁用抛错
    if (memoryStore.has(key)) {
      return memoryStore.get(key)
    }

    const raw = getStorageItem(key)
    let parsed = raw !== null ? JSON.parse(raw) : defaultValue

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
  options?: WidgetStorageOptions
): void {
  let saveTimer: number | undefined

  watch(
    data,
    (newValue) => {
      if (options?.debounce) {
        // 防抖模式
        clearTimeout(saveTimer)
        saveTimer = window.setTimeout(() => {
          saveData(key, newValue, options.driver)
        }, options.debounce)
      } else {
        // 立即保存
        saveData(key, newValue, options?.driver)
      }
    },
    { deep: true }
  )
}

/**
 * 保存数据到指定存储介质，具备自动降级策略
 */
function saveData(key: string, value: any, driver?: 'localStorage' | 'indexedDB'): void {
  const isTest = typeof (globalThis as any).process !== 'undefined' && (globalThis as any).process.env?.NODE_ENV === 'test'
  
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
function saveToLocalStorage(key: string, value: any): void {
  try {
    setJsonStorage(key, value)
  } catch (e) {
    console.error(`[useWidgetStorage] Failed to save to localStorage key "${key}" (Memory fallback active):`, e)
  }
}
