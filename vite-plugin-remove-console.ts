import type { Plugin } from 'vite'

/**
 * Vite plugin to remove console statements in production builds
 * Keeps console.error for critical error tracking
 */
export function removeConsolePlugin(): Plugin {
  return {
    name: 'remove-console',
    apply: 'build', // Only apply in build mode
    transform(code, id) {
      // Skip node_modules
      if (id.includes('node_modules')) {
        return null
      }

      // Only process .ts, .js, .vue files
      if (!/\.(vue|ts|tsx|js|jsx)$/.test(id)) {
        return null
      }

      // Remove console.log, console.warn, console.info
      // Keep console.error for production error tracking
      const cleanedCode = code
        .replace(/console\.(log|warn|info|debug)\s*\([^)]*\)\s*;?/g, '')
        .replace(/console\.(log|warn|info|debug)\s*\([^)]*\)/g, 'void 0')

      return {
        code: cleanedCode,
        map: null,
      }
    },
  }
}
