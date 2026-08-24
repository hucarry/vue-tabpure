export interface FetchRetryOptions<T> {
  retries?: number
  retryDelay?: number
  timeout?: number
  fallback?: T | (() => T | Promise<T>)
  onRetry?: (attempt: number, error: unknown) => void
}

export async function fetchWithRetry<T = unknown>(
  url: string | URL | Request,
  init?: RequestInit,
  options: FetchRetryOptions<T> = {},
): Promise<T> {
  const { retries = 2, retryDelay = 500, timeout = 8000, fallback, onRetry } = options

  let attempt = 0

  while (attempt <= retries) {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeout)

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}: ${response.statusText}`)
      }

      const data = (await response.json()) as T
      return data
    } catch (error: unknown) {
      clearTimeout(timeoutId)

      if (attempt < retries) {
        attempt++
        onRetry?.(attempt, error)
        const delay = retryDelay * Math.pow(2, attempt - 1)
        await new Promise((resolve) => setTimeout(resolve, delay))
      } else {
        if (fallback !== undefined) {
          return typeof fallback === 'function'
            ? await (fallback as () => T | Promise<T>)()
            : fallback
        }
        throw error
      }
    }
  }

  throw new Error('fetchWithRetry failed unexpectedly')
}
