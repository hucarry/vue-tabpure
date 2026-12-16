# 配置说明

本文档介绍 TabPure 的配置选项和环境变量。

## 目录

- [环境变量](#环境变量)
- [扩展配置](#扩展配置)
- [构建配置](#构建配置)
- [开发工具配置](#开发工具配置)
- [用户设置](#用户设置)

## 环境变量

### 开发认证演示

正式版本只提供本地资料。需要调试原型时，在本地环境文件中设置 VITE_ENABLE_AUTH_DEMO=true 并运行开发服务器。该开关只有开发模式生效，生产构建始终禁用演示网页登录。演示不发送短信、不连接微信，不应输入真实密码。

### WebDAV 手动备份

项目无需服务端环境变量。打开「设置 → 备份恢复」，填写 WebDAV 地址、账号、应用密码、远程路径与可选加密口令，测试连接后手动上传或恢复。默认支持坚果云 https://dav.jianguoyun.com/dav/；其他域名按需请求浏览器访问权限。

当前没有自动同步或冲突合并。支持本地 `.itablink` 文件导入导出，包含 localStorage 与小组件 IndexedDB 数据；WebDAV 账号配置不进入导出文件。未设置口令的容器只压缩，设置口令后使用 PBKDF2-SHA256 + AES-GCM 加密。

备份页可取消正在进行的连接测试、上传或下载。单次请求的 12 秒超时包含下载响应体读取；上传超时或取消后，服务器可能已经保存文件，重新上传前应先检查远端版本。恢复预览和错误状态统一在备份页显示，资料页快捷入口会转到该页。

恢复会完整替换应用数据并删除备份中不存在的应用记录，非应用数据和当前 WebDAV 连接配置会保留。恢复前建议导出当前数据；本地写入失败会尝试回滚，扩展镜像失败会保留重试标记。旧的 Supabase 环境变量不再被使用。

### 开发环境变量

创建 `.env.local`（不会提交到 Git）用于本地开发：

```bash
# 可选的开发认证演示，默认关闭；生产构建始终禁用
VITE_ENABLE_AUTH_DEMO=false
```

### 环境变量优先级

```
.env.local > .env > 默认值
```

## 扩展配置

### Manifest 文件

扩展的核心配置文件位于 `public/manifest.json`：

```json
{
  "manifest_version": 3,
  "name": "TabPure · 纯净新标签页",
  "description": "免费、无广告、无内购的新标签页。支持拖拽布局、图标文件夹、批量管理、万年历、下班倒计时、壁纸库、待办事项、备忘录、倒计时与纪念日、番茄时钟和 WebDAV 手动备份。",
  "version": "0.1.0",
  "chrome_url_overrides": {
    "newtab": "index.html"
  },
  "permissions": [
    "storage"
  ],
  "host_permissions": [
    "https://images.unsplash.com/*",
    "https://cn.bing.com/*",
    "https://www.bing.com/*",
    "https://raw.onmicrosoft.cn/*"
  ],
  "optional_host_permissions": [
    "https://*/*",
    "http://*/*"
  ]
}
```

#### 权限与存储

- `storage` 供扩展读写 `chrome.storage.local`，镜像本地配置、导航、图标引用和布局。WebDAV 配置不参与镜像。
- 固定主机权限限于壁纸服务。自定义 WebDAV 通过可选权限按目标站点申请。未发布的行情和网络工具不再预先申请权限。
- 上传图片写入 IndexedDB，桌面只保存引用。首次启动会尝试迁移旧版内联图片，迁移失败会保留原图。文件备份和 WebDAV 备份都包含桌面及文件夹引用的图片。
- 若出现未保存提示，保留当前标签页，检查存储空间后点击「重试保存」。有未保存的更改时会暂停导出备份。

#### 添加新的 API 域名

如果小组件需要访问新的 API，在 `host_permissions` 中添加：

```json
{
  "host_permissions": [
    "https://api.weather.com/*",
    "https://newsapi.org/*"
  ]
}
```

⚠️ **注意**: 添加过多权限可能导致商店审核被拒，只添加必需的权限。

### 图标配置

当前仓库 `public/` 目录包含：

```
public/
├── favicon.ico       # 页面图标
└── manifest.json     # 扩展清单
```

> ⚠️ **上架 Edge Add-ons 提示**: 发布到 Edge 扩展商店前，需在 `public/` 补充 `16x16`、`48x48`、`128x128` PNG 图标，并在 `public/manifest.json` 中显式配置 `icons` 字段：

```json
{
  "icons": {
    "16": "icon-16.png",
    "48": "icon-48.png",
    "128": "icon-128.png"
  }
}
```

## 构建配置

### Vite 配置

配置文件：`vite.config.ts`

#### 基础配置

```typescript
export default defineConfig({
  base: './',                    // 相对路径
  
  server: {
    host: '0.0.0.0',            // 允许局域网访问
    port: 3000,                  // 开发服务器端口
  },
  
  build: {
    outDir: 'dist',              // 输出目录
    sourcemap: false,            // 生产环境不生成 sourcemap
    minify: 'esbuild',           // 使用 esbuild 压缩
  },
  
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})
```

#### 代码分割

```typescript
build: {
  rollupOptions: {
    output: {
      manualChunks(id) {
        // Vue 和 Pinia
        if (id.includes('/vue/') || id.includes('/pinia/')) {
          return 'vendor-vue'
        }
        // 网格布局库
        if (id.includes('grid-layout-plus')) {
          return 'vendor-grid'
        }
        // Material Icons
        if (id.includes('@fontsource')) {
          return 'vendor-icons'
        }
      }
    }
  }
}
```

#### 自定义插件

**移除 console 插件**：

生产构建使用 vite-plugin-remove-console.ts 的 generateBundle 钩子，借助 esbuild 解析生成代码，清理 console.log/warn/info/debug，保留 console.error；不使用正则替换 TypeScript 或 Vue 源码。仅生产模式启用。

**同步版本号插件**：

```typescript
function syncManifestVersionPlugin(): Plugin {
  return {
    name: 'sync-manifest-version',
    closeBundle() {
      const pkg = JSON.parse(fs.readFileSync('package.json', 'utf-8'))
      const manifest = JSON.parse(fs.readFileSync('dist/manifest.json', 'utf-8'))
      manifest.version = pkg.version
      fs.writeFileSync('dist/manifest.json', JSON.stringify(manifest, null, 2))
    }
  }
}
```

### TypeScript 配置

#### 主配置 (`tsconfig.json`)

```json
{
  "extends": "@vue/tsconfig/tsconfig.dom.json",
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "strict": true,
    "jsx": "preserve",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

#### 应用配置 (`tsconfig.app.json`)

```json
{
  "extends": "@tsconfig/node24/tsconfig.json",
  "include": ["src/**/*", "src/**/*.vue"],
  "exclude": ["src/**/__tests__/*"]
}
```

#### 测试配置 (`tsconfig.vitest.json`)

```json
{
  "extends": "./tsconfig.app.json",
  "include": ["src/**/__tests__/*"]
}
```

### Tailwind CSS 配置

项目使用 **Tailwind CSS v4**（通过 `@tailwindcss/postcss` 与 `postcss.config.mjs` 驱动），无需传统 `tailwind.config.js`：

```javascript
// postcss.config.mjs
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}
```

### PostCSS 入口

在主样式中直接导入 Tailwind：

```css
/* src/assets/main.css */
@import "tailwindcss";
```

## 开发工具配置

### VSCode 配置

#### 推荐扩展 (`.vscode/extensions.json`)

```json
{
  "recommendations": [
    "Vue.volar",
    "Vue.vscode-typescript-vue-plugin",
    "bradlc.vscode-tailwindcss",
    "esbenp.prettier-vscode"
  ]
}
```

#### 编辑器设置 (`.vscode/settings.json`)

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "[vue]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  }
}
```

### Prettier 配置

配置文件：`.prettierrc.json`

```json
{
  "semi": false,
  "singleQuote": true,
  "trailingComma": "es5",
  "printWidth": 100,
  "tabWidth": 2,
  "arrowParens": "avoid"
}
```

### Git 配置

#### `.gitignore`

```bash
# 依赖
node_modules/

# 构建产物
dist/
dist-ssr/

# 本地环境变量
.env
.env.local
.env.*.local

# 编辑器
.vscode/*
!.vscode/extensions.json
!.vscode/settings.json
.idea/

# 日志
*.log

# 操作系统
.DS_Store
Thumbs.db

# 其他
coverage/
*.tsbuildinfo
.eslintcache
```

## 用户设置

### 默认设置

用户设置定义在 `src/stores/settings.ts`：

```typescript
const defaultSettings: ItabSettings = {
  // 搜索栏
  newTabSearch: true,
  newTabIcon: true,
  searchEngine: 'bing',
  showSearch: true,
  
  // 图标样式
  iconStyle: 'default',
  iconSize: 64,
  iconRadius: 12,
  iconOpacity: 90,
  
  // 主题
  theme: 'auto',
  wallpaper: 'default',
  wallpaperOpacity: 50,
  
  // 时钟
  showTime: true,
  timeSize: 48,
  timeColor: '#ffffff',
  
  // 高级
  syncSpacing: true,
  autoTranslate: true,
  searchSuggestion: true
}
```

### 设置存储

设置自动保存到 `chrome.storage.local`：

```typescript
watch(
  settings,
  (newSettings) => {
    chrome.storage.local.set({ itab_settings: newSettings })
  },
  { deep: true }
)
```

### 设置导入/导出

用户可以通过设置面板导出和导入配置：

```typescript
// 导出设置
function exportSettings() {
  const data = JSON.stringify(settings.value, null, 2)
  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `itab-settings-${Date.now()}.json`
  a.click()
}

// 导入设置
async function importSettings(file: File) {
  const text = await file.text()
  const imported = JSON.parse(text)
  Object.assign(settings.value, imported)
}
```

## 性能配置

### 懒加载配置

```typescript
// 小组件懒加载
const WeatherWidget = defineAsyncComponent(
  () => import('@/widgets/weather/WeatherWidget.vue')
)

// 组件预加载（可选）
const preloadWeather = () => import('@/widgets/weather/WeatherWidget.vue')
```

### 缓存配置

```typescript
// API 缓存时间（毫秒）
const CACHE_TTL = {
  weather: 30 * 60 * 1000,      // 30 分钟
  news: 15 * 60 * 1000,          // 15 分钟
  stock: 5 * 60 * 1000,          // 5 分钟
}
```

## 常见配置场景

### 修改开发服务器端口

```typescript
// vite.config.ts
export default defineConfig({
  server: {
    port: 5173  // 修改为你想要的端口
  }
})
```

### 启用源码映射（调试）

```typescript
// vite.config.ts
export default defineConfig({
  build: {
    sourcemap: true  // 生产环境也生成 sourcemap
  }
})
```

### 禁用某个小组件

```typescript
// src/data/itab.ts
export const widgetDefinitions = [
  // 注释掉不需要的小组件
  // {
  //   id: 'component:weather',
  //   title: '天气',
  //   ...
  // },
]
```

### 修改默认主题

```typescript
// src/stores/settings.ts
const defaultSettings = {
  theme: 'dark',              // 'light' | 'dark' | 'auto'
  wallpaper: 'gradient-blue', // 默认壁纸
  wallpaperOpacity: 70,       // 壁纸透明度
}
```

### 自定义搜索引擎

```typescript
// src/data/searchEngines.ts
export const searchEngines = [
  {
    id: 'google',
    name: 'Google',
    url: 'https://www.google.com/search?q=%s'
  },
  {
    id: 'bing',
    name: 'Bing',
    url: 'https://www.bing.com/search?q=%s'
  },
  // 添加自定义搜索引擎
  {
    id: 'custom',
    name: '自定义搜索',
    url: 'https://example.com/search?query=%s'
  }
]
```

## 故障排查

### 构建失败

```bash
# 清理缓存
rm -rf node_modules dist
npm install
npm run build
```

### TypeScript 错误

```bash
# 重建 TypeScript 缓存
npm run type-check -- --force
```

### 环境变量不生效

1. 确保环境变量以 `VITE_` 开头
2. 重启开发服务器
3. 检查 `.env` 文件位置（项目根目录）

### 扩展加载失败

1. 检查 `manifest.json` 语法
2. 确保 `dist/` 目录包含所有必需文件
3. 查看浏览器扩展错误日志

## 进阶配置

- [性能优化配置](performance.md)
- [WebDAV 手动备份](#webdav-手动备份)
- [自定义主题](custom-themes.md)

---

有问题？查看 [开发指南](development-guide.md) 或提交 [Issue](../../issues)。
