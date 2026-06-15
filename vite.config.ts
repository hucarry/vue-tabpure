import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    vue(),
    vueDevTools(),
  ],
  server: {
    host: '127.0.0.1',
    port: 5800,
  },
  build: {
    outDir: 'E:/Desktop/itab/vue-itablink/dist',
    emptyOutDir: true,
    // 开发模式保留源码映射以便调试
    sourcemap: mode === 'development' ? 'inline' : false,
    // 开发模式不压缩代码
    minify: mode === 'development' ? false : 'esbuild',
    // 监听模式下更快的构建
    watch: mode === 'development' ? {
      include: 'src/**',
    } : null,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
}))
