import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './styles/main.css'
import { hydrateStorageFromExtension } from './utils/storageAdapter'

async function bootstrap() {
  await hydrateStorageFromExtension()

  const app = createApp(App)

  app.use(createPinia())

  app.mount('#app')
}

void bootstrap()
