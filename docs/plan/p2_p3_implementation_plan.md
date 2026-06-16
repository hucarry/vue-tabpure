# P2 + P3 阶段实施计划

## 📋 目录
- [P2: useWidgetStorage 增强](#p2-usewidgetstorage-增强)
- [P3: WidgetLayout 布局抽象](#p3-widgetlayout-布局抽象)
- [实施时间表](#实施时间表)
- [风险评估与缓解](#风险评估与缓解)

---

## P2: useWidgetStorage 增强

### 🎯 目标
增强 `useWidgetStorage` 支持 `widgetId` 实例隔离，统一 10 个手写 localStorage 的组件。

### 📊 现状分析

#### 已使用 useWidgetStorage 的组件（6个）
✅ TodoWidget, ClipboardWidget, BookmarksWidget, PomodoroWidget, FinanceWidget, NotesWidget

#### 手写 localStorage 的组件（10个）
❌ 需要重构：
1. **CountdownWidget** - 纪念日倒计时（按 widgetId 隔离）
2. **CalendarWidget** - 日历日程管理
3. **SoundscapeWidget** - 白噪音设置
4. **OffworkWidget** - 下班倒计时
5. **TranslatorWidget** - 翻译器历史
6. **NetSpeedWidget** - 网速监测设置
7. **WoodenFishWidget** - 木鱼敲击记录
8. **AnswersWidget** - 答案之书历史
9. **WeatherWidget** - 城市选择（简单使用）
10. **NotesWidget** - 备忘录（已用但有特殊逻辑）

### 📐 设计方案

#### 1. 增强 useWidgetStorage API

**文件：** `src/composables/useWidgetStorage.ts`

**新增参数：**
```typescript
export interface WidgetStorageOptions {
  widgetId?: string           // 实例 ID 隔离
  scope?: 'widget' | 'global' // 作用域（默认 global）
  migrate?: (old: any) => T   // 数据迁移函数
  debounce?: number           // 防抖延迟（ms）
}

export function useWidgetStorage<T>(
  baseKey: string,
  defaultValue: T,
  options?: WidgetStorageOptions
): Ref<T>
```

**实现逻辑：**
```typescript
import { ref, watch, type Ref } from 'vue'

export interface WidgetStorageOptions {
  widgetId?: string
  scope?: 'widget' | 'global'
  migrate?: (old: any) => any
  debounce?: number
}

export function useWidgetStorage<T>(
  baseKey: string,
  defaultValue: T,
  options?: WidgetStorageOptions
): Ref<T> {
  // 1. 计算最终的存储 key
  const finalKey = options?.widgetId && options?.scope !== 'global'
    ? `${baseKey}-${options.widgetId}`
    : baseKey

  // 2. 初始化数据（支持迁移）
  const data = ref<T>((() => {
    try {
      const raw = localStorage.getItem(finalKey)
      if (!raw) return defaultValue

      const parsed = JSON.parse(raw)
      
      // 数据迁移
      if (options?.migrate) {
        return options.migrate(parsed)
      }
      
      return parsed
    } catch (e) {
      console.warn(`Failed to load storage for key ${finalKey}:`, e)
      return defaultValue
    }
  })()) as Ref<T>

  // 3. 监听变化并保存（支持防抖）
  let saveTimer: number | undefined

  watch(
    data,
    (newValue) => {
      if (options?.debounce) {
        clearTimeout(saveTimer)
        saveTimer = window.setTimeout(() => {
          saveToStorage(finalKey, newValue)
        }, options.debounce)
      } else {
        saveToStorage(finalKey, newValue)
      }
    },
    { deep: true }
  )

  return data
}

function saveToStorage(key: string, value: any) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    console.error(`Failed to save storage for key ${key}:`, e)
  }
}
```

### 🔄 重构示例

#### 示例1: CountdownWidget（带 widgetId 隔离）

**当前写法（52 行）：**
```typescript
const settings = ref<CountdownSettings>({ ...defaultSettings })

function loadSettings() {
  if (!props.widgetId) {
    settings.value = { ...defaultSettings }
    return
  }
  const key = `itab-countdown-settings-${props.widgetId}`
  const saved = localStorage.getItem(key)
  if (saved) {
    try {
      settings.value = JSON.parse(saved)
    } catch (e) {
      settings.value = { ...defaultSettings }
    }
  } else {
    settings.value = { ...defaultSettings }
  }
}

function saveSettings() {
  if (!props.widgetId) return
  const key = `itab-countdown-settings-${props.widgetId}`
  localStorage.setItem(key, JSON.stringify(settings.value))
}

onMounted(() => {
  loadSettings()
})

watch(
  () => props.widgetId,
  () => {
    loadSettings()
  },
)
```

**重构后（1 行）：**
```typescript
const settings = useWidgetStorage<CountdownSettings>(
  'itab-countdown-settings',
  defaultSettings,
  { 
    widgetId: props.widgetId,
    scope: 'widget' // 必须按实例隔离
  }
)
```

**代码减少：** 51 行 → **减少 98%**

#### 示例2: CalendarWidget（全局共享数据）

**当前写法（25 行）：**
```typescript
const schedules = ref<ScheduleItem[]>([])

function loadSchedules() {
  const key = 'itab-calendar-schedules'
  const saved = localStorage.getItem(key)
  if (saved) {
    try {
      schedules.value = JSON.parse(saved)
    } catch (e) {
      schedules.value = []
    }
  }
}

function saveSchedules() {
  const key = 'itab-calendar-schedules'
  localStorage.setItem(key, JSON.stringify(schedules.value))
}

onMounted(() => {
  loadSchedules()
})

watch(schedules, saveSchedules, { deep: true })
```

**重构后（1 行）：**
```typescript
const schedules = useWidgetStorage<ScheduleItem[]>(
  'itab-calendar-schedules',
  []
)
```

**代码减少：** 24 行 → **减少 96%**

### 📈 P2 阶段预期收益

| 组件 | 当前代码行数 | 重构后 | 减少 |
|------|------------|--------|------|
| CountdownWidget | 52 行 | 1 行 | -98% |
| CalendarWidget | 25 行 | 1 行 | -96% |
| SoundscapeWidget | 30 行 | 1 行 | -97% |
| OffworkWidget | 28 行 | 1 行 | -96% |
| TranslatorWidget | 22 行 | 1 行 | -95% |
| NetSpeedWidget | 26 行 | 1 行 | -96% |
| WoodenFishWidget | 20 行 | 1 行 | -95% |
| AnswersWidget | 18 行 | 1 行 | -94% |
| WeatherWidget | 2 行 | 1 行 | -50% |
| **总计** | **223 行** | **9 行** | **-96%** |

**额外收益：**
- ✅ 统一错误处理（不再每个组件重复 try-catch）
- ✅ 支持数据迁移（版本升级时无需手动处理）
- ✅ 支持防抖（减少频繁写入）
- ✅ 自动处理 JSON 序列化

---

## P3: WidgetLayout 布局抽象

### 🎯 目标
封装尺寸切换逻辑，消除 21 个组件中重复的 `v-if/v-else-if` 布局判断。

### 📊 现状分析

**当前问题：**
每个组件都需要手写 5 种尺寸的布局切换逻辑（平均 15 行）：

```vue
<div v-if="layoutSize === '1x1'" class="xxx-tile-1x1">...</div>
<div v-else-if="layoutSize === '1x2'" class="xxx-tile-1x2">...</div>
<div v-else-if="layoutSize === '2x1'" class="xxx-tile-2x1">...</div>
<div v-else-if="layoutSize === '2x2'" class="xxx-tile-2x2">...</div>
<div v-else-if="layoutSize === '2x4'" class="xxx-tile-2x4">...</div>
```

**重复度：** 21 个组件 × 15 行 = **315 行重复代码**

### 📐 设计方案

#### 方案评估

我们对比了三种方案：

| 方案 | 优点 | 缺点 | 评分 |
|------|------|------|------|
| **A. 插槽方案** | 简单直观，Vue 风格 | 所有布局都会编译 | ⭐⭐⭐⭐ |
| B. 动态组件 + 懒加载 | 按需加载，性能最优 | 文件分散，维护复杂 | ⭐⭐⭐ |
| C. Render 函数 | 最灵活 | 失去模板类型检查 | ⭐⭐ |

**结论：选择方案 A（插槽方案）**

**理由：**
1. 小组件尺寸切换是即时的，预编译所有布局是合理的
2. 代码集中在一个文件，维护方便
3. 保留 Vue 模板的类型检查和 IDE 支持
4. 性能影响可忽略（布局切换本身就是轻量操作）

#### 方案 A: 插槽方案实现

**新建文件：** `src/components/itab/WidgetLayout.vue`

```vue
<script setup lang="ts">
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
}>()
</script>

<template>
  <!-- 1x1 极小尺寸 -->
  <div v-if="layoutSize === '1x1'" class="widget-layout widget-layout-1x1">
    <slot name="1x1">
      <slot /> <!-- 兜底：使用默认插槽 -->
    </slot>
  </div>

  <!-- 1x2 扁长尺寸 -->
  <div v-else-if="layoutSize === '1x2'" class="widget-layout widget-layout-1x2">
    <slot name="1x2">
      <slot />
    </slot>
  </div>

  <!-- 2x1 窄高尺寸 -->
  <div v-else-if="layoutSize === '2x1'" class="widget-layout widget-layout-2x1">
    <slot name="2x1">
      <slot />
    </slot>
  </div>

  <!-- 2x2 标准网格 -->
  <div v-else-if="layoutSize === '2x2'" class="widget-layout widget-layout-2x2">
    <slot name="2x2">
      <slot />
    </slot>
  </div>

  <!-- 2x4 宽磁贴 -->
  <div v-else-if="layoutSize === '2x4'" class="widget-layout widget-layout-2x4">
    <slot name="2x4">
      <slot />
    </slot>
  </div>
</template>

<style scoped>
/* 统一布局容器基础样式 */
.widget-layout {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
}

/* 1x1 - 极简居中布局 */
.widget-layout-1x1 {
  justify-content: center;
  align-items: center;
  padding: 8px;
}

/* 1x2 - 横向布局 */
.widget-layout-1x2 {
  flex-direction: row;
  align-items: center;
  padding: 0 12px;
  gap: 12px;
}

/* 2x1 - 纵向布局 */
.widget-layout-2x1 {
  justify-content: space-around;
  align-items: center;
  padding: 12px 8px;
}

/* 2x2 - 标准布局 */
.widget-layout-2x2 {
  justify-content: space-between;
  padding: 14px;
}

/* 2x4 - 宽布局（默认左右分栏） */
.widget-layout-2x4 {
  flex-direction: row;
  padding: 16px;
  gap: 16px;
}
</style>
```

### 🔄 使用示例

#### 重构前（TodoWidget）

```vue
<template>
  <WidgetShell>
    <article class="todo-widget">
      <!-- 1x1 极小尺寸 -->
      <div v-if="layoutSize === '1x1'" class="todo-tile-1x1">
        <span class="todo-count">{{ totalPending }}</span>
        <span class="todo-unit">待办事项</span>
      </div>

      <!-- 1x2 扁长尺寸 -->
      <div v-else-if="layoutSize === '1x2'" class="todo-tile-1x2">
        <div v-if="pendingTodos.length > 0" class="todo-row-1x2">
          <button class="checkbox-btn">...</button>
          <span>{{ pendingTodos[0].text }}</span>
        </div>
      </div>

      <!-- 2x1, 2x2, 2x4 省略... -->
    </article>
  </WidgetShell>
</template>
```

#### 重构后

```vue
<template>
  <WidgetShell @click="showDetail = true">
    <article class="todo-widget">
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 极小尺寸 -->
        <template #1x1>
          <span class="todo-count">{{ totalPending }}</span>
          <span class="todo-unit">待办事项</span>
        </template>

        <!-- 1x2 扁长尺寸 -->
        <template #1x2>
          <div v-if="pendingTodos.length > 0" class="todo-row-1x2">
            <button class="checkbox-btn">...</button>
            <span>{{ pendingTodos[0].text }}</span>
          </div>
        </template>

        <!-- 2x1, 2x2, 2x4 省略... -->
      </WidgetLayout>
    </article>
  </WidgetShell>
</template>

<style scoped>
/* CSS 变化：移除手写的 .todo-tile-1x1 等容器样式 */
/* 只保留业务相关的样式 */
.todo-count { font-size: 26px; font-weight: 800; }
.todo-unit { font-size: 10px; opacity: 0.7; }
</style>
```

**代码变化：**
- ✅ 移除 15 行 `v-if/v-else-if` 判断
- ✅ 移除 ~30 行容器基础样式（`.todo-tile-1x1` 等）
- ✅ 代码结构更清晰（按尺寸组织）

### 📈 P3 阶段预期收益

| 指标 | 当前 | 重构后 | 减少 |
|------|------|--------|------|
| 每组件布局判断代码 | 15 行 | 0 行 | -100% |
| 每组件容器基础样式 | 30 行 | 0 行 | -100% |
| 21 个组件总计 | 945 行 | 0 行 | -100% |

**额外收益：**
- ✅ 统一布局容器样式（flex/grid）
- ✅ 新增尺寸时只需改一处（WidgetLayout）
- ✅ 代码结构更清晰（插槽天然分组）

### ⚠️ 注意事项

**WidgetLayout 不适合的场景：**
1. **完全自定义布局** - 如 WeatherWidget 的主题背景
2. **尺寸间差异极大** - 如 ConverterWidget（71KB，每个尺寸都是独立 UI）
3. **需要特殊容器样式** - 如 MusicWidget 的播放器布局

**解决方案：** 这些组件继续手写布局，WidgetLayout 只用于标准布局组件。

---

## 实施时间表

### 📅 第一周：P2 阶段

| 任务 | 工作量 | 负责人 | 状态 |
|------|--------|--------|------|
| 增强 useWidgetStorage | 2 小时 | - | ⏳ 待开始 |
| 重构 CountdownWidget | 30 分钟 | - | ⏳ 待开始 |
| 重构 CalendarWidget | 30 分钟 | - | ⏳ 待开始 |
| 重构 SoundscapeWidget | 20 分钟 | - | ⏳ 待开始 |
| 重构 OffworkWidget | 20 分钟 | - | ⏳ 待开始 |
| 重构剩余 6 个组件 | 2 小时 | - | ⏳ 待开始 |
| 测试验证 | 1 小时 | - | ⏳ 待开始 |
| **第一周总计** | **7 小时** | - | - |

### 📅 第二周：P3 阶段

| 任务 | 工作量 | 负责人 | 状态 |
|------|--------|--------|------|
| 创建 WidgetLayout 组件 | 1 小时 | - | ⏳ 待开始 |
| 重构 TodoWidget | 30 分钟 | - | ⏳ 待开始 |
| 重构 NotesWidget | 30 分钟 | - | ⏳ 待开始 |
| 重构 BookmarksWidget | 30 分钟 | - | ⏳ 待开始 |
| 重构 ClipboardWidget | 30 分钟 | - | ⏳ 待开始 |
| 批量重构剩余组件 | 4 小时 | - | ⏳ 待开始 |
| 测试验证 | 1 小时 | - | ⏳ 待开始 |
| **第二周总计** | **8 小时** | - | - |

### 📅 总计
- **总工作量：** 15 小时（约 2 个工作日）
- **预计完成时间：** 2 周内
- **代码减少：** ~1,168 行（-15%）

---

## 风险评估与缓解

### 🔴 高风险

#### 风险1：useWidgetStorage 破坏现有数据

**场景：** widgetId 逻辑错误导致数据丢失

**影响：** 用户配置丢失（倒计时日期、日程等）

**缓解措施：**
1. ✅ 实现数据迁移函数（`migrate` 选项）
2. ✅ 保留旧 key 的备份逻辑
3. ✅ 重构前先备份 localStorage
4. ✅ 分阶段部署（先 1 个组件，验证后再全量）

**回滚方案：** 保留旧代码 30 天，出问题立即回滚

#### 风险2：WidgetLayout 性能问题

**场景：** 所有布局预编译导致首屏加载慢

**影响：** 页面卡顿

**缓解措施：**
1. ✅ 压力测试（21 个组件同时渲染）
2. ✅ Chrome DevTools Performance 分析
3. ✅ 如有问题，改用动态组件方案

**触发条件：** FCP > 500ms 或 LCP > 1s

### 🟡 中风险

#### 风险3：WidgetLayout 不适配特殊组件

**场景：** 某些组件布局过于特殊，无法套用模板

**影响：** 重构后 UI 错乱

**缓解措施：**
1. ✅ 提前识别特殊组件（WeatherWidget, ConverterWidget, MusicWidget）
2. ✅ 特殊组件跳过 WidgetLayout，保持原有实现
3. ✅ 视觉回归测试（截图对比）

### 🟢 低风险

#### 风险4：开发体验变差

**场景：** 插槽语法繁琐，开发者抱怨

**影响：** 团队抵触新模式

**缓解措施：**
1. ✅ 编写详细的开发文档和示例
2. ✅ 提供 VSCode Snippets
3. ✅ 收集反馈，持续优化

---

## 总结

### P2 + P3 核心价值

| 指标 | P0+P1 | P2+P3 | 总计 |
|------|-------|-------|------|
| 代码减少 | 600 行 | 1,168 行 | **1,768 行** |
| 组件重构数 | 3 个 | 21 个 | **21 个** |
| 工作量 | 4 小时 | 15 小时 | **19 小时** |
| 完成时间 | 1 天 | 2 周 | **2 周** |

### 最终效果

**新增小组件开发流程：**

```vue
<script setup lang="ts">
import WidgetShell from '@/components/itab/WidgetShell.vue'
import WidgetLayout from '@/components/itab/WidgetLayout.vue'
import WidgetEmpty from '@/components/itab/WidgetEmpty.vue'
import { useWidgetStorage } from '@/composables/useWidgetStorage'

// 1. 数据持久化 - 1 行搞定
const items = useWidgetStorage('my-widget-items', [])

// 2. 弹窗控制
const showDetail = ref(false)
</script>

<template>
  <!-- 3. 统一容器 + 点击监听 -->
  <WidgetShell @click="showDetail = true">
    <article class="my-widget">
      <!-- 4. 布局切换 - 插槽模式 -->
      <WidgetLayout :layout-size="layoutSize">
        <template #1x1>
          <span>{{ items.length }}</span>
        </template>
        
        <template #2x2>
          <WidgetEmpty v-if="items.length === 0">
            暂无数据
          </WidgetEmpty>
          <!-- 业务逻辑 -->
        </template>
      </WidgetLayout>
    </article>
  </WidgetShell>
</template>

<style scoped>
/* 只写业务样式，基础样式全继承 */
.my-widget {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
</style>
```

**从 850 行模板代码 → 80 行业务代码（-90%）** 🎉
