# 小组件（Widget）开发指南

> 本文档详细介绍如何在 vue-itablink 项目中开发一个新的小组件，以及如何在"添加小组件"面板中展示预览。

---

## 目录

- [架构概览](#架构概览)
- [目录结构](#目录结构)
- [核心类型定义](#核心类型定义)
- [开发流程：从零创建一个小组件](#开发流程从零创建一个小组件)
  - [第一步：创建 Widget 目录](#第一步创建-widget-目录)
  - [第二步：编写 Widget 组件](#第二步编写-widget-组件)
  - [第三步：编写注册入口 index.ts](#第三步编写注册入口-indexts)
  - [第四步：注册预览面板的 :deep() 选择器](#第四步注册预览面板的-deep-选择器)
- [Widget 组件编写规范](#widget-组件编写规范)
  - [Shell 容器与尺寸系统](#shell-容器与尺寸系统)
  - [多尺寸布局适配](#多尺寸布局适配)
  - [拖拽冲突处理](#拖拽冲突处理)
  - [Widget 标签](#widget-标签)
  - [弹窗交互（Teleport）](#弹窗交互teleport)
- [预览面板工作原理](#预览面板工作原理)
  - [WidgetPreviewCard 组件](#widgetpreviewcard-组件)
  - [预览缩放机制](#预览缩放机制)
  - [Tilt 3D 倾斜效果](#tilt-3d-倾斜效果)
- [自动注册机制](#自动注册机制)
- [完整示例：开发一个"倒计时"小组件](#完整示例开发一个倒计时小组件)
- [常见问题排查](#常见问题排查)

---

## 架构概览

```
用户桌面(App.vue)                    添加面板(AddIconModal.vue)
        │                                     │
        ▼                                     ▼
  useGridItems.ts                     WidgetPreviewCard.vue
        │                                     │
        ▼                                     ▼
  widgetComponentRegistry ◄──── registry.ts ────► widgetDefinitions
        │                           ▲
        ▼                           │
  YourWidget.vue              your-widget/index.ts
```

**关键流程：**
1. 每个小组件由 `src/widgets/<name>/` 目录管理
2. `index.ts` 导出组件定义（标题、描述、图标、默认尺寸等）
3. `registry.ts` 通过 `import.meta.glob` **自动扫描** 所有 `./*/index.ts`，无需手动注册
4. 桌面通过 `useGridItems.ts` 渲染组件；添加面板通过 `WidgetPreviewCard.vue` 展示预览

---

## 目录结构

```
src/widgets/
├── registry.ts              # 自动注册中心（不需要手动修改）
├── types.ts                 # WidgetModule 类型定义
├── weather/                 # 天气预报小组件
│   ├── index.ts             # 注册入口
│   └── WeatherWidget.vue    # 组件实现
├── pomodoro/                # 番茄时钟小组件
│   ├── index.ts
│   └── PomodoroWidget.vue
├── hotlist/                 # 热搜榜单小组件
│   ├── index.ts
│   └── HotlistWidget.vue
└── ...                      # 其他小组件
```

---

## 核心类型定义

### LayoutSize（尺寸类型）

```typescript
// src/types/itab.ts
export type LayoutSize = '1x1' | '1x2' | '2x1' | '2x2' | '2x4'
```

| 尺寸   | 网格占位 (w×h) | 说明       |
|--------|---------------|-----------|
| `1x1`  | 1×1           | 最小方块   |
| `1x2`  | 2×1           | 横向扁长   |
| `2x1`  | 1×2           | 纵向窄高   |
| `2x2`  | 2×2           | 标准方块   |
| `2x4`  | 4×2           | 横向超宽   |

> **命名约定**：`行×列`。`2x4` 表示占 2 行 4 列。

### WidgetDefinition（组件定义）

```typescript
// src/types/itab.ts
export interface WidgetDefinition {
  id: WidgetId              // 'component:xxx' 格式的唯一标识
  title: string             // 显示名称
  description: string       // 描述文字（添加面板中展示）
  icon: string              // Material Symbols 图标名
  defaultSize: LayoutSize   // 添加时的默认尺寸
  defaultTabs?: TabId[]     // 默认出现在哪些标签页
}
```

### WidgetModule（模块导出）

```typescript
// src/widgets/types.ts
export interface WidgetModule extends WidgetDefinition {
  component: Component      // Vue 组件引用
}
```

---

## 开发流程：从零创建一个小组件

### 第一步：创建 Widget 目录

在 `src/widgets/` 下创建以小组件英文名命名的目录：

```
src/widgets/mywidget/
├── index.ts           # 注册入口（必须）
└── MyWidget.vue       # 组件实现（必须）
```

### 第二步：编写 Widget 组件

Widget 组件必须遵循以下结构：

```vue
<script setup lang="ts">
import type { LayoutSize } from '../../types/itab'

// 1. 必须接收 layoutSize prop
const props = defineProps<{
  layoutSize: LayoutSize
}>()

// 2. 组件标题（用于底部标签显示）
const title = '我的组件'
</script>

<template>
  <!-- 3. 最外层必须是 xxx-widget-shell，并带尺寸 class -->
  <div class="mywidget-widget-shell" :class="`mywidget-widget-shell-${layoutSize}`">

    <!-- 4. 内部容器 -->
    <article class="mywidget-widget" :class="[`mywidget-widget-${layoutSize}`]">

      <!-- 5. 按尺寸条件渲染不同布局 -->
      <div v-if="layoutSize === '1x1'" class="mywidget-tile-1x1">
        <!-- 最小尺寸内容 -->
      </div>

      <div v-else-if="layoutSize === '2x2'" class="mywidget-tile-2x2">
        <!-- 标准尺寸内容 -->
      </div>

      <!-- ... 其他尺寸 -->
    </article>

    <!-- 6. 底部标签 -->
    <span class="mywidget-widget-label">{{ title }}</span>
  </div>
</template>

<style scoped>
/* 7. Shell 容器样式（尺寸计算系统） */
.mywidget-widget-shell {
  /* ... 详见下方 Shell 容器规范 */
}
</style>
```

### 第三步：编写注册入口 index.ts

```typescript
// src/widgets/mywidget/index.ts
import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const MyWidget = defineAsyncComponent(() => import('./MyWidget.vue'))

export default {
  id: 'component:mywidget',          // 必须以 'component:' 开头
  title: '我的组件',                   // 面板中显示的标题
  description: '这是一个自定义小组件',   // 面板中显示的描述
  icon: 'widgets',                   // Material Symbols 图标名
  defaultSize: '2x2',               // 默认尺寸
  defaultTabs: ['office', 'search'], // 可选：默认分配到哪些标签页
  component: MyWidget,
} satisfies WidgetModule
```

> **关键**：`id` 必须以 `component:` 开头，这是系统区分普通图标链接和小组件的标识。

### 第四步：注册预览面板的 :deep() 选择器

在 `src/components/itab/WidgetPreviewCard.vue` 的 `<style scoped>` 中，将你的 widget shell class 添加到两个 `:deep()` 选择器列表：

**1. 尺寸变量覆盖列表**（约第 380 行）：
```css
.live-widget-inner :deep(.weather-widget-shell),
/* ... 其他已有的 widget ... */
.live-widget-inner :deep(.mywidget-widget-shell) {  /* ← 新增 */
  --col-w: 88px !important;
  --widget-w-2: 199.2px !important;
  /* ... */
}
```

**2. 标签隐藏列表**（约第 410 行）：
```css
.live-widget-inner :deep(.weather-widget-label),
/* ... 其他已有的 widget ... */
.live-widget-inner :deep(.mywidget-widget-label) {  /* ← 新增 */
  display: none !important;
}
```

> **为什么需要这一步？**
> 预览面板中 widget 运行在一个被缩放的容器内，需要用固定的 CSS 变量值替代 `cqw` 容器查询单位（因为预览容器的尺寸与桌面不同）。如果不加，widget 在预览中的尺寸计算会出错。

---

## Widget 组件编写规范

### Shell 容器与尺寸系统

每个 widget 的最外层是 **shell 容器**，负责根据 `layoutSize` 计算实际的像素尺寸。以下是标准的 shell CSS 模板：

```css
.mywidget-widget-shell {
  /* 基础变量 */
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);

  /* 网格计算变量 */
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
}

/* 各尺寸的 tile 宽高覆盖 */
.mywidget-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
}
.mywidget-widget-shell-2x1 {
  --tile-h: var(--widget-h-2);
}
.mywidget-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.mywidget-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}
```

内部的 widget 容器使用 `var(--tile-w)` 和 `var(--tile-h)` 来设置宽高：

```css
.mywidget-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  /* 样式... */
}
```

### 多尺寸布局适配

使用 `v-if/v-else-if` 根据 `layoutSize` 渲染不同的内部布局：

```vue
<template>
  <div class="mywidget-widget-shell" :class="`mywidget-widget-shell-${layoutSize}`">
    <article class="mywidget-widget" :class="`mywidget-widget-${layoutSize}`">

      <!-- 1x1: 极简模式，通常只显示图标或数字 -->
      <div v-if="layoutSize === '1x1'" class="tile-1x1">
        <span class="material-symbols-outlined">widgets</span>
      </div>

      <!-- 1x2: 横向扁长，适合单行文字 + 操作按钮 -->
      <div v-else-if="layoutSize === '1x2'" class="tile-1x2">
        <span>标题</span>
        <button>操作</button>
      </div>

      <!-- 2x1: 纵向窄高，适合垂直列表 -->
      <div v-else-if="layoutSize === '2x1'" class="tile-2x1">
        <!-- 垂直布局 -->
      </div>

      <!-- 2x2: 标准尺寸，主要交互区域 -->
      <div v-else-if="layoutSize === '2x2'" class="tile-2x2">
        <!-- 完整功能布局 -->
      </div>

      <!-- 2x4: 超宽模式，可用左右分栏 -->
      <div v-else-if="layoutSize === '2x4'" class="tile-2x4">
        <div class="left-panel"><!-- 主内容 --></div>
        <div class="right-panel"><!-- 附加信息 --></div>
      </div>

    </article>
    <span class="mywidget-widget-label">{{ title }}</span>
  </div>
</template>
```

> **设计建议**：
> - `1x1`：图标 + 极简数据（如温度数字）
> - `1x2`：单行信息 + 操作按钮
> - `2x1`：竖向信息流或进度条
> - `2x2`：核心功能完整展示（**推荐默认**）
> - `2x4`：左右双栏，展示详细数据 + 操作面板

### 拖拽冲突处理

桌面网格支持拖拽排序。如果 widget 内部有点击交互（如按钮），需要区分"拖拽"和"点击"：

```typescript
// 拖拽检测模板代码
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)
const dragClickThreshold = 6  // px

function handlePointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  pointerStart.value = { x: event.clientX, y: event.clientY }
  hasDragged.value = false
}

function handlePointerMove(event: PointerEvent) {
  if (!pointerStart.value) return
  const dist = Math.hypot(
    event.clientX - pointerStart.value.x,
    event.clientY - pointerStart.value.y,
  )
  if (dist > dragClickThreshold) {
    hasDragged.value = true
  }
}

function handlePointerUp(event: PointerEvent) {
  if (event.button !== 0) return
  if (hasDragged.value) {
    // 这是拖拽，忽略
    pointerStart.value = null
    hasDragged.value = false
    return
  }
  pointerStart.value = null
  hasDragged.value = false

  // 排除按钮/输入框等元素的点击
  const target = event.target as HTMLElement
  if (target.closest('button') || target.closest('input')) return

  // 执行点击操作，如打开设置面板
  showSettings.value = true
}
```

在模板中绑定到 `article` 元素：

```vue
<article
  class="mywidget-widget"
  @pointerdown="handlePointerDown"
  @pointermove="handlePointerMove"
  @pointerup="handlePointerUp"
>
```

### Widget 标签

标签显示在 widget 下方，样式模板：

```css
.mywidget-widget-label {
  position: absolute;
  top: calc(100% + 4px);
  left: 50%;
  color: rgba(255, 255, 255, 0.85);
  font-size: 11px;
  font-weight: bold;
  transform: translateX(-50%);
  white-space: nowrap;
}
```

> 预览面板中标签会通过 `:deep()` 选择器被隐藏（`display: none !important`）。

### 弹窗交互（Teleport）

如果 widget 有弹窗/设置面板，使用 `<Teleport to="body">` 避免被 widget 容器的 `overflow: hidden` 裁剪：

```vue
<Teleport to="body">
  <Transition name="modal-fade">
    <div v-if="showSettings" class="mywidget-modal-overlay" @click.self="showSettings = false">
      <div class="mywidget-modal-container">
        <!-- 弹窗内容 -->
      </div>
    </div>
  </Transition>
</Teleport>
```

---

## 预览面板工作原理

### WidgetPreviewCard 组件

`src/components/itab/WidgetPreviewCard.vue` 负责在添加面板中渲染每个 widget 的预览卡片。

**结构解析：**

```
┌─────────────────────────────────┐
│  标题 (promo-title)              │
│  描述 (promo-desc)               │
├─────────────────────────────────┤
│  ◀  [+] 实时 Widget 预览    ▶  │  ← 可切换尺寸
├─────────────────────────────────┤
│         ● ● ● ○ ●              │  ← 轮播圆点指示器
├─────────────────────────────────┤
│  🔥 2604              [添加]    │  ← 热度 + 添加按钮
└─────────────────────────────────┘
```

**关键 props：**

| Prop | 类型 | 说明 |
|------|------|------|
| `widgetId` | `WidgetId` | widget 唯一标识 |
| `title` | `string` | 标题 |
| `description` | `string` | 描述 |
| `widgetComponent` | `Component` | 实际 Vue 组件 |
| `sizes` | `LayoutSize[]` | 可预览的尺寸列表 |
| `getWidgetStyle` | `Function` | 返回缩放样式的函数 |

### 预览缩放机制

Widget 在预览卡片中以**缩放方式**显示。`getWidgetStyle` 函数计算缩放比例：

```typescript
// AddIconModal.vue 中的缩放逻辑
function getWidgetStyle(size: LayoutSize) {
  // Widget 的实际像素尺寸
  const widgetDimensions: Record<LayoutSize, { w: number; h: number }> = {
    '1x1': { w: 79.2, h: 79.2 },
    '1x2': { w: 199.2, h: 79.2 },
    '2x1': { w: 79.2, h: 199.2 },
    '2x2': { w: 199.2, h: 199.2 },
    '2x4': { w: 439.2, h: 199.2 },
  }

  // 预览区域的可用尺寸
  const previewBounds: Record<LayoutSize, { width: number; height: number }> = {
    '1x1': { width: 66, height: 66 },
    '1x2': { width: 170, height: 66 },
    '2x1': { width: 78, height: 140 },
    '2x2': { width: 140, height: 140 },
    '2x4': { width: 340, height: 140 },
  }

  // 等比缩放
  const scale = Math.min(maxW / w, maxH / h)

  return {
    width: `${w}px`,
    height: `${h}px`,
    transform: `... scale(${scale}) ...`,
  }
}
```

### Tilt 3D 倾斜效果

AddIconModal.vue 在全局监听鼠标移动，对预览区域施加 3D 倾斜效果：

```
鼠标移入预览区域
     ↓
pointermove 事件触发
     ↓
计算鼠标相对偏移 (offsetX, offsetY)
     ↓
设置 CSS 变量：
  --preview-tilt-rotate-x
  --preview-tilt-rotate-y
     ↓
live-widget-inner 应用 transform:
  rotateX(var(--preview-tilt-rotate-x))
  rotateY(var(--preview-tilt-rotate-y))
```

---

## 自动注册机制

`src/widgets/registry.ts` 使用 Vite 的 `import.meta.glob` 实现**零配置自动注册**：

```typescript
// 自动扫描所有 ./*/index.ts 文件
const widgetModuleFiles = import.meta.glob<{ default: WidgetModule }>('./*/index.ts', {
  eager: true,
})

// 提取所有 widget 模块
const widgetModules = Object.values(widgetModuleFiles).map((module) => module.default)

// 生成定义列表（用于添加面板渲染卡片）
export const widgetDefinitions: WidgetDefinition[] = widgetModules.map(
  ({ component, ...definition }) => definition,
)

// 生成组件注册表（用于桌面渲染实际 widget）
export const widgetComponentRegistry = Object.fromEntries(
  widgetModules.map((widget) => [widget.id, widget.component]),
)
```

**这意味着**：只要你在 `src/widgets/xxx/index.ts` 中正确导出 `WidgetModule`，它就会自动出现在添加面板中。

---

## 完整示例：开发一个"倒计时"小组件

### 1. 创建文件

```
src/widgets/mycountdown/
├── index.ts
└── MyCountdownWidget.vue
```

### 2. index.ts

```typescript
import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const MyCountdownWidget = defineAsyncComponent(() => import('./MyCountdownWidget.vue'))

export default {
  id: 'component:mycountdown',
  title: '我的倒计时',
  description: '设置重要日期倒计时，支持多种尺寸展示',
  icon: 'event',
  defaultSize: '2x2',
  defaultTabs: ['office'],
  component: MyCountdownWidget,
} satisfies WidgetModule
```

### 3. MyCountdownWidget.vue（精简示例）

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
}>()

const title = '我的倒计时'
const targetDate = ref(new Date('2026-12-31'))

const daysLeft = computed(() => {
  const diff = targetDate.value.getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
})
</script>

<template>
  <div class="mycountdown-widget-shell"
       :class="`mycountdown-widget-shell-${layoutSize}`">
    <article class="mycountdown-widget"
             :class="`mycountdown-widget-${layoutSize}`">

      <div v-if="layoutSize === '1x1'" class="tile-1x1">
        <span class="days-number">{{ daysLeft }}</span>
        <span class="days-unit">天</span>
      </div>

      <div v-else-if="layoutSize === '2x2'" class="tile-2x2">
        <span class="countdown-label">距离目标</span>
        <span class="days-large">{{ daysLeft }}</span>
        <span class="days-unit-large">天</span>
      </div>

      <!-- 其他尺寸... -->

    </article>
    <span class="mycountdown-widget-label">{{ title }}</span>
  </div>
</template>

<style scoped>
.mycountdown-widget-shell {
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
}

.mycountdown-widget-shell-1x2 { --tile-w: var(--widget-w-2); }
.mycountdown-widget-shell-2x1 { --tile-h: var(--widget-h-2); }
.mycountdown-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.mycountdown-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}

.mycountdown-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 24px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  overflow: hidden;
}

.mycountdown-widget-label {
  position: absolute;
  top: calc(100% + 4px);
  left: 50%;
  color: rgba(255, 255, 255, 0.85);
  font-size: 11px;
  font-weight: bold;
  transform: translateX(-50%);
  white-space: nowrap;
}

/* ... 各尺寸内部布局样式 ... */
</style>
```

### 4. 在 WidgetPreviewCard.vue 添加 :deep() 选择器

在两个选择器列表末尾各添加一行：

```css
.live-widget-inner :deep(.mycountdown-widget-shell) { ... }
.live-widget-inner :deep(.mycountdown-widget-label) { ... }
```

### 5. 验证

```bash
npm run dev    # 启动开发服务器
npm run build  # 验证构建
```

打开添加面板 → 小组件标签 → 应该能看到"我的倒计时"卡片。

---

## 常见问题排查

### Q: 新 widget 不出现在添加面板中

**检查清单：**
- [ ] `index.ts` 文件路径是否为 `src/widgets/<name>/index.ts`
- [ ] `export default` 是否满足 `WidgetModule` 类型
- [ ] `id` 是否以 `component:` 开头
- [ ] 是否有 TypeScript 编译错误

### Q: Widget 在预览中尺寸异常或空白

**原因**：Shell 容器使用 `100cqw`（容器查询宽度单位），预览容器的尺寸与桌面不同。

**解决**：确保在 `WidgetPreviewCard.vue` 的 `:deep()` 选择器列表中添加了你的 widget shell class，用固定值覆盖 `cqw` 计算。

### Q: Widget 在预览中标签没有隐藏

**原因**：缺少 label 的 `:deep()` 隐藏规则。

**解决**：在 `WidgetPreviewCard.vue` 的标签隐藏列表中添加你的 label class。

### Q: 点击 widget 后没有反应 / 误触发拖拽

**原因**：桌面的拖拽排序消费了 click 事件。

**解决**：使用 `pointer 事件三件套`（pointerdown/pointermove/pointerup）+ 距离阈值判断。参见上方"拖拽冲突处理"章节。

### Q: 弹窗被 widget 容器裁剪

**原因**：Widget 容器设置了 `overflow: hidden`。

**解决**：使用 `<Teleport to="body">` 将弹窗渲染到 body 层级。

### Q: 构建失败报 `cqw` 或容器查询相关错误

**原因**：容器查询需要父元素设置 `container-type`。

**解决**：确认桌面网格的父容器已设置容器查询上下文。
