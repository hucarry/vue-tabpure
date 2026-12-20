import { exclusive, generation, restoreKey, hasQueuedWrites } from './utils/storageCoordinator'
import { needsWelcome } from './utils/welcome'
import { hasUnsavedChanges } from './utils/storageAdapter'
import { hasWidgetEdits } from './composables/useWidgetStorage'
import { migrateInlineIcons } from './utils/iconImages'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './styles/main.css'
import { hydrateStorageFromExtension } from './utils/storageAdapter'
import { setupGlobalErrorHandler } from './utils/errorTracking'

async function bootstrap() {
  // 设置全局错误捕获
  setupGlobalErrorHandler()

  performance.mark('tabpure:startup')
  await exclusive(hydrateStorageFromExtension)
  performance.mark('tabpure:hydrated')
  await migrateInlineIcons()
  performance.mark('tabpure:icons-ready')

  const opened = generation()
  window.addEventListener('storage', async (event) => {
    if (event.key !== restoreKey) return
    await exclusive(() => {
      if (generation() === opened) return
      if (hasUnsavedChanges() || hasQueuedWrites() || hasWidgetEdits()) {
        window.alert('其他标签页已恢复备份。本页有尚未保存的内容，请先复制保留，再刷新页面。')
      } else window.location.reload()
    })
  })
  const app = createApp(App, { firstVisit: needsWelcome() })

  app.use(createPinia())

  app.mount('#app')
  performance.mark('tabpure:mounted')
  performance.measure('tabpure:bootstrap', 'tabpure:startup', 'tabpure:mounted')

  if (import.meta.env.DEV) {
    void import('./utils/storageCatalogAudit')
      .then(({ auditCurrentStorageCatalog }) => auditCurrentStorageCatalog())
      .catch(() => undefined)
  }

  if (import.meta.env.DEV && window.location.protocol === 'chrome-extension:') {
    let currentBuildTime: number | null = null
    const checkReload = async () => {
      if (document.hidden) return
      try {
        const res = await fetch(`./dev-stamp.json?t=${Date.now()}`, { cache: 'no-store' })
        if (!res.ok) return
        const data = (await res.json()) as { buildTime?: number }
        if (!data.buildTime) return
        if (currentBuildTime === null) {
          currentBuildTime = data.buildTime
        } else if (data.buildTime !== currentBuildTime) {
          window.location.reload()
        }
      } catch {
        // Ignore transient read errors while Vite is rebuilding
      }
    }
    void checkReload()
    window.setInterval(() => void checkReload(), 1000)
  }
}

void bootstrap()
