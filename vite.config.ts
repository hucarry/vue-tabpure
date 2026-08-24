import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { removeConsolePlugin } from './vite-plugin-remove-console'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    vue(),
    vueDevTools(),
    removeConsolePlugin(),
  ],
  server: {
    host: '127.0.0.1',
    port: 5800,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // 开发模式保留源码映射以便调试
    sourcemap: mode === 'development' ? 'inline' : false,
    // 开发模式不压缩代码
    minify: mode === 'development' ? false : 'esbuild',
    // 监听模式下更快的构建
    watch: mode === 'development' ? {
      include: 'src/**',
    } : null,
    rollupOptions: {
      output: {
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
          if (id.includes('grid-layout-plus')) return 'vendor-grid'
          if (id.includes('@fontsource')) return 'vendor-icons'
          if (id.includes('@supabase')) return 'vendor-supabase'
          return undefined
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
}))
