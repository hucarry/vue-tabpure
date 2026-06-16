import { ref, watch, type Ref } from 'vue'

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
 * 微型原生 IndexedDB 读写适配器，避免引入外部依赖
 */
const DB_NAME = 'itab-widgets-db'
const STORE_NAME = 'widget-store'

function getIDBValue(key: string): Promise<any> {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1)
      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE_NAME)
      }
      request.onsuccess = () => {
        const db = request.result
        try {
          const tx = db.transaction(STORE_NAME, 'readonly')
          const store = tx.objectStore(STORE_NAME)
          const getReq = store.get(key)
          getReq.onsuccess = () => resolve(getReq.result)
          getReq.onerror = () => resolve(undefined)
        } catch {
          resolve(undefined)
        }
      }
      request.onerror = () => resolve(undefined)
    } catch {
      resolve(undefined)
    }
  })
}

function setIDBValue(key: string, value: any): Promise<void> {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1)
      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE_NAME)
      }
      request.onsuccess = () => {
        const db = request.result
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite')
          const store = tx.objectStore(STORE_NAME)
          store.put(value, key)
          tx.oncomplete = () => resolve()
          tx.onerror = () => resolve()
        } catch {
          resolve()
        }
      }
      request.onerror = () => resolve()
    } catch {
      resolve()
    }
  })
}

/**
 * 响应式 Widget 存储 Hook，支持同步 localStorage 或异步 indexedDB
 *
 * @example
 * // 全局共享数据 (localStorage)
 * const items = useWidgetStorage('todo-items', [])
 *
 * @example
 * // 按实例隔离且使用 IndexedDB
 * const notes = useWidgetStorage('itab-notes', [], {
 *   widgetId: props.widgetId,
 *   driver: 'indexedDB',
 *   debounce: 300
 * })
 */
export function useWidgetStorage<T>(
  baseKey: string,
  defaultValue: T,
  options?: WidgetStorageOptions
): Ref<T> {
  const finalKey = getFinalKey(baseKey, options)
  const isTest = typeof (globalThis as any).process !== 'undefined' && (globalThis as any).process.env?.NODE_ENV === 'test'
  const isIDB = options?.driver === 'indexedDB' && !isTest

  // 1. 初始化状态
  // 如果是 IndexedDB 驱动，首帧直接使用 defaultValue，后续通过异步读取进行覆盖
  const data = ref<T>(isIDB ? defaultValue : loadFromStorage(finalKey, defaultValue, options)) as Ref<T>

  // 2. 如果是 IndexedDB，触发异步加载
  if (isIDB) {
    getIDBValue(finalKey).then((val) => {
      let parsed = val !== undefined ? val : defaultValue
      if (options?.migrate) {
        parsed = options.migrate(parsed)
      }
      data.value = parsed
    })
  }

  // 3. 监听变化并自动保存
  setupAutoSave(data, finalKey, options)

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
 * 从 localStorage 加载数据
 */
function loadFromStorage<T>(
  key: string,
  defaultValue: T,
  options?: WidgetStorageOptions
): T {
  try {
    const raw = localStorage.getItem(key)
    let parsed = raw !== null ? JSON.parse(raw) : defaultValue

    // 应用数据迁移
    if (options?.migrate) {
      parsed = options.migrate(parsed)
    }

    return parsed
  } catch (e) {
    console.warn(`[useWidgetStorage] Failed to load from key "${key}":`, e)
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
 * 保存数据到指定物理存储介质
 */
function saveData(key: string, value: any, driver?: 'localStorage' | 'indexedDB'): void {
  const isTest = typeof (globalThis as any).process !== 'undefined' && (globalThis as any).process.env?.NODE_ENV === 'test'
  if (driver === 'indexedDB' && !isTest) {
    // 使用深拷贝断开 Vue Proxy 的关联，防止 structuredClone 克隆异常
    const pureVal = JSON.parse(JSON.stringify(value))
    setIDBValue(key, pureVal).catch((e) => {
      console.error(`[useWidgetStorage] Failed to save to IndexedDB key "${key}":`, e)
    })
  } else {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch (e) {
      console.error(`[useWidgetStorage] Failed to save to localStorage key "${key}":`, e)
    }
  }
}
