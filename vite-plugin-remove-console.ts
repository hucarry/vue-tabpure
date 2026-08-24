import type { Plugin } from 'vite'
import { transform } from 'esbuild'

/**
 * Vite plugin to remove console statements in production builds
 * Keeps console.error for critical error tracking
 */
export function removeConsolePlugin(enabled = false): Plugin {
  return {
    name: 'remove-console',
    apply: 'build',
    async generateBundle(_options, bundle) {
      if (!enabled) {
        return
      }

      // Parse generated JavaScript instead of using a regex. This safely
      // handles nested expressions, strings, comments, and template literals.
      await Promise.all(
        Object.values(bundle).map(async (asset) => {
          if (asset.type !== 'chunk' || asset.fileName.startsWith('assets/vendor-')) return
          if (!/console\.(log|warn|info|debug)\b/.test(asset.code)) return
          const result = await transform(asset.code, {
            loader: 'js',
            minifySyntax: true,
            minifyWhitespace: true,
            pure: ['console.log', 'console.warn', 'console.info', 'console.debug'],
            sourcemap: false,
          })
          asset.code = result.code
        }),
      )
    },
  }
}
