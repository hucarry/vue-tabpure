export interface FetchRetryOptions<T> {
  /** Number of retries after the first attempt. */
  retries?: number
  retryDelay?: number
  timeout?: number
  responseType?: 'json' | 'text'
  fallback?: T | (() => T | Promise<T>)
  onRetry?: (attempt: number, error: unknown) => void
  /** Override the default transient network/HTTP error policy. */
  shouldRetry?: (error: unknown) => boolean
}

export class FetchHttpError extends Error {
  constructor(
    public readonly status: number,
    statusText: string,
  ) {
    super('HTTP error ' + status + (statusText ? ': ' + statusText : ''))
    this.name = 'FetchHttpError'
  }
}

export class FetchTimeoutError extends Error {
  constructor(timeout: number) {
    super('Request timed out after ' + timeout + ' ms')
    this.name = 'TimeoutError'
  }
}

function isAbortError(error: unknown) {
  return error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')
}

function defaultShouldRetry(error: unknown) {
  if (error instanceof FetchHttpError)
    return (
      error.status === 408 || error.status === 425 || error.status === 429 || error.status >= 500
    )
  if (isAbortError(error))
    return (
      error instanceof FetchTimeoutError ||
      (error instanceof Error && error.name === 'TimeoutError')
    )
  // fetch rejects with TypeError for network, CORS and connection failures.
  return error instanceof TypeError
}

function abortableDelay(delay: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException('The operation was aborted', 'AbortError'))
      return
    }
    const timer = setTimeout(done, delay)
    function done() {
      signal?.removeEventListener('abort', abort)
      resolve()
    }
    function abort() {
      clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
      reject(signal?.reason ?? new DOMException('The operation was aborted', 'AbortError'))
    }
    signal?.addEventListener('abort', abort, { once: true })
  })
}

/** Fetch with a deadline, caller cancellation, transient-only retries and optional fallback. */
export async function fetchWithRetry<T = unknown>(
  url: string | URL | Request,
  init?: RequestInit,
  options: FetchRetryOptions<T> = {},
): Promise<T> {
  const {
    retries = 2,
    retryDelay = 500,
    timeout = 8000,
    responseType = 'json',
    fallback,
    onRetry,
    shouldRetry = defaultShouldRetry,
  } = options
  const maxRetries = Math.max(0, Math.floor(retries))
  const externalSignal = init?.signal ?? (url instanceof Request ? url.signal : undefined)

  for (let attempt = 0; ; attempt += 1) {
    const controller = new AbortController()
    let timedOut = false
    const abortFromCaller = () => controller.abort(externalSignal?.reason)
    if (externalSignal?.aborted) abortFromCaller()
    else externalSignal?.addEventListener('abort', abortFromCaller, { once: true })
    const timeoutId = setTimeout(() => {
      timedOut = true
      controller.abort(new FetchTimeoutError(timeout))
    }, timeout)

    try {
      const response = await fetch(url, { ...init, signal: controller.signal })
      if (!response.ok) throw new FetchHttpError(response.status, response.statusText)
      return (responseType === 'text' ? await response.text() : await response.json()) as T
    } catch (caught: unknown) {
      const error = timedOut ? new FetchTimeoutError(timeout) : caught
      if (externalSignal?.aborted) throw error
      if (attempt < maxRetries && shouldRetry(error)) {
        onRetry?.(attempt + 1, error)
        await abortableDelay(retryDelay * 2 ** attempt, externalSignal)
        continue
      }
      if (fallback !== undefined)
        return typeof fallback === 'function'
          ? await (fallback as () => T | Promise<T>)()
          : fallback
      throw error
    } finally {
      clearTimeout(timeoutId)
      externalSignal?.removeEventListener('abort', abortFromCaller)
    }
  }
}
