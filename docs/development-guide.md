# 开发指南

本文档面向希望参与 TabPure 开发或进行二次开发的开发者。

## 目录

- [技术架构](#技术架构)
- [开发环境](#开发环境)
- [项目结构](#项目结构)
- [核心概念](#核心概念)
- [开发工作流](#开发工作流)
- [代码规范](#代码规范)
- [调试技巧](#调试技巧)

## 技术架构

### 核心技术栈

- **Vue 3.5** - 使用 Composition API 和 `<script setup>` 语法
- **TypeScript 6.0** - 严格类型检查
- **Vite 8.0** - 快速的开发服务器和构建工具
- **Pinia 3.0** - Vue 官方推荐的状态管理库
- **Tailwind CSS 4.0** - 原子化 CSS 框架

### 关键依赖

| 依赖 | 用途 |
|------|------|
| `@vueuse/core` | Vue 组合式函数工具库 |
| `idb-keyval` | IndexedDB 简化封装 |
| `@floating-ui/dom` | 浮层定位引擎 |
| `solarlunar` | 农历转换库 |

### 架构设计原则

1. **组件化** - 遵循单一职责原则，组件粒度适中
2. **模块解耦** - 通过 composables 抽离业务逻辑
3. **类型安全** - 充分利用 TypeScript 的类型系统
4. **性能优先** - 懒加载、代码分割、响应式优化
5. **可扩展** - 提供脚手架工具和标准化开发流程

## 开发环境

### 环境要求

```bash
Node.js: ^20.19.0 || >=22.12.0
npm: >=9.0.0
```

### 安装依赖

```bash
git clone <repository-url>
cd vue-itablink
npm install
```

### 启动开发服务器

```bash
# 在浏览器中预览（推荐用于UI开发）
npm run dev

# 构建扩展并监听文件变化（用于扩展功能调试）
npm run dev:ext
```

访问 `http://localhost:3000` 查看效果。

### 加载开发版扩展

1. 运行 `npm run dev:ext`
2. 打开 `edge://extensions/`
3. 开启"开发者模式"
4. 点击"加载已解压的扩展程序"，选择 `dist/` 目录
5. 修改代码后，扩展会自动重新构建

## 项目结构

```
src/
├── components/          # 可复用组件
│   ├── itab/           # 核心布局和UI组件
│   │   ├── ClockSearch.vue       # 时钟和搜索栏
│   │   ├── SidebarRail.vue       # 侧边栏导航
│   │   ├── LazyWidgetHost.vue    # 小组件懒加载容器
│   │   ├── ContextMenu.vue       # 右键菜单
│   │   ├── AddIconModal.vue      # 添加图标弹窗
│   │   ├── SettingsModal.vue     # 设置面板
│   │   └── ...
│   └── ui/             # 通用UI组件（如果有）
│
├── composables/        # 组合式函数（业务逻辑复用）
│   ├── useResponsive.ts         # 响应式布局
│   ├── useContextMenu.ts        # 右键菜单逻辑
│   ├── useGridItems.ts          # 网格项管理
│   ├── useIconModal.ts          # 图标弹窗逻辑
│   ├── useTheme.ts              # 主题切换
│   ├── useWallpaper.ts          # 壁纸管理
│   └── ...
│
├── stores/             # Pinia 状态管理
│   ├── itab.ts         # 主 Store（组合多个子 Store）
│   ├── settings.ts     # 设置状态
│   ├── sidebar.ts      # 侧边栏状态
│   ├── links.ts        # 图标链接状态
│   └── layout.ts       # 布局状态
│
├── widgets/            # 小组件目录（每个小组件一个文件夹）
│   ├── weather/        # 天气小组件
│   │   ├── WeatherWidget.vue    # 主组件
│   │   ├── types.ts             # 类型定义
│   │   ├── composables/         # 组合式函数
│   │   └── components/          # 子组件
│   ├── calendar/
│   ├── todo/
│   └── ...
│
├── utils/              # 工具函数
│   ├── storage.ts      # 本地存储封装
│   ├── url.ts          # URL 处理
│   ├── id.ts           # ID 生成
│   └── ...
│
├── types/              # TypeScript 类型定义
│   ├── itab.ts         # 核心类型
│   └── ...
│
├── data/               # 静态数据配置
│   └── itab.ts         # 导航配置等
│
├── styles/             # 全局样式
│   └── main.css        # Tailwind 入口
│
├── App.vue             # 根组件
└── main.ts             # 应用入口
```

## 核心概念

### 1. 状态管理架构

项目使用 **Pinia** 进行状态管理，采用模块化设计：

```typescript
// stores/itab.ts - 主 Store 组合多个子 Store
export const useItabStore = defineStore('itab', () => {
  const settingsStore = useSettingsStore()
  const sidebarStore = useSidebarStore()
  const linkStore = useLinkStore()
  const layoutStore = useLayoutStore()

  // 通过 storeToRefs 保留响应式
  const { settings } = storeToRefs(settingsStore)
  const { sidebarNavItems } = storeToRefs(sidebarStore)
  // ...

  return {
    settings,
    sidebarNavItems,
    // 暴露 actions
    resetSettings: settingsStore.resetSettings,
    // ...
  }
})
```

**关键子 Store**:

- `settings.ts` - 用户配置（搜索栏、图标样式、主题等）
- `sidebar.ts` - 侧边栏导航项管理
- `links.ts` - 图标链接数据（按标签页分类）
- `layout.ts` - 小组件布局和激活标签页状态

### 2. 网格布局系统

使用原生 CSS Grid 封装的 `DesktopGrid` 组件与 `useDesktopDrag` 实现拖拽式图标及小组件布局：

```vue
<DesktopGrid
  :layout="currentLayout"
  :col-num="colNum"
  :row-height="officeGridRowHeight"
  :margin="[officeGridGap, officeGridGap]"
  :dragging="dragState.id"
  :group="dragState.group"
  :folder-target="dragState.folderTarget"
  :indicator="dragState.indicator"
>
  <template #default="{ item }">
    <LazyWidgetHost v-if="item.type === 'component'" :widget-id="item.i" />
  </template>
</DesktopGrid>
```

**布局尺寸定义**:

```typescript
export type LayoutSize = '1x1' | '1x2' | '2x1' | '2x2' | '2x4'
```

### 3. 小组件系统

每个小组件是独立的 Vue 组件，通过 `WidgetDefinition` 注册：

```typescript
export interface WidgetDefinition {
  id: WidgetId                    // 唯一标识，格式: 'component:xxx'
  title: string                   // 显示名称
  description: string             // 功能描述
  icon: string                    // Material Icon 名称
  defaultSize: LayoutSize         // 默认尺寸
  defaultTabs?: TabId[]           // 默认显示的标签页
}
```

### 4. 响应式布局

通过 `useResponsive` 实现自适应列数：

```typescript
export function useResponsive() {
  const colNum = computed(() => {
    if (windowWidth.value < 1024) return 4   // 移动端
    if (windowWidth.value < 1280) return 6   // 平板
    if (windowWidth.value < 1536) return 8   // 小桌面
    return 10                                 // 大桌面
  })
  // ...
}
```

### 5. 数据持久化

- **本地存储**: `storageAdapter` 以 `localStorage` 作为同步读写基础，并在浏览器扩展环境中使用 `chrome.storage.local` 做数据补充与同步。
- **IndexedDB**: `useWidgetStorage` 支持将较大的小组件数据存放在 IndexedDB，并在不可用或读写失败时回退到本地存储。
- **云端备份**: WebDAV 手动上传和恢复，或本地 `.itablink` 文件导入导出；包含 localStorage 与小组件 IndexedDB，不提供自动同步。

```typescript
import { useWidgetStorage } from '@/composables/useWidgetStorage'
import { collectBackupData, restoreBackupData } from '@/utils/backupSync'

// 小组件通过共享 composable 管理响应式存储和自动保存
const notes = useWidgetStorage('itab-notes', [], { driver: 'indexedDB' })

// 数据备份和恢复由 src/utils/backupSync.ts 提供
const payload = await collectBackupData()
await restoreBackupData(payload)
```

## 开发工作流

### 1. 创建新的小组件

使用脚手架工具快速创建：

```bash
npm run create-widget <widget-name> [title] [icon]
```

示例：

```bash
npm run create-widget myclock "我的时钟" "schedule"
```

详细步骤请参考 [小组件开发指南](widget-development.md)。

### 2. 添加新的图标链接

1. 在 `src/data/itab.ts` 中定义默认链接
2. 或通过UI界面动态添加（点击"+"按钮）

### 3. 修改核心UI

核心UI组件位于 `src/components/itab/`:

- `ClockSearch.vue` - 修改时钟和搜索栏样式
- `SidebarRail.vue` - 修改侧边栏布局
- `SettingsModal.vue` - 添加新的设置选项

### 4. 添加新的 composable

当多个组件需要共享相同逻辑时，创建 composable：

```typescript
// composables/useMyFeature.ts
export function useMyFeature() {
  const state = ref(initialValue)

  function doSomething() {
    // 业务逻辑
  }

  return {
    state,
    doSomething
  }
}
```

### 5. 类型定义

所有公共类型定义在 `src/types/` 目录：

```typescript
// types/itab.ts
export interface MyNewType {
  id: string
  name: string
}
```

## 代码规范

### TypeScript

- 使用严格模式 (`strict: true`)
- 避免使用 `any`，优先使用 `unknown` 或具体类型
- 导出的函数和组件 props 必须有类型定义

### Vue

- 使用 `<script setup>` 语法
- Props 使用 `defineProps<T>()` 泛型定义
- Emits 使用 `defineEmits<T>()` 定义
- 组件命名使用 PascalCase

### CSS

- 优先使用 Tailwind 工具类
- 自定义样式使用 CSS Variables
- 响应式设计优先考虑移动端

### 命名约定

- 组件文件: `PascalCase.vue` (如 `WeatherWidget.vue`)
- 工具函数: `camelCase.ts` (如 `storage.ts`)
- Composables: `useCamelCase.ts` (如 `useTheme.ts`)
- 常量: `UPPER_SNAKE_CASE`

### Git 提交规范

使用 Conventional Commits 格式：

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Type 类型**:
- `feat`: 新功能
- `fix`: 修复 bug
- `refactor`: 重构
- `perf`: 性能优化
- `docs`: 文档更新
- `style`: 代码格式（不影响功能）
- `test`: 测试相关
- `chore`: 构建/工具链更新

**示例**:
```bash
git commit -m "feat(weather): 添加天气预警功能"
git commit -m "fix(calendar): 修复农历显示错误"
```

## 调试技巧

### 1. 浏览器开发者工具

在新标签页按 `F12` 打开开发者工具：

- **Console**: 查看日志和错误
- **Elements**: 检查DOM和样式
- **Vue DevTools**: 查看组件状态（需安装扩展）
- **Network**: 监控网络请求
- **Performance**: 性能分析

### 2. Vue DevTools

安装 [Vue DevTools](https://devtools.vuejs.org/) 扩展：

- 查看组件树
- 检查 Pinia 状态
- 时间旅行调试

### 3. 日志输出

```typescript
// 开发环境日志
if (import.meta.env.DEV) {
  console.log('Debug info:', data)
}
```

> **注意**: 生产构建会自动移除 `console.*` 语句。

### 4. 扩展调试

- 查看扩展错误: `edge://extensions/` → 点击"错误"
- 查看后台脚本日志: 扩展详情页 → "检查视图"

### 5. 单元测试

```bash
# 运行测试
npm run test:unit

# 监听模式
npm run test:unit -- --watch

# 覆盖率报告
npm run test:unit -- --coverage
```

### 6. 类型检查

```bash
# 完整类型检查
npm run type-check

# 监听模式
npm run type-check -- --watch
```

## 性能优化建议

1. **组件懒加载**
   ```typescript
   const HeavyComponent = defineAsyncComponent(
     () => import('./HeavyComponent.vue')
   )
   ```

2. **使用 `shallowRef` 和 `shallowReactive`**
   ```typescript
   // 大型对象不需要深度响应式
   const largeData = shallowRef(bigObject)
   ```

3. **防止不必要的重渲染**
   ```typescript
   // 使用 computed 缓存计算结果
   const expensiveValue = computed(() => heavyCalculation(data))
   ```

4. **网络请求优化**
   ```typescript
   // fetcher 使用统一超时与重试工具 fetchWithRetry
   const { data, isLoading, error, refresh } = useCachedFetch({
     key: cacheKey,
     fetcher: () => fetchWithRetry<unknown>(url),
     initialData: null,
     ttl,
   })
   ```

详见 [性能优化指南](performance.md)。

## 下一步

- 阅读 [小组件开发指南](widget-development.md) 学习如何创建自定义小组件
- 查看 [配置说明](configuration.md) 了解环境变量和配置选项
- 参考 [部署指南](deployment.md) 学习如何打包和发布

## 常见问题

**Q: 如何禁用某个小组件？**

A: 在设置面板的"组件管理"中关闭对应小组件，或直接从布局中删除。

**Q: 如何修改默认主题？**

A: 编辑 `src/stores/settings.ts` 中的 `defaultSettings` 对象。

**Q: WebDAV 配置是否必需？**

A: 不是必需的。默认使用浏览器本地存储，可手动导出 `.itablink` 文件；只有手动云备份需要配置 WebDAV。

**Q: 如何添加新的图标库？**

A: 项目使用 Material Icons。如需其他图标库，在 `index.html` 中引入，并更新 `AddIconModal.vue` 的图标选择逻辑。

---

有问题？欢迎提交 [Issue](../../issues) 或查看其他文档。
