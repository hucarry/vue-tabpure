# 小组件模板化分析报告

## 项目概况

| 指标 | 数值 |
|------|------|
| 小组件总数 | 21 个 |
| 单文件总代码量 | ~660 KB（.vue 文件） |
| 平均每个组件 | ~31 KB |
| 最大组件 | [ConverterWidget.vue](file:///e:/Desktop/itab/vue-itablink/src/widgets/converter/ConverterWidget.vue) (71.4 KB) |
| 最小组件 | [QuoteWidget.vue](file:///e:/Desktop/itab/vue-itablink/src/widgets/quote/QuoteWidget.vue) (11.4 KB) |

---

## 已有的共享基础设施

项目已经做了一部分抽象，这是好的起点：

| 组件/Composable | 用途 | 使用率 |
|----------------|------|--------|
| [WidgetShell](file:///e:/Desktop/itab/vue-itablink/src/components/itab/WidgetShell.vue) | 统一尺寸 CSS 变量、底部标签 | 21/21 (100%) |
| [WidgetPanel](file:///e:/Desktop/itab/vue-itablink/src/components/itab/WidgetPanel.vue) | 统一弹窗容器 | 12/21 (57%) |
| [WidgetCardHeader](file:///e:/Desktop/itab/vue-itablink/src/components/itab/WidgetCardHeader.vue) | 卡片标题栏 + 操作按钮 | 4/21 (19%) |
| [WidgetEmpty](file:///e:/Desktop/itab/vue-itablink/src/components/itab/WidgetEmpty.vue) | 空状态提示 | 4/21 (19%) |
| [useWidgetClick](file:///e:/Desktop/itab/vue-itablink/src/composables/useWidgetClick.ts) | Pointer 拖拽/点击冲突处理 | 19/21 (90%) |
| [useWidgetStorage](file:///e:/Desktop/itab/vue-itablink/src/composables/useWidgetStorage.ts) | localStorage 响应式存储 | 6/21 (29%) |

---

## 识别的可模板化层次

### 1️⃣ 注册入口 `index.ts` — 完全统一（✅ 已接近模板化）

**重复度：100%（21/21 个组件完全相同的结构）**

每个 widget 的 `index.ts` 都是完全同构的：

```typescript
import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const XxxWidget = defineAsyncComponent(() => import('./XxxWidget.vue'))

export default {
  id: 'component:xxx',
  title: '...',
  description: '...',
  icon: '...',
  defaultSize: '2x2',
  defaultTabs: ['office', 'search'],
  component: XxxWidget,
} satisfies WidgetModule
```

> [!TIP]
> **建议**：这一层已经很好了。可以考虑做一个脚手架命令（如 `pnpm create-widget`）来自动生成新组件的 `index.ts` + `.vue` 文件骨架，减少手动复制粘贴。

---

### 2️⃣ 根容器 CSS 样式 — 高优先级模板化 🔴

**重复度：100%（21/21 个组件都手写了几乎完全相同的根样式）**

每个组件都重复书写了这段几乎一模一样的基础样式：

```css
.xxx-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  border-radius: var(--widget-radius) !important;
  background: rgba(30, 41, 59, 0.75);       /* 微调色值 */
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  color: #f8fafc;
  user-select: none;
  cursor: pointer;
}
.xxx-widget:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.55);
}
```

**差异仅在于**：`background` 色值（13 个用深色毛玻璃，其余如 Notes 用浅绿色、Countdown 自定义背景）。

> [!IMPORTANT]
> **建议：提取 `.widget-base` 全局 CSS 类**
> 
> 在 [WidgetShell.vue](file:///e:/Desktop/itab/vue-itablink/src/components/itab/WidgetShell.vue) 中添加默认的 `.widget-base` 样式，将 13 行重复 CSS 减少到 0。各组件只需 override 背景色。
> 
> **预估收益：每个组件减少 ~15 行重复 CSS，总计减少 ~315 行。**

---

### 3️⃣ Pointer 交互骨架 — 高优先级模板化 🔴

**重复度：90%（19/21 个组件完全相同的结构）**

每个组件重复书写的 script + template 交互骨架：

```vue
<!-- Script 部分 -->
const showDetail = ref(false)
const {
  onPointerDown: handlePointerDown,
  onPointerMove: handlePointerMove,
  onPointerUp: handlePointerUp,
} = useWidgetClick(() => {
  showDetail.value = true
})

<!-- Template 部分 -->
<article
  class="xxx-widget"
  :class="[`xxx-widget-${layoutSize}`]"
  @pointerdown="handlePointerDown"
  @pointermove="handlePointerMove"
  @pointerup="handlePointerUp"
>
```

> [!IMPORTANT]
> **建议：将 Pointer 事件绑定下沉到 WidgetShell 中**
> 
> 让 `WidgetShell` 接管 `pointer` 事件绑定和 `showDetail` 状态管理，通过 `defineExpose` 或 `v-model:show` 暴露。各组件不再需要手动绑定 3 个 pointer 事件处理器。
> 
> **预估收益：每个组件减少 ~12 行重复代码，总计减少 ~228 行。**

---

### 4️⃣ 磁贴尺寸布局切换 — 中优先级模板化 🟡

**重复度：100%（全部 21 个组件都有 5 种尺寸的 `v-if/v-else-if` 分支）**

每个组件都必须手动实现 5 种布局（`1x1`、`1x2`、`2x1`、`2x2`、`2x4`）的 `v-if` 切换。虽然每种布局的内容不同，但这个模式本身可以模板化。

当前写法：
```vue
<div v-if="layoutSize === '1x1'" class="xxx-tile-1x1">...</div>
<div v-else-if="layoutSize === '1x2'" class="xxx-tile-1x2">...</div>
<div v-else-if="layoutSize === '2x1'" class="xxx-tile-2x1">...</div>
<div v-else-if="layoutSize === '2x2'" class="xxx-tile-2x2">...</div>
<div v-else-if="layoutSize === '2x4'" class="xxx-tile-2x4">...</div>
```

> [!TIP]
> **建议：提供具名插槽容器组件 `WidgetLayout`**
> 
> ```vue
> <WidgetLayout :layout-size="layoutSize">
>   <template #1x1>...</template>
>   <template #1x2>...</template>
>   <template #2x1>...</template>
>   <template #2x2>...</template>
>   <template #2x4>...</template>
> </WidgetLayout>
> ```
> 
> 让 `WidgetLayout` 封装布局切换逻辑和对应的容器 class 名（如 `.widget-layout-1x1`），统一尺寸容器的 flex/grid 布局基础样式。

---

### 5️⃣ 列表型数据管理 — 中优先级模板化 🟡

**重复度：有 6 个组件使用了 `useWidgetStorage`，另外 6 个手写了 `localStorage` 逻辑**

两种数据持久化方式并存：

| 方式 | 组件 |
|------|------|
| `useWidgetStorage` | todo, clipboard, bookmarks, pomodoro, finance, notes |
| 手写 `localStorage` | countdown, calendar, soundscape, offwork, translator, netspeed |

手写 `localStorage` 的组件（如 Countdown）每个都重复了这段模式：

```typescript
function loadSettings() {
  const key = `itab-xxx-settings-${props.widgetId}`
  const saved = localStorage.getItem(key)
  if (saved) {
    try { settings.value = JSON.parse(saved) }
    catch (e) { settings.value = { ...defaultSettings } }
  } else {
    settings.value = { ...defaultSettings }
  }
}
function saveSettings() {
  if (!props.widgetId) return
  const key = `itab-xxx-settings-${props.widgetId}`
  localStorage.setItem(key, JSON.stringify(settings.value))
}
```

> [!WARNING]
> **建议：统一使用 `useWidgetStorage`，并增强支持 `widgetId` 作用域**
> 
> 目前 `useWidgetStorage` 不支持按 `widgetId` 区分实例数据。Countdown 等组件因此手写了 localStorage。应增强为：
> ```typescript
> useWidgetStorage<T>(baseKey: string, defaultValue: T, widgetId?: string)
> ```
> **预估收益：消除 6 个组件中各约 15 行的手写序列化代码。**

---

### 6️⃣ 2x4 分栏布局 — 低优先级模板化 🟢

**重复度：80%+ 的组件在 2x4 布局中使用了左右分栏**

绝大多数组件的 `2x4` 布局都采用类似的 CSS Grid 两栏布局：

```css
.xxx-tile-2x4 {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  height: 100%;
  padding: 16px;
  gap: 16px;
}
.tile-left {
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding-right: 16px;
}
```

> [!TIP]
> **建议**：作为 `WidgetLayout` 的内部实现一并处理，提供默认的 `2x4` 分栏 CSS 即可。

---

## 模板化优先级汇总

| 优先级 | 模板化项目 | 受益组件数 | 预估减少代码量 | 实施难度 |
|-------|-----------|-----------|--------------|---------|
| 🔴 高 | 根容器 CSS `.widget-base` | 21 | ~315 行 | 低 |
| 🔴 高 | Pointer 交互下沉到 Shell | 19 | ~228 行 | 中 |
| 🟡 中 | `WidgetLayout` 插槽容器 | 21 | ~105 行 | 中 |
| 🟡 中 | `useWidgetStorage` 增强 | 6 | ~90 行 | 低 |
| 🟢 低 | 2x4 分栏布局模板 | 15+ | ~60 行 | 低 |
| 🟢 低 | 脚手架 CLI 生成工具 | 未来新增 | — | 中 |

---

## 按组件分类的模板适配建议

根据组件特征，可以将 21 个组件分成 4 类，每类适配不同程度的模板：

### A 类：纯展示型（完全可模板化）
> quote, poem, offwork

特点：无用户数据管理，仅展示从 API 获取的内容。可以最大程度受益于全部 6 层模板化。

### B 类：列表管理型（高度可模板化）
> todo, clipboard, bookmarks, hotlist, finance

特点：有 CRUD 列表、搜索过滤、弹窗管理面板。这些组件结构最为相似，模板化后可节省最多代码。

### C 类：设置/配置型（部分可模板化）
> countdown, weather, calendar, pomodoro, soundscape, woodenfish, netspeed, ip

特点：有独立的 Settings 配置面板，需要按 `widgetId` 隔离数据。需要增强 `useWidgetStorage` 后才能统一。

### D 类：深度自定义型（仅基础层模板化）
> converter, translator, music, notes, answers

特点：UI 结构高度定制，内部逻辑复杂（如 Converter 有 71KB）。仅能在根容器 CSS 和 Pointer 骨架层面受益。

---

## 是否需要我制定具体的实施计划？

以上分析中，**根容器 CSS 提取** 和 **Pointer 交互下沉** 是投入产出比最高的两项，可以在不改变任何组件业务逻辑的前提下完成。如需要，我可以制定具体的实施方案。
