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
}

/**
 * 响应式 Widget 存储 Hook
 *
 * @example
 * // 全局共享数据
 * const items = useWidgetStorage('todo-items', [])
 *
 * @example
 * // 按实例隔离
 * const settings = useWidgetStorage('countdown-settings', defaultSettings, {
 *   widgetId: props.widgetId,
 *   scope: 'widget'
 * })
 *
 * @example
 * // 带数据迁移和防抖
 * const config = useWidgetStorage('app-config', {}, {
 *   migrate: (old) => ({ ...old, version: 2 }),
 *   debounce: 300
 * })
 */
export function useWidgetStorage<T>(
  baseKey: string,
  defaultValue: T,
  options?: WidgetStorageOptions
): Ref<T> {
  // 1. 计算最终存储 key
  const finalKey = getFinalKey(baseKey, options)

  // 2. 初始化数据（支持迁移）
  const data = ref<T>(loadFromStorage(finalKey, defaultValue, options)) as Ref<T>

  // 3. 监听变化并保存（支持防抖）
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
    if (!raw) return defaultValue

    let parsed = JSON.parse(raw)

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
          saveToStorage(key, newValue)
        }, options.debounce)
      } else {
        // 立即保存
        saveToStorage(key, newValue)
      }
    },
    { deep: true }
  )
}

/**
 * 保存数据到 localStorage
 */
function saveToStorage(key: string, value: any): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    console.error(`[useWidgetStorage] Failed to save to key "${key}":`, e)
  }
}
