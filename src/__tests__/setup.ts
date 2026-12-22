import { vi } from 'vitest'

// jsdom has no Canvas implementation. Returning null matches the browser API's
// supported fallback path and avoids noisy "not implemented" console output.
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  configurable: true,
  value: vi.fn(() => null),
})
