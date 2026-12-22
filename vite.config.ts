import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { removeConsolePlugin } from './vite-plugin-remove-console.ts'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))

function releaseWidgets(): Plugin {
  return {
    name: 'tabpure-release-widgets',
    generateBundle(_, bundle) {
      const ids = Object.values(bundle)
        .flatMap((chunk) => (chunk.type === 'chunk' ? Object.keys(chunk.modules) : []))
        .map((id) => id.replaceAll('\\', '/'))
      const directories = fs
        .readdirSync(path.resolve(projectRoot, 'src/widgets'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
      for (const name of directories) {
        const prefix = `/src/widgets/${name}/`
        const entry = fs.readFileSync(
          path.resolve(projectRoot, 'src/widgets', name, 'index.ts'),
          'utf8',
        )
        const published = /^\s*status:\s*['"](?:published|experimental)['"]/m.test(entry)
        const included = ids.some((id) => id.includes(prefix))
        if (included !== published)
          this.error(`Widget release mismatch: ${name}. Check released.ts and index.ts.`)
      }
    },
  }
}

function devExtensionStampPlugin(): Plugin {
  return {
    name: 'dev-extension-stamp',
    writeBundle(options) {
      const dir = path.resolve(options.dir ?? 'dist')
      fs.writeFileSync(
        path.join(dir, 'dev-stamp.json'),
        JSON.stringify({ buildTime: Date.now() }) + '\n',
      )
    },
  }
}

function syncManifestVersionPlugin(): Plugin {
  return {
    name: 'sync-manifest-version',
    writeBundle(options) {
      const file = path.resolve(options.dir ?? 'dist', 'manifest.json')
      const pkg = JSON.parse(fs.readFileSync(path.resolve(projectRoot, 'package.json'), 'utf8'))
      const manifest = JSON.parse(fs.readFileSync(file, 'utf8'))
      manifest.version = pkg.version
      fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n')
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => ({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(
      JSON.parse(fs.readFileSync(path.resolve(projectRoot, 'package.json'), 'utf8')).version,
    ),
  },
  plugins: [
    mode === 'production' && releaseWidgets(),
    vue(),
    command === 'serve' && mode === 'development' && vueDevTools(),
    removeConsolePlugin(mode === 'production'),
    syncManifestVersionPlugin(),
    mode === 'development' && devExtensionStampPlugin(),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    proxy: {
      '/api/bing': {
        target: 'https://cn.bing.com',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/bing/, ''),
      },
    },
  },
  build: {
    outDir: process.env.TABPURE_DIST_DIR || 'dist',
    emptyOutDir: mode !== 'development',
    // 开发模式保留源码映射以便调试
    sourcemap: mode === 'development' ? 'inline' : false,
    // 开发模式不压缩代码
    minify: mode === 'development' ? false : 'oxc',
    // 监听模式下更快的构建
    watch:
      mode === 'development'
        ? {
            include: 'src/**',
          }
        : null,
    rollupOptions: {
      output: {
        ...(mode === 'development'
          ? {
              entryFileNames: 'assets/[name].js',
              chunkFileNames: 'assets/[name].js',
              assetFileNames: 'assets/[name].[ext]',
            }
          : {}),
        // Keep stable third-party chunks cacheable between extension updates.
        // This also prevents application edits from invalidating Vue/grid code.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (
            id.includes('/vue/') ||
            id.includes('\\vue\\') ||
            id.includes('/pinia/') ||
            id.includes('\\pinia\\')
          ) {
            return 'vendor-vue'
          }
          if (id.includes('@fontsource')) return 'vendor-icons'
          return undefined
        },
      },
    },
  },
  resolve: {
    alias: {
      '@widget-catalog': fileURLToPath(
        new URL(
          mode === 'production' ? './src/widgets/released.ts' : './src/widgets/catalog.ts',
          import.meta.url,
        ),
      ),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
}))
