# 小组件开发指南

本文档详细介绍如何为 TabPure 创建新的小组件。**专职小组件开发者无需阅读或修改主项目源码**，只需在 `src/widgets/<widget-id>/` 目录内独立开发即可（`WidgetId` 已支持任意 `component:<id>` 格式，主系统会自动扫描注册）。

## 目录

- [快速开始](#快速开始)
- [小组件结构](#小组件结构)
- [开发流程](#开发流程)
- [API 参考](#api-参考)
- [最佳实践](#最佳实践)
- [示例](#示例)

## 组件框架约定

- 注册时检查组件 ID、标题、描述、图标、组件入口、发布状态、分类、联网方式及尺寸等字段。注册失败保留原定义。生产发布仍须更新 `src/widgets/released.ts`。
- Material Icons 使用仓库内的精简字体子集。新增源码图标后运行 `python scripts/subset-material-icons.py` 重新生成字体，再运行 `npm run check:icons` 确认图标清单完整。首次生成需要 `python -m pip install fonttools brotli`。
- `supportedSizes` 必须包含 `defaultSize`，省略时只支持默认尺寸。预览选择的尺寸随添加操作传到桌面。三列下宽卡片占三列，逻辑尺寸仍为 `2x4`。
- 桌面宿主向 `useWidgetStorage` 和 `useWidgetStorageState` 提供实例 ID。传入基础键即可，避免重复拼接实例后缀。跨实例共享须声明 `scope: 'global'`。独立调用时继续传入 `widgetId`。
- 卡片预览自动隔离上述存储接口，使用内存初值。直接访问浏览器存储、网络或其他 Store 的代码需自行检查 `useWidgetContext()?.preview`。
- 将计时器、事件监听和请求放进 `useWidgetEffect`。宿主暂停、重试或替换实例会卸载旧视图，卸载时框架中止信号并调用清理函数。恢复会重新挂载。预览跳过该钩子。普通滚动离开视口不会触发暂停。
- 需要支持移除后恢复原实例时，在清单声明 `archiveOnRemove: true`。该选项只控制恢复列表，不负责删除存储数据。

```ts
import { useWidgetEffect } from '../../composables/useWidgetRuntime'

useWidgetEffect((signal) => {
  const timer = window.setInterval(() => refresh(signal), 60_000)
  return () => window.clearInterval(timer)
})
```

## 快速开始

### 使用脚手架工具

项目提供了自动化脚手架工具，可以快速生成小组件模板：

```bash
npm run create-widget <widget-id> [title] [icon]
```

组件 ID 使用小写 kebab-case，例如 `my-clock`。必须以小写字母开头，只包含小写字母、数字和单个连字符。该 ID 会用于目录名、组件注册 ID 和默认存储键，发布后应保持稳定。组件注册 ID 的格式为 `component:<widget-id>`。

**参数说明**:

- `widget-id` (必需): 小组件的唯一标识符，使用 kebab-case（如 `my-widget`）
- `title` (可选): 显示名称，默认为首字母大写的 id
- `icon` (可选): Material Icon 名称，默认为 `widgets`

**示例**:

```bash
# 创建一个名为"我的时钟"的小组件
npm run create-widget myclock "我的时钟" "schedule"

# 创建一个简单的计数器小组件
npm run create-widget counter "计数器" "add_circle"
```

### 生成的文件结构

脚手架会在 `src/widgets/<widget-id>/` 目录下生成以下文件：

```
src/widgets/myclock/
├── MyclockWidget.vue        # 主组件
├── types.ts                 # TypeScript 类型定义
├── composables/             # 组合式函数目录
│   └── useMyclockEngine.ts  # 数据引擎
├── components/              # 子组件目录
│   └── MyclockModal.vue     # 弹窗组件
└── index.ts                 # 自动注册入口
```

## 小组件目录与成熟度

添加面板按效率、生活、工具、放松分类，并可按名称/关键词搜索、筛选离线能力和成熟度。每个小组件入口应显式声明元数据：

```ts
category: 'productivity' | 'life' | 'tools' | 'relaxation'
network: 'offline' | 'optional' | 'required'
supportedSizes: ['1x1', '2x2']
status: 'published' | 'experimental' | 'unreleased'
```

`network: 'offline'` 表示核心交互不依赖网络；`optional` 表示离线仍有本地功能但部分内容联网；`required` 表示无网时显示统一离线占位，不挂载组件。

- `unreleased`：不进入生产包、不能添加。
- `experimental`：经评估后显式加入 `src/widgets/released.ts`；默认关闭。用户开启“实验性组件”后才能添加，关闭时现有实例保留且暂停渲染。
- `published`：稳定功能，进入生产包并可添加。

发布清单及 `vite.config.ts` 的构建断言必须同步；永远不要因为组件能构建就标为稳定。

## 小组件结构

### 1. 主组件 (`<Widget>Widget.vue`)

小组件的主入口文件，使用 `WidgetShell` 与 `WidgetLayout` 自动响应 5 种标准尺寸：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useMyclockEngine } from './composables/useMyclockEngine'
import MyclockModal from './components/MyclockModal.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '我的时钟'
const showDetail = ref(false)

const engine = useMyclockEngine(props.widgetId)
const { items, count } = engine

function handleClick(size: LayoutSize) {
  // 点击事件（WidgetShell 已自动过滤拖拽微小位移）
}
</script>

<template>
  <WidgetShell
    :layout-size="layoutSize"
    :title="title"
    @click="handleClick(layoutSize)"
    @dblclick="showDetail = true"
  >
    <div class="widget-content-body">
      <WidgetLayout :layout-size="layoutSize">
        <template #1x1>
          <!-- 1x1 布局 -->
        </template>
        <template #1x2>
          <!-- 1x2 布局 -->
        </template>
        <template #2x1>
          <!-- 2x1 布局 -->
        </template>
        <template #2x2>
          <!-- 2x2 布局 -->
        </template>
        <template #2x4>
          <!-- 2x4 布局 -->
        </template>
      </WidgetLayout>
    </div>

    <!-- 弹窗详情管理 -->
    <MyclockModal
      v-if="showDetail"
      v-model:show="showDetail"
      :engine="engine"
    />
  </WidgetShell>
</template>

<style scoped>
.widget-content-body {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  box-sizing: border-box;
}
</style>
```

### 2. 类型定义 (`types.ts`)

定义小组件相关的 TypeScript 类型：

```typescript
export interface MyclockItem {
  id: string
  title: string
  createdAt: number
}

export interface MyclockSettings {
  enabled: boolean
  themeColor: string
}
```

### 3. Composable (`composables/use<Widget>Engine.ts`)

使用 `useWidgetStorage` 自动实现持久化存储与多实例状态隔离：

```typescript
import { computed } from 'vue'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import type { MyclockItem } from '../types'

export function useMyclockEngine(widgetId?: string) {
  const items = useWidgetStorage<MyclockItem[]>('itab-myclock-items', [], {
    widgetId,
    debounce: 300,
  })

  const count = computed(() => items.value.length)

  function addItem(title: string) {
    if (!title.trim()) return
    items.value.push({
      id: String(Date.now()),
      title: title.trim(),
      createdAt: Date.now(),
    })
  }

  function removeItem(id: string) {
    items.value = items.value.filter((item) => item.id !== id)
  }

  return {
    items,
    count,
    addItem,
    removeItem,
  }
}
```

### 4. 自动注册机制 (`index.ts`)

开发环境基于 Vite 的 `import.meta.glob` 实现了**零配置自动插件发现**。脚手架生成的 `index.ts` 会被系统自动扫描注册，无需手动修改任何核心路由或配置文件：

```typescript
import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const MyclockWidget = defineAsyncComponent(() => import('./MyclockWidget.vue'))

export default {
  id: 'component:myclock',
  title: '我的时钟',
  description: '快速开发生成的我的时钟小组件',
  icon: 'schedule',
  defaultSize: '2x2',
  defaultTabs: [],
  // 开发中默认标记为未发布（面板仅展示状态不可添加）；开发完成后改为 'published' 即可添加
  status: 'unreleased',
  component: MyclockWidget,
} satisfies WidgetModule
```

#### 发布状态说明 (`status`)

- `status: 'unreleased'`（脚手架默认值）：小组件显示“未发布”且不可添加，不进入生产包。
- `status: 'experimental'`：仅可通过明确启用实验开关后添加；正式包还须加入 `released.ts`。默认不自动放入桌面。
- `status: 'published'`：稳定发布，须通过单测、生产依赖检查及扩展端到端验证。
- `status: 'published'` 允许在开发环境添加。正式发布时还要在 `src/widgets/released.ts` 导入并加入发布列表。生产构建仅引用这份列表，并检查构建产物。
- `defaultTabs: []` 表示仅由用户主动添加。发布状态和默认展示分别配置，新组件默认保持空数组。
- 添加面板传入 `preview`。有个人数据的组件须使用独立空状态，不读写真实记录。使用 `useWidgetStorageState` 时传入 `widgetId` 与 `preview`，可选择 `syncTabs` 接收其他标签页已保存的数据。详情弹窗使用 `WidgetDialog` 管理焦点和 Esc，卡片快捷控件使用 `widget-action` 类避免触发拖拽。

### 5. 双击详情弹窗规范 (`WidgetDialog` 4 挡位)

双击小组件打开详情弹窗时，统一使用 `WidgetDialog`（或 `WidgetPanel` 传入 `size`），按内容密度选择以下 4 个标准挡位之一：

| 挡位 | 适用场景 | 桌面端尺寸 |
| :--- | :--- | :--- |
| `sm` | 轻量设置、单卡确认 | `min(440px, calc(100vw - 32px))` × 自适应（`max-height: 82vh`） |
| `md` | 列表管理、常规工具（默认） | `min(680px, calc(100vw - 48px))` × `min(560px, calc(100vh - 64px))` |
| `lg` | 复合面板、月历/多视图 | `min(920px, calc(100vw - 64px))` × `min(640px, calc(100vh - 64px))` |
| `xl` | 双栏编辑器、高密度工作台 | `min(1120px, calc(100vw - 80px))` × `min(700px, calc(100vh - 80px))` |

- 窄屏（`<= 760px`）下，`WidgetDialog` 会自动收口为全宽自适应。
- 若弹窗内部有完全自定义的多栏结构（如备忘录、万年历），可设置 `:show-header="false"` 并传入 `aria-label` 与 `panel-class`，由外壳统一管理尺寸、焦点锁定、`ESC` 与遮罩关闭。

## 开发流程

### 步骤 1: 使用脚手架一键生成

运行脚手架命令生成完整规范代码：

```bash
npm run create-widget <widget-id> [title] [icon]
```

### 步骤 2: 启动开发与实时预览

1. 启动开发服务器：
   ```bash
   npm run dev
   ```

2. **本地调试上桌**：脚手架默认生成 `status: 'unreleased'`（面板中按钮禁用，防止未完成组件被误添加）。本地开发调试时，请先临时将 `src/widgets/<widget-id>/index.ts` 中的 `status` 改为 `'published'`，即可在「添加组件」面板点击 **“添加”** 放入桌面调试。

3. 测试 5 种布局尺寸（`1x1`、`1x2`、`2x1`、`2x2`、`2x4`）以及双击打开的 `WidgetDialog` 弹窗效果。

4. **提交前状态确认**：提交前根据成熟度设为 `unreleased`、`experimental` 或 `published`；稳定发布前确认离线声明、尺寸支持及存储隔离准确。

### 步骤 4: 编写单元测试

在 `src/__tests__/` 目录创建测试文件：

```typescript
// __tests__/myclock.spec.ts
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import MyclockWidget from '@/widgets/myclock/MyclockWidget.vue'

describe('MyclockWidget', () => {
  it('renders correctly', () => {
    const wrapper = mount(MyclockWidget)
    expect(wrapper.exists()).toBe(true)
  })

  it('displays loading state', () => {
    const wrapper = mount(MyclockWidget)
    expect(wrapper.text()).toContain('加载中')
  })
})
```

运行测试：

```bash
npm run test:unit
```

## API 参考

### Props

小组件可以接收以下 props：

```typescript
interface WidgetProps {
  layoutSize: LayoutSize     // 当前布局尺寸
  widgetId?: string          // 当前组件实例 ID
}
```

### 数据持久化

#### 项目存储封装

普通小组件优先使用 `useWidgetStorage`。它提供响应式数据、自动持久化、按实例隔离和 schema 迁移，并在 IndexedDB 不可用时回退到本地存储。默认使用 `localStorage`。大数据可显式选择 IndexedDB 驱动。

```typescript
import { useWidgetStorage } from '@/composables/useWidgetStorage'

const settings = useWidgetStorage('itab-my-widget-settings', { theme: 'system' }, {
  widgetId,
  debounce: 300,
})

const largeHistory = useWidgetStorage('itab-my-widget-history', [], {
  widgetId,
  driver: 'indexedDB',
  debounce: 500,
})
```

`widgetId` 默认会把数据按组件实例隔离。若配置 `scope: 'global'`，同一存储键会被该组件的所有实例共享。只有需要直接监听扩展存储变化等底层能力时才使用 `chrome.storage.local`，并提供非扩展环境下的回退处理。

存储键应以 `itab-`、`itab:` 或 `pomodoro-` 开头，才能纳入项目的备份和扩展存储同步范围。需要数据迁移时，在 `src/utils/schemaRegistry.ts` 使用 `useWidgetStorage` 的基础键注册迁移函数。当前 `version` 字段是登记信息，代码尚未持久化每个键已执行的迁移版本，迁移函数会在读取数据时运行，因此应保持幂等，并同时兼容旧数据和已迁移数据。迁移必须避免把无效或旧格式数据静默替换成默认值。

#### IndexedDB (大数据存储)

通常通过 `useWidgetStorage` 的 `driver: 'indexedDB'` 使用 IndexedDB。直接使用 `idb-keyval` 时，数据不会自动进入项目的 IndexedDB 备份流程，应先确认该数据是否需要导出、恢复或跨设备同步。

项目的备份和恢复会扫描专用 IndexedDB object store。直接操作其他 `idb-keyval` store 的数据不会被这套流程收集。

### 网络请求与扩展权限

> **扩展域名白名单提醒（Manifest V3）**：在 `npm run dev` 本地网页模式下可直接调试第三方接口；但打包为浏览器扩展后，所有外部请求域名必须在 `public/manifest.json` 的 `host_permissions` 白名单中。若你的小组件需要请求新的外部域名，请在交付时告知主项目维护者补充白名单。

#### 基础 Fetch

```typescript
async function fetchData() {
  try {
    const response = await fetch('https://api.example.com/data')
    if (!response.ok) throw new Error('Network error')
    return await response.json()
  } catch (error) {
    console.error('Fetch failed:', error)
  }
}
```

#### 缓存请求 (推荐)

```typescript
import { useCachedFetch } from '@/composables/useCachedFetch'

const { data, isLoading, error, refresh } = useCachedFetch(
  'https://api.example.com/data',
  'itab:myclock:api-cache',
  60 * 60 * 1000  // 缓存 1 小时
)
```

### VueUse 工具函数

```typescript
import { 
  useStorage,        // 响应式 localStorage
  useIntervalFn,     // 定时器
  useOnline,         // 网络状态
  useFetch,          // 网络请求
  useClipboard       // 剪贴板
} from '@vueuse/core'

// 响应式本地存储（注意使用 itab- 前缀以纳入备份范围）
const count = useStorage('itab-myclock-count', 0)

// 定时任务
const { pause, resume } = useIntervalFn(() => {
  console.log('Every second')
}, 1000)

// 网络状态
const isOnline = useOnline()
```

## 最佳实践

### 1. 性能优化

#### 使用 `shallowRef` 和 `shallowReactive`

```typescript
import { shallowRef, shallowReactive } from 'vue'

// 大型对象不需要深度响应式
const largeData = shallowRef({
  // 大量数据
})

// 数组项不需要响应式
const items = shallowReactive([])
```

#### 懒加载重量级逻辑与原生文件导出

```typescript
// 按需导出 JSON 文件（使用浏览器原生能力，无需额外第三方依赖）
function handleExport(data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'export.json'
  link.click()
  URL.revokeObjectURL(url)
}
```

#### 防抖和节流

```typescript
import { useDebounceFn, useThrottleFn } from '@vueuse/core'

// 防抖搜索
const debouncedSearch = useDebounceFn((query: string) => {
  performSearch(query)
}, 300)

// 节流滚动
const throttledScroll = useThrottleFn(() => {
  handleScroll()
}, 100)
```

### 2. 错误处理

```typescript
async function loadData() {
  try {
    const data = await fetchData()
    items.value = data
  } catch (error) {
    console.error('Failed to load data:', error)
    // 显示用户友好的错误消息
    showError('加载失败，请稍后重试')
  }
}
```

### 3. 资源生命周期

定时器、DOM 事件监听和可取消的网络请求应在组件卸载时清理。组合式函数可使用 Vue 生命周期钩子，或使用 VueUse 中自动绑定当前组件生命周期的工具。

```typescript
import { onBeforeUnmount } from 'vue'

const controller = new AbortController()
const timerId = window.setInterval(refresh, 60_000)

onBeforeUnmount(() => {
  window.clearInterval(timerId)
  controller.abort()
})
```

页面中可能同时存在多个小组件实例。请求应设置合理超时，避免组件卸载后仍更新状态，并在组件隐藏期间暂停非必要的轮询。

### 4. 类型安全

```typescript
// 使用泛型
function createItem<T extends { id: string }>(data: Omit<T, 'id'>): T {
  return {
    ...data,
    id: Date.now().toString()
  } as T
}

// 类型守卫
function isValidItem(item: unknown): item is MyclockItem {
  return (
    typeof item === 'object' &&
    item !== null &&
    'id' in item &&
    'title' in item
  )
}
```

### 5. 响应式设计

```typescript
// 使用 Tailwind 响应式类
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  <!-- 内容 -->
</div>

// 使用媒体查询
const isMobile = useMediaQuery('(max-width: 768px)')
```

### 6. 可访问性

```html
<!-- 语义化 HTML -->
<button type="button" aria-label="添加项目" @click="addItem">
  <span class="material-icons">add</span>
</button>

<!-- 键盘导航 -->
<div
  tabindex="0"
  role="button"
  @keydown.enter="handleAction"
  @keydown.space.prevent="handleAction"
>
  点击或按 Enter
</div>
```

### 7. 主题支持

```css
/* 使用 CSS 变量 */
.myclock-widget {
  background: var(--bg-color, rgba(255, 255, 255, 0.1));
  color: var(--text-color, #fff);
}

/* 或使用 Tailwind 的 dark: 前缀 */
<div class="bg-white dark:bg-gray-800 text-black dark:text-white">
```

## 示例

### 简单计数器小组件

```vue
<script setup lang="ts">
import { useStorage } from '@vueuse/core'

const count = useStorage('counter:value', 0)

function increment() {
  count.value++
}

function decrement() {
  count.value--
}

function reset() {
  count.value = 0
}
</script>

<template>
  <div class="counter-widget">
    <h3 class="text-lg font-bold mb-4">计数器</h3>
    
    <div class="text-4xl font-bold text-center mb-6">
      {{ count }}
    </div>
    
    <div class="flex gap-2">
      <button @click="decrement" class="btn btn-secondary flex-1">
        <span class="material-icons">remove</span>
      </button>
      <button @click="reset" class="btn btn-ghost flex-1">
        重置
      </button>
      <button @click="increment" class="btn btn-primary flex-1">
        <span class="material-icons">add</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.counter-widget {
  padding: 1rem;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.btn {
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
}

.btn-primary {
  background: #3B82F6;
  color: white;
}

.btn-secondary {
  background: #6B7280;
  color: white;
}

.btn-ghost {
  background: transparent;
  border: 1px solid currentColor;
}

.btn:hover {
  opacity: 0.8;
  transform: translateY(-1px);
}
</style>
```

### 带 API 请求的天气小组件

```vue
<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useCachedFetch } from '@/composables/useCachedFetch'
import { useStorage } from '@vueuse/core'

interface WeatherData {
  temp: number
  description: string
  icon: string
}

const city = useStorage('weather:city', 'Beijing')
const apiUrl = computed(() => `https://api.example.com/weather?city=${city.value}`)

const { data, isLoading, error, refresh } = useCachedFetch<WeatherData>(
  apiUrl,
  'weather:cache',
  30 * 60 * 1000  // 缓存 30 分钟
)

// 每小时自动刷新
useIntervalFn(refresh, 60 * 60 * 1000)
</script>

<template>
  <div class="weather-widget">
    <div v-if="isLoading" class="loading">
      <span class="material-icons animate-spin">refresh</span>
      加载中...
    </div>
    
    <div v-else-if="error" class="error">
      加载失败
      <button @click="refresh" class="btn-retry">重试</button>
    </div>
    
    <div v-else-if="data" class="weather-content">
      <div class="temp">{{ data.temp }}°C</div>
      <div class="desc">{{ data.description }}</div>
      <button @click="refresh" class="btn-refresh">
        <span class="material-icons">refresh</span>
      </button>
    </div>
  </div>
</template>
```

## 常见问题

**Q: 小组件可以使用第三方库吗？**

A: 可以，但建议优先使用项目已有的依赖。新增依赖前考虑体积和必要性。

**Q: 如何调试小组件？**

A: 在开发模式下使用浏览器开发者工具，或在代码中添加 `console.log`（生产构建会自动移除）。

**Q: 小组件可以访问外部 API 吗？**

A: 可以，但需要在 `public/manifest.json` 的 `host_permissions` 中添加域名权限。

**Q: 如何处理不同尺寸的布局？**

A: 使用响应式 CSS 和条件渲染：

```vue
<template>
  <div :class="['widget', `size-${props.size}`]">
    <!-- 根据 size 显示不同内容 -->
  </div>
</template>
```

**Q: 如何实现小组件设置面板？**

A: 在 `SettingsModal.vue` 中添加设置选项，通过 props 传递给小组件。

## 进阶主题

- [WebDAV 手动备份](configuration.md#webdav-手动备份)
- [性能优化技巧](performance.md)
- [国际化支持](i18n.md)

---

有问题？查看[开发指南](development-guide.md)或提交 [Issue](../../issues)。
