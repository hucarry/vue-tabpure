# 小组件开发指南

本文档详细介绍如何为 iTabLink 创建新的小组件。

## 目录

- [快速开始](#快速开始)
- [小组件结构](#小组件结构)
- [开发流程](#开发流程)
- [API 参考](#api-参考)
- [最佳实践](#最佳实践)
- [示例](#示例)

## 快速开始

### 使用脚手架工具

项目提供了自动化脚手架工具，可以快速生成小组件模板：

```bash
npm run create-widget <widget-id> [title] [icon]
```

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
│   └── useMyclockData.ts   # 数据管理逻辑
└── components/              # 子组件目录
    └── MyclockModal.vue    # 弹窗组件（可选）
```

## 小组件结构

### 1. 主组件 (`<Widget>Widget.vue`)

小组件的主入口文件，负责渲染和交互逻辑。

```vue
<script setup lang="ts">
import { useMyclockData } from './composables/useMyclockData'
import type { MyclockSettings } from './types'

// 接收设置 props
interface Props {
  settings?: MyclockSettings
}

const props = withDefaults(defineProps<Props>(), {
  settings: () => ({ enabled: true, themeColor: '#3B82F6' })
})

// 使用 composable 管理数据
const { items, addItem, removeItem, isLoading } = useMyclockData()
</script>

<template>
  <div class="myclock-widget">
    <!-- 小组件内容 -->
    <div v-if="isLoading">加载中...</div>
    <div v-else>
      <!-- 渲染逻辑 -->
    </div>
  </div>
</template>

<style scoped>
.myclock-widget {
  /* 样式 */
}
</style>
```

### 2. 类型定义 (`types.ts`)

定义小组件相关的 TypeScript 类型：

```typescript
// 数据项类型
export interface MyclockItem {
  id: string
  title: string
  createdAt: number
}

// 设置类型
export interface MyclockSettings {
  enabled: boolean
  themeColor: string
  // 添加更多设置项
}
```

### 3. Composable (`composables/use<Widget>Data.ts`)

封装业务逻辑和状态管理：

```typescript
import { ref, onMounted } from 'vue'
import type { MyclockItem } from '../types'

const STORAGE_KEY = 'myclock_items'

export function useMyclockData() {
  const items = ref<MyclockItem[]>([])
  const isLoading = ref(true)

  // 加载数据
  async function loadItems() {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEY)
      items.value = result[STORAGE_KEY] || []
    } catch (error) {
      console.error('Failed to load items:', error)
    } finally {
      isLoading.value = false
    }
  }

  // 保存数据
  async function saveItems() {
    try {
      await chrome.storage.local.set({ [STORAGE_KEY]: items.value })
    } catch (error) {
      console.error('Failed to save items:', error)
    }
  }

  // 添加项目
  function addItem(item: Omit<MyclockItem, 'id' | 'createdAt'>) {
    const newItem: MyclockItem = {
      ...item,
      id: Date.now().toString(),
      createdAt: Date.now()
    }
    items.value.push(newItem)
    saveItems()
  }

  // 删除项目
  function removeItem(id: string) {
    items.value = items.value.filter(item => item.id !== id)
    saveItems()
  }

  onMounted(loadItems)

  return {
    items,
    isLoading,
    addItem,
    removeItem
  }
}
```

### 4. 子组件 (`components/`)

可选的子组件，如弹窗、面板等：

```vue
<!-- components/MyclockModal.vue -->
<script setup lang="ts">
interface Props {
  isOpen: boolean
}

interface Emits {
  (e: 'close'): void
  (e: 'submit', data: any): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()
</script>

<template>
  <div v-if="isOpen" class="modal-overlay" @click.self="emit('close')">
    <div class="modal-content">
      <!-- 弹窗内容 -->
    </div>
  </div>
</template>
```

## 开发流程

### 步骤 1: 注册小组件

在 `src/data/itab.ts` 或相应的注册文件中添加小组件定义：

```typescript
import type { WidgetDefinition } from '../types/itab'

export const widgetDefinitions: WidgetDefinition[] = [
  // ... 其他小组件
  {
    id: 'component:myclock',
    title: '我的时钟',
    description: '一个自定义的时钟小组件',
    icon: 'schedule',
    defaultSize: '1x1',
    defaultTabs: ['office', 'favorite']
  }
]
```

### 步骤 2: 组件懒加载注册

在 `src/composables/useGridItems.ts` 中添加懒加载映射：

```typescript
function getWidgetComponent(widgetId: WidgetId) {
  const componentMap: Record<string, () => Promise<any>> = {
    'component:weather': () => import('@/widgets/weather/WeatherWidget.vue'),
    'component:calendar': () => import('@/widgets/calendar/CalendarWidget.vue'),
    // 添加你的小组件
    'component:myclock': () => import('@/widgets/myclock/MyclockWidget.vue'),
  }
  
  return componentMap[widgetId] || null
}
```

### 步骤 3: 开发和测试

1. 启动开发服务器：
   ```bash
   npm run dev
   ```

2. 在浏览器中访问 `http://localhost:3000`

3. 在设置面板中启用你的小组件

4. 测试各种尺寸和状态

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
  settings?: WidgetSettings  // 用户配置的设置
  size?: LayoutSize          // 当前布局尺寸
}
```

### 数据持久化

#### Chrome Storage API

```typescript
// 保存数据
await chrome.storage.local.set({ key: value })

// 读取数据
const result = await chrome.storage.local.get('key')
const value = result.key

// 监听变化
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.key) {
    console.log('Value changed:', changes.key.newValue)
  }
})
```

#### IndexedDB (大数据存储)

```typescript
import { get, set, del } from 'idb-keyval'

// 保存
await set('myclock:data', largeData)

// 读取
const data = await get('myclock:data')

// 删除
await del('myclock:data')
```

### 网络请求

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
  'myclock:api-cache',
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

// 响应式本地存储
const count = useStorage('myclock:count', 0)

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

#### 懒加载重量级依赖

```typescript
// 按需导入
async function handleExport() {
  const { saveAs } = await import('file-saver')
  saveAs(blob, 'export.json')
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

### 3. 类型安全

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

### 4. 响应式设计

```typescript
// 使用 Tailwind 响应式类
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  <!-- 内容 -->
</div>

// 使用媒体查询
const isMobile = useMediaQuery('(max-width: 768px)')
```

### 5. 可访问性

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

### 6. 主题支持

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

- [与 Supabase 集成](supabase-integration.md)
- [性能优化技巧](performance.md)
- [国际化支持](i18n.md)

---

有问题？查看[开发指南](development-guide.md)或提交 [Issue](../../issues)。
