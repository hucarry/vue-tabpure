import {
  getRawLocalStorageItem,
  removeRawLocalStorageItem,
  setRawLocalStorageItem,
} from './storageAdapter'

/**
 * 错误追踪工具
 * 在生产环境记录错误，开发环境保留console输出
 */

interface ErrorLog {
  message: string
  stack?: string
  timestamp: number
  context?: Record<string, unknown>
}

const MAX_ERROR_LOGS = 50
const ERROR_STORAGE_KEY = 'itab-error-logs'

const isDev = import.meta.env.DEV

/**
 * 获取错误日志
 */
export function getErrorLogs(): ErrorLog[] {
  try {
    const raw = getRawLocalStorageItem(ERROR_STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as ErrorLog[]
  } catch {
    return []
  }
}

/**
 * 保存错误日志
 */
function saveErrorLog(log: ErrorLog) {
  try {
    const logs = getErrorLogs()
    logs.unshift(log) // 新错误在前

    // 只保留最近的50条
    if (logs.length > MAX_ERROR_LOGS) {
      logs.splice(MAX_ERROR_LOGS)
    }

    setRawLocalStorageItem(ERROR_STORAGE_KEY, JSON.stringify(logs))
  } catch {
    // 存储失败时静默忽略，不影响主流程
  }
}

/**
 * 清空错误日志
 */
export function clearErrorLogs() {
  try {
    removeRawLocalStorageItem(ERROR_STORAGE_KEY)
  } catch {
    // ignore
  }
}

/**
 * 记录错误（替代 console.error）
 */
export function logError(
  message: string,
  error?: Error | unknown,
  context?: Record<string, unknown>,
) {
  const errorLog: ErrorLog = {
    message,
    stack: error instanceof Error ? error.stack : undefined,
    timestamp: Date.now(),
    context,
  }

  // 开发环境：输出到控制台
  if (isDev) {
    console.error(`[ErrorTracking] ${message}`, error, context)
  }

  // 生产环境：保存到本地存储
  saveErrorLog(errorLog)
}

/**
 * 记录警告（替代 console.warn）
 */
export function logWarn(message: string, context?: Record<string, unknown>) {
  if (isDev) {
    console.warn(`[Warning] ${message}`, context)
  }
  // 生产环境警告不保存，避免噪音
}

/**
 * 全局错误捕获
 */
export function setupGlobalErrorHandler() {
  // 捕获未处理的Promise rejection
  window.addEventListener('unhandledrejection', (event) => {
    logError('Unhandled Promise Rejection', event.reason, {
      type: 'unhandledrejection',
      promise: String(event.promise),
    })
  })

  // 捕获全局错误
  window.addEventListener('error', (event) => {
    logError('Global Error', event.error, {
      type: 'error',
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    })
  })
}
