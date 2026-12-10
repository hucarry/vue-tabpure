# 配置说明

本文档介绍 iTabLink 的配置选项和环境变量。

## 目录

- [环境变量](#环境变量)
- [扩展配置](#扩展配置)
- [构建配置](#构建配置)
- [开发工具配置](#开发工具配置)
- [用户设置](#用户设置)

## 环境变量

### Supabase 配置

项目支持可选的 Supabase 云端同步功能。如果不配置，所有数据将存储在浏览器本地。

#### 配置步骤

1. 复制环境变量模板：

```bash
cp .env.example .env
```

2. 编辑 `.env` 文件：

```bash
# Supabase 配置
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

#### 获取 Supabase 凭据

1. 访问 [Supabase](https://supabase.com/)
2. 创建新项目或使用现有项目
3. 进入项目设置 → API
4. 复制以下信息：
   - **URL**: 项目 URL
   - **anon public**: 匿名密钥（公开安全）

#### 安全说明

- ✅ `VITE_SUPABASE_ANON_KEY` 是公开的匿名密钥，可以安全地打包到扩展中
- ❌ 不要使用 `service_role` 密钥，它会绕过所有安全规则
- 🔒 通过 Supabase 的行级安全策略 (RLS) 保护数据

#### 环境变量使用

```typescript
// src/lib/supabase.ts
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// 检查是否配置
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)
```

### 开发环境变量

创建 `.env.local`（不会提交到 Git）用于本地开发：

```bash
# 开发环境专用配置
VITE_API_URL=http://localhost:3001
VITE_DEBUG=true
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
  "name": "iTabLink",
  "description": "A custom Edge new tab page built with Vue.",
  "version": "0.1.0",
  "chrome_url_overrides": {
    "newtab": "index.html"
  },
  "permissions": [
    "declarativeNetRequest"
  ],
  "host_permissions": [
    "https://*.supabase.co/*",
    "https://faviconsnap.com/*",
    "https://icons.duckduckgo.com/*",
    "https://favicon.duckduckgo.com/*",
    "https://images.unsplash.com/*",
    "https://api.ip.sb/*",
    "https://api.ipify.org/*",
    "https://1.1.1.1/*",
    "https://ipv6.lookup.test-ipv6.com/*",
    "https://v1.hitokoto.cn/*",
    "https://v1.jinrishici.com/*",
    "https://*.gtimg.cn/*",
    "https://*.sinajs.cn/*"
  ]
}
```

#### 关键字段说明

| 字段 | 说明 | 示例 |
|------|------|------|
| `manifest_version` | Manifest 版本，使用 v3 | `3` |
| `name` | 扩展名称 | `"iTabLink"` |
| `version` | 扩展版本号（构建时自动与 `package.json` 同步） | `"0.1.0"` |
| `chrome_url_overrides.newtab` | 覆盖新标签页 | `"index.html"` |
| `permissions` | 所需最小权限 | `["declarativeNetRequest"]` |
| `host_permissions` | 允许访问的 HTTPS 域名 | `["https://*.supabase.co/*"]` |

#### 权限说明

- **`declarativeNetRequest`**: 仅用于在黄金行情小组件中动态注入 `Referer` 请求头规则（`https://*.sinajs.cn/*`），以兼容第三方行情接口访问。
- **本地存储策略**: 应用数据主要通过 `localStorage` 与 IndexedDB（`idb-keyval`）持久化，未声明多余的 `storage` 权限，以减少 Edge 商店审核风险。
- **`host_permissions` 最小化原则**: 所有外部接口均限定为 `https://` 协议与具体域名，避免使用 `*://*/*` 等宽泛通配符。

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
        // Supabase
        if (id.includes('@supabase')) {
          return 'vendor-supabase'
        }
      }
    }
  }
}
```

#### 自定义插件

**移除 console 插件**：

```typescript
// vite-plugin-remove-console.ts
export function removeConsolePlugin(): Plugin {
  return {
    name: 'remove-console',
    transform(code, id) {
      if (id.endsWith('.ts') || id.endsWith('.vue')) {
        return code.replace(/console\.(log|debug|info|warn|error)/g, '(() => {})')
      }
    }
  }
}
```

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
- [Supabase 集成](supabase-integration.md)
- [自定义主题](custom-themes.md)

---

有问题？查看 [开发指南](development-guide.md) 或提交 [Issue](../../issues)。
