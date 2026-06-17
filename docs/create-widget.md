# 创建新小组件（Widget）开发指南

本文档详细说明如何在 iTabLink 项目中创建一个新的小组件。

---

## 目录

- [架构概览](#架构概览)
- [快速开始](#快速开始)
- [详细步骤](#详细步骤)
  - [Step 1: 创建 Widget 目录与文件](#step-1-创建-widget-目录与文件)
  - [Step 2: 编写 Widget 组件](#step-2-编写-widget-组件)
  - [Step 3: 创建 index.ts 入口](#step-3-创建-indexts-入口)
  - [Step 4: 注册到 registry.ts](#step-4-注册到-registryts)
  - [Step 5: 添加持久化存储（可选）](#step-5-添加持久化存储可选)
  - [Step 6: 抽取 Composable（可选）](#step-6-抽取-composable可选)
- [核心概念](#核心概念)
  - [LayoutSize 尺寸系统](#layoutsize-尺寸系统)
  - [Shell 容器组件](#shell-容器组件)
  - [WidgetLayout 多尺寸路由](#widgetlayout-多尺寸路由)
  - [WidgetPanel 弹窗面板](#widgetpanel-弹窗面板)
  - [useWidgetStorage 持久化](#usewidgetstorage-持久化)
- [完整示例](#完整示例)
- [开发规范](#开发规范)
- [调试与测试](#调试与测试)

---

## 架构概览

```
src/widgets/
├── registry.ts              ← 全局注册表（元数据 + 异步组件映射）
├── types.ts                 ← WidgetModule 接口定义
├── quote/                   ← 示例：每日一言
│   ├── index.ts             ← 模块入口（元数据 + 异步组件导出）
│   └── QuoteWidget.vue      ← 组件实现
├── todo/                    ← 示例：待办事项（含子组件）
│   ├── index.ts
│   ├── TodoWidget.vue
│   └── components/
│       └── TodoManager.vue
└── [your-widget]/           ← 你的新组件
    ├── index.ts
    └── YourWidget.vue

src/composables/
└── [your-widget]/           ← 可选：业务逻辑 composable
    └── useYourWidget.ts
```

**关键设计原则：**
- 每个 Widget 是一个独立的 **异步 chunk**，不会增加主包体积
- Widget 通过 `defineAsyncComponent` 懒加载，仅在用户布局中包含时才加载
- 所有 Widget 接收统一的 `layoutSize` prop，必须响应 5 种尺寸

---

## 快速开始

以创建一个「番茄钟」widget 为例（假设 id 为 `component:example`），最少只需 3 个文件：

```
src/widgets/example/
├── index.ts
└── ExampleWidget.vue
```

加上在 `src/widgets/registry.ts` 中注册两处代码即可。

---

## 详细步骤

### Step 1: 创建 Widget 目录与文件

```bash
mkdir src/widgets/example
touch src/widgets/example/index.ts
touch src/widgets/example/ExampleWidget.vue
```

### Step 2: 编写 Widget 组件

**`src/widgets/example/ExampleWidget.vue`**

```vue
<script setup lang="ts">
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()
</script>

<template>
  <WidgetShell :layout-size="layoutSize" title="示例组件">
    <article class="example-widget">
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 最小尺寸 -->
        <template #1x1>
          <div class="flex items-center justify-center h-full">
            <span class="material-symbols-outlined text-2xl">widgets</span>
          </div>
        </template>

        <!-- 1x2 扁长尺寸 -->
        <template #1x2>
          <div class="flex items-center justify-center h-full px-4">
            <p class="text-sm text-slate-300">示例内容</p>
          </div>
        </template>

        <!-- 2x1 窄高尺寸 -->
        <template #2x1>
          <div class="flex flex-col items-center justify-center h-full p-3">
            <span class="material-symbols-outlined text-3xl mb-2">widgets</span>
            <p class="text-xs text-slate-400">示例组件</p>
          </div>
        </template>

        <!-- 2x2 标准尺寸（默认） -->
        <template #2x2>
          <div class="flex flex-col justify-between h-full p-4">
            <h3 class="text-base font-medium text-slate-100">示例组件</h3>
            <p class="text-sm text-slate-300 flex-1 mt-2">
              这里是你的主要内容区域
            </p>
            <div class="flex justify-end">
              <button class="text-slate-500 hover:text-blue-400 transition-colors">
                <span class="material-symbols-outlined text-lg">settings</span>
              </button>
            </div>
          </div>
        </template>

        <!-- 2x4 宽屏尺寸 -->
        <template #2x4>
          <div class="grid grid-cols-2 h-full p-5 gap-4">
            <div class="flex flex-col justify-center">
              <h3 class="text-lg font-medium text-slate-100">示例组件</h3>
              <p class="text-sm text-slate-300 mt-2">宽屏模式下可以展示更多内容</p>
            </div>
            <div class="flex items-center justify-center">
              <span class="material-symbols-outlined text-5xl text-blue-400">widgets</span>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>
  </WidgetShell>
</template>

<style scoped>
.example-widget {
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
}
</style>
```

**Props 说明：**

| Prop | 类型 | 说明 |
|------|------|------|
| `layoutSize` | `'1x1' \| '1x2' \| '2x1' \| '2x2' \| '2x4'` | 当前渲染尺寸，由网格系统注入 |
| `widgetId` | `string?` | 组件实例 ID（如 `component:example#0`），用于多实例隔离 |

### Step 3: 创建 index.ts 入口

**`src/widgets/example/index.ts`**

```ts
import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const ExampleWidget = defineAsyncComponent(() => import('./ExampleWidget.vue'))

export default {
  id: 'component:example',
  title: '示例组件',
  description: '这是一个示例组件的描述，会显示在组件选择器中',
  icon: 'widgets',               // Material Icons 图标名
  defaultSize: '2x2',            // 默认添加时的尺寸
  defaultTabs: ['office'],       // 默认出现在哪些 tab 中
  component: ExampleWidget,
} satisfies WidgetModule
```

### Step 4: 注册到 registry.ts

编辑 `src/widgets/registry.ts`，需要添加 **两处** 代码：

**① 在 `widgetDefinitions` 数组中添加元数据：**

```ts
export const widgetDefinitions: WidgetDefinition[] = [
  // ... 现有组件
  {
    id: 'component:example',
    title: '示例组件',
    description: '这是一个示例组件的描述，会显示在组件选择器中',
    icon: 'widgets',
    defaultSize: '2x2',
    defaultTabs: ['office'],
  },
]
```

**② 在 `widgetComponentRegistry` 中添加异步组件映射：**

```ts
export const widgetComponentRegistry: Record<WidgetId, any> = {
  // ... 现有组件
  'component:example': defineAsyncComponent(() => import('./example/ExampleWidget.vue')),
}
```

> 完成以上步骤后，新组件会自动出现在「添加小组件」面板中，用户可以将其拖入网格布局。

### Step 5: 添加持久化存储（可选）

如果你的 Widget 需要保存用户数据，使用 `useWidgetStorage`：

```vue
<script setup lang="ts">
import { useWidgetStorage } from '../../composables/useWidgetStorage'

interface MyWidgetData {
  count: number
  items: string[]
}

// 基本用法 — localStorage 自动持久化
const data = useWidgetStorage<MyWidgetData>('itab-example-data', {
  count: 0,
  items: [],
})

// 直接读写，自动保存
data.value.count++
data.value.items.push('new item')
```

**高级选项：**

```ts
// IndexedDB 驱动（适合大数据量）
const largeData = useWidgetStorage('itab-example-large', defaultValue, {
  driver: 'indexedDB',
  debounce: 300,     // 写入防抖 300ms
})

// 按 Widget 实例隔离
const instanceData = useWidgetStorage('itab-example', defaultValue, {
  widgetId: props.widgetId,
  scope: 'widget',
})
```

**localStorage key 命名规范：** `itab-{widget名称}-{数据类型}`

例如：`itab-todo-list`、`itab-weather-city`、`itab-pomodoro-history`

### Step 6: 抽取 Composable（可选）

当 Widget 逻辑复杂时，建议抽取 composable：

```bash
mkdir src/composables/example
touch src/composables/example/useExample.ts
```

**`src/composables/example/useExample.ts`**

```ts
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useWidgetStorage } from '../useWidgetStorage'

export function useExample(widgetId?: string) {
  const config = useWidgetStorage('itab-example-config', {
    refreshInterval: 60000,
  })

  const data = ref<string[]>([])
  const isLoading = ref(false)

  async function fetchData() {
    isLoading.value = true
    try {
      // ... 你的业务逻辑
    } finally {
      isLoading.value = false
    }
  }

  let timer: number | undefined
  onMounted(() => {
    fetchData()
    timer = window.setInterval(fetchData, config.value.refreshInterval)
  })
  onUnmounted(() => {
    if (timer) clearInterval(timer)
  })

  return { data, isLoading, config, fetchData }
}
```

然后在 Widget 中使用：

```vue
<script setup lang="ts">
import { useExample } from '../../composables/example/useExample'

const props = defineProps<{ layoutSize: LayoutSize; widgetId?: string }>()
const { data, isLoading, fetchData } = useExample(props.widgetId)
</script>
```

---

## 核心概念

### LayoutSize 尺寸系统

每个 Widget 必须支持 5 种布局尺寸：

| 尺寸 | 网格占位 | 适用内容 |
|------|----------|----------|
| `1x1` | 1列 × 1行 | 图标 + 极简信息 |
| `1x2` | 2列 × 1行 | 单行文字 / 进度条 |
| `2x1` | 1列 × 2行 | 竖向列表 / 紧凑信息 |
| `2x2` | 2列 × 2行 | **标准尺寸**，主要交互内容 |
| `2x4` | 4列 × 2行 | 宽屏展示，可分栏布局 |

> 用户可以通过右键菜单切换任一组件的尺寸，所以所有 5 种模板都应有合理的展示。

### Shell 容器组件

`WidgetShell` 是所有 Widget 的最外层容器：

```vue
<WidgetShell :layout-size="layoutSize" title="组件名" @click="handleClick">
  <!-- 你的内容 -->
</WidgetShell>
```

它提供：
- 统一的圆角、毛玻璃背景、阴影样式
- 拖拽 vs 点击的智能区分（通过 `useWidgetClick` 内部处理）
- 可选的标题标签显示
- 基于 `layoutSize` 的 CSS 尺寸变量注入

### WidgetLayout 多尺寸路由

`WidgetLayout` 根据 `layoutSize` 自动渲染对应的具名 slot：

```vue
<WidgetLayout :layout-size="layoutSize">
  <template #1x1>...</template>
  <template #1x2>...</template>
  <template #2x1>...</template>
  <template #2x2>...</template>
  <template #2x4>...</template>
</WidgetLayout>
```

只有当前尺寸对应的 slot 会被渲染，其余不会挂载。

### WidgetPanel 弹窗面板

用于展示详情、设置等展开内容：

```vue
<script setup lang="ts">
import WidgetPanel from '../../components/itab/WidgetPanel.vue'
const showPanel = ref(false)
</script>

<template>
  <WidgetShell @click="showPanel = true">
    <!-- ... -->
    <WidgetPanel v-model:show="showPanel" title="详情面板" type="vertical">
      <div class="p-6">
        <!-- 面板内容 -->
      </div>
    </WidgetPanel>
  </WidgetShell>
</template>
```

**type 选项：**
- `vertical` — 竖向弹窗（默认高度较高）
- `horizontal` — 横向弹窗
- `compact` — 紧凑型小面板

### useWidgetStorage 持久化

```ts
function useWidgetStorage<T>(key: string, defaultValue: T, options?: WidgetStorageOptions): Ref<T>
```

| 选项 | 类型 | 说明 |
|------|------|------|
| `widgetId` | `string` | 实例 ID，用于多实例隔离 |
| `scope` | `'widget' \| 'global'` | `widget` 按实例隔离，`global` 全局共享 |
| `debounce` | `number` | 写入防抖延迟（ms） |
| `driver` | `'localStorage' \| 'indexedDB'` | 存储驱动，大数据用 IndexedDB |
| `migrate` | `(old: any) => T` | 数据版本迁移函数 |

返回一个响应式 `Ref<T>`，修改即自动持久化。

---

## 完整示例

以下是一个带持久化、面板、多尺寸的完整 Widget 示例：

**`src/widgets/example/ExampleWidget.vue`**

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import WidgetPanel from '../../components/itab/WidgetPanel.vue'
import { useWidgetStorage } from '../../composables/useWidgetStorage'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

interface CounterData {
  count: number
  lastClicked: string | null
}

const data = useWidgetStorage<CounterData>('itab-example-counter', {
  count: 0,
  lastClicked: null,
})

const showPanel = ref(false)

function increment() {
  data.value.count++
  data.value.lastClicked = new Date().toLocaleString()
}

const displayCount = computed(() => {
  const c = data.value.count
  if (c >= 10000) return `${(c / 10000).toFixed(1)}w`
  if (c >= 1000) return `${(c / 1000).toFixed(1)}k`
  return String(c)
})
</script>

<template>
  <WidgetShell :layout-size="layoutSize" title="计数器" @click="showPanel = true">
    <article class="counter-widget">
      <WidgetLayout :layout-size="layoutSize">
        <template #1x1>
          <div class="flex flex-col items-center justify-center h-full">
            <span class="text-xl font-bold text-blue-400">{{ displayCount }}</span>
          </div>
        </template>

        <template #1x2>
          <div class="flex items-center justify-between h-full px-4">
            <span class="text-sm text-slate-300">计数器</span>
            <span class="text-lg font-bold text-blue-400">{{ displayCount }}</span>
          </div>
        </template>

        <template #2x1>
          <div class="flex flex-col items-center justify-center h-full gap-2">
            <span class="text-2xl font-bold text-blue-400">{{ displayCount }}</span>
            <button
              class="px-3 py-1 text-xs bg-blue-500/20 text-blue-300 rounded-full"
              @click.stop="increment"
            >+1</button>
          </div>
        </template>

        <template #2x2>
          <div class="flex flex-col justify-between h-full p-4">
            <div>
              <h3 class="text-sm text-slate-400">当前计数</h3>
              <p class="text-3xl font-bold text-blue-400 mt-1">{{ displayCount }}</p>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-xs text-slate-500" v-if="data.lastClicked">
                {{ data.lastClicked }}
              </span>
              <button
                class="px-4 py-2 bg-blue-500/20 text-blue-300 rounded-lg text-sm hover:bg-blue-500/30 transition-colors"
                @click.stop="increment"
              >+1</button>
            </div>
          </div>
        </template>

        <template #2x4>
          <div class="grid grid-cols-2 h-full p-5 gap-4">
            <div class="flex flex-col justify-center">
              <h3 class="text-sm text-slate-400 mb-1">当前计数</h3>
              <p class="text-4xl font-bold text-blue-400">{{ data.count }}</p>
              <p class="text-xs text-slate-500 mt-2" v-if="data.lastClicked">
                上次点击：{{ data.lastClicked }}
              </p>
            </div>
            <div class="flex items-center justify-center">
              <button
                class="px-6 py-3 bg-blue-500/20 text-blue-300 rounded-xl text-base hover:bg-blue-500/30 transition-colors"
                @click.stop="increment"
              >点击 +1</button>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <WidgetPanel v-model:show="showPanel" title="计数器详情" type="vertical">
      <div class="p-6">
        <div class="text-center mb-6">
          <p class="text-5xl font-bold text-blue-400">{{ data.count }}</p>
          <p class="text-sm text-slate-400 mt-2">总计数</p>
        </div>
        <button
          class="w-full py-3 bg-red-500/20 text-red-300 rounded-lg hover:bg-red-500/30 transition-colors"
          @click="data.count = 0; data.lastClicked = null"
        >重置计数器</button>
      </div>
    </WidgetPanel>
  </WidgetShell>
</template>

<style scoped>
.counter-widget {
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
}
</style>
```

---

## 开发规范

### 必须遵守

1. **100% Composition API + `<script setup lang="ts">`** — 禁止 Options API
2. **必须支持全部 5 种 `LayoutSize`** — 用 `WidgetLayout` 的具名 slot
3. **必须接收 `layoutSize` 和 `widgetId?` props**
4. **必须用 `WidgetShell` 包裹** — 确保统一的视觉和交互
5. **组件内交互按钮需 `@click.stop`** — 防止冒泡触发 WidgetShell 的点击事件
6. **localStorage key 统一前缀 `itab-`** — 例如 `itab-example-config`

### 建议遵守

7. **逻辑超过 100 行时，抽取到 `src/composables/{widget}/` 目录下**
8. **子组件放在 `src/widgets/{widget}/components/` 下**
9. **样式优先使用 Tailwind utility classes**，复杂样式用 `<style scoped>`
10. **外部 API 调用需有 fallback**（离线/API key 缺失时的默认数据）
11. **大数据量使用 `driver: 'indexedDB'`** 并配合 `debounce`
12. **图标使用 Material Symbols Outlined** — 在 https://fonts.google.com/icons 查找

### 禁止事项

- 不要在 Widget 中直接 `import` 其他 Widget
- 不要使用全局事件总线（`mitt`、`EventBus`）
- 不要在 Widget 中修改全局 store 的布局/侧边栏状态
- 不要在顶层使用 `setInterval` 而不清理（必须 `onUnmounted` 中清除）

---

## 调试与测试

### 开发模式

```bash
# 启动 Vite dev server（浏览器直接打开）
npm run dev

# 或启动 extension watch 模式（修改后自动编译到 dist/）
npm run dev:ext
```

### 验证组件是否注册成功

1. 启动开发服务器
2. 点击桌面 `+` 按钮打开「添加小组件」面板
3. 确认新组件出现在列表中（含标题、描述、图标）
4. 将其添加到桌面，依次切换 5 种尺寸验证布局

### 单元测试

在 `src/__tests__/` 下创建测试文件：

```ts
// src/__tests__/ExampleWidget.spec.ts
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ExampleWidget from '../widgets/example/ExampleWidget.vue'

describe('ExampleWidget', () => {
  it('renders in 2x2 size', () => {
    const wrapper = mount(ExampleWidget, {
      props: { layoutSize: '2x2' },
    })
    expect(wrapper.text()).toContain('示例组件')
  })
})
```

```bash
npm run test:unit
```

### 构建验证

```bash
npm run build
```

确认：
- 构建成功无 TypeScript 错误
- `dist/assets/` 下出现了新组件的独立 chunk 文件
- 主入口 `index-*.js` 体积未增长（新组件应为独立 chunk）

---

## 文件清单（Checklist）

创建新组件时，确认以下文件已正确创建/修改：

- [ ] `src/widgets/{name}/index.ts` — 模块入口
- [ ] `src/widgets/{name}/{Name}Widget.vue` — 组件实现
- [ ] `src/widgets/registry.ts` — 添加 `widgetDefinitions` 条目
- [ ] `src/widgets/registry.ts` — 添加 `widgetComponentRegistry` 条目
- [ ] （可选）`src/composables/{name}/use{Name}.ts` — 业务逻辑
- [ ] （可选）`src/widgets/{name}/components/` — 子组件
- [ ] （可选）`src/__tests__/{Name}Widget.spec.ts` — 单元测试
