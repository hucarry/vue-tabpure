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

  await hydrateStorageFromExtension()
  await migrateInlineIcons()

  const app = createApp(App)

  app.use(createPinia())

  app.mount('#app')
}

void bootstrap()
