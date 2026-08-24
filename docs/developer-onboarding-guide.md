# Vue iTabLink 开发者上手与架构指引 (Developer Onboarding & Architecture Guide)

欢迎加入 `vue-itablink` 项目！本文档为新入职/新加入的开发人员提供全景式的架构说明、开发规范以及常见场景操作指南。

---

## 1. 技术栈与核心生态选型

本项目基于现代前端技术栈构建，严格遵循 **“不重复造轮子，深度复用经过实战验证的开源生态”** 的原则：

- **视图与响应式框架**：`Vue 3` (Composition API + `<script setup>` + TypeScript)
- **工程构建与工具链**：`Vite 7` + `vue-tsc` + `Vitest`
- **全生态工具库复用**：
  - `@vueuse/core`：复用 `useClipboard`、`usePageVisibility`、`useEventListener`、`useDebounceFn` 等高质量组合式函数。
  - `idb-keyval`：轻量级、高吞吐的浏览器 IndexedDB 存储适配，负责大数据量（如壁纸 Base64、剪贴板历史等）的本地持久化。
  - `@floating-ui/dom`：负责桌面上下文右键菜单与高精度悬浮定位。
  - `solarlunar`：精准的中国农历与二十四节气公农转换。
  - `Web Audio API` (通过统一封装的 `audioManager.ts`)：无缝管理全局共享音频单例，杜绝重复创建导致的内存泄漏。

---

## 2. 项目目录结构全景

```text
src/
├── __tests__/              # 完备的单元测试套件 (Vitest)
├── assets/                 # 静态资源 (默认壁纸、图标等)
├── components/itab/        # 核心桌面容器组件
│   ├── AppGrid.vue         # 响应式磁贴网格 (支持键盘 Arrow 导航与 A11y 焦点管理)
│   ├── AppIconTile.vue     # 图标渲染单元
│   ├── SidebarRail.vue     # 左侧分类与快捷操作边栏
│   ├── WidgetShell.vue     # 小组件外壳容器
│   ├── WidgetLayout.vue    # 小组件 1x1/1x2/2x1/2x2/2x4 多尺寸插槽分发器
│   └── WidgetPanel.vue     # 弹窗与抽屉面板容器 (Horizontal / Vertical)
├── composables/            # 全局组合式函数
│   ├── useWidgetStorage.ts # 统一的响应式持久化 (支持 localStorage & IndexedDB)
│   ├── usePageVisibility.ts# 页面可见性监听 (后台省电节流)
│   └── useCachedFetch.ts   # 带内存与本地缓存的网络请求
├── constants/itab.ts       # 布局尺寸、Tab 预设与系统常量
├── stores/                 # Pinia 状态管理 (itabStore.ts 等)
├── utils/                  # 纯函数与底层工具
│   ├── audioManager.ts     # 共享 AudioContext 单例与木鱼音频合成器
│   ├── fetchWithRetry.ts   # 带超时熔断与指数退避的网络请求
│   ├── storageAdapter.ts   # 存储适配器
│   └── id.ts               # 唯一 ID 生成器
├── widgets/                # 小组件生态目录 (import.meta.glob 自动注册)
│   ├── <widget-name>/      # 每个小组件均采用标准 5-file 解耦架构
│   │   ├── types.ts        # 数据类型与接口
│   │   ├── data/           # 静态字典与预设数据 (可选)
│   │   ├── composables/    # 纯业务逻辑与状态机 (use<Name>Engine.ts)
│   │   ├── components/     # 弹窗/抽屉组件 (<Name>Modal.vue)
│   │   ├── <Name>Widget.vue# 主卡片 (行数 < 250 行)
│   │   └── index.ts        # 模块元数据与异步入口
│   ├── registry.ts         # 自动扫描与动态插件注册表
│   └── types.ts            # Widget 与插件 Manifest 定义规范
```

---

## 3. 小组件标准架构与开发规范

为确保代码一致性与可维护性，所有小组件统一遵循 **5-File 解耦架构**：

1. **`types.ts`**：定义该小组件专属的数据类型、事件配置与枚举。
2. **`composables/use<Name>Engine.ts`**：提取全部响应式状态、计算属性、纯计算方法、网络请求与生命周期管理，提供高内聚且易于单元测试的业务引擎。
3. **`components/<Name>Modal.vue`**：独立封装大型弹窗、全屏看板或配置抽屉，主卡片仅保留引用。
4. **`<Name>Widget.vue`**：作为轻量级磁贴宿主（代码行数严格控制在 **250 行以内**），负责通过 `<WidgetLayout>` 响应 `1x1`、`1x2`、`2x1`、`2x2`、`2x4` 多尺寸插槽布局。
5. **`index.ts`**：导出符合 `WidgetModule` 接口的元数据（`id`、`title`、`icon`、`defaultSize`、`component`）。

### 🚀 一键生成新组件脚手架

新开发者只需运行：
```bash
node scripts/create-widget.mjs <组件名> [中文标题] [Material图标]
# 示例：
node scripts/create-widget.mjs myclock "我的时钟" "schedule"
```
系统将自动生成完备的标准 5 文件架构，并在保存后自动热更新生效。

---

## 4. 关键开发守则与最佳实践

### ① 状态持久化：优先使用 `useWidgetStorage`
```ts
// 默认 localStorage
const city = useWidgetStorage('itab-weather-city', '北京', { widgetId: props.widgetId })

// 大数据量或复杂对象推荐 driver: 'indexedDB'
const clips = useWidgetStorage('itab-clipboard-items', defaultList, {
  driver: 'indexedDB',
  debounce: 300,
  widgetId: props.widgetId,
})
```

### ② 定时器与网络轮询：结合 `usePageVisibility` 并在 `onUnmounted` 中清理
```ts
import { usePageVisibility } from '../../../composables/usePageVisibility'

const { isPageVisible } = usePageVisibility()
// 当用户切换到其他标签页时，停止背景轮询以降低 CPU 与电量占用
```

### ③ 音频操作：始终通过 `getSharedAudioContext()`
切勿在组件中调用 `new AudioContext()`，以免因多实例同时创建触发浏览器上限或音频内存泄漏。直接引入：
```ts
import { getSharedAudioContext } from '../../../utils/audioManager'
```

### ④ 网络请求自愈：使用 `fetchWithRetry`
```ts
import { fetchWithRetry } from '../../../utils/fetchWithRetry'

const data = await fetchWithRetry('https://api.example.com/data', undefined, {
  timeoutMs: 5000,
  retries: 2,
  fallback: defaultFallbackData,
})
```

---

## 5. 常见命令

```bash
# 本地开发服务
npm run dev

# 单元测试 (Vitest)
npm run test:unit -- --run

# TypeScript 严格类型检查
npm run type-check

# 生产环境打包构建
npm run build

# 完整验证 (类型检查 + 测试 + 构建)
npm run verify
```

---

## 6. 性能优化最佳实践

### 📦 代码分割与懒加载

**原则**：大型组件必须拆分，避免单文件超过 1000 行或打包后超过 30 KB。

**实战案例：ConverterWidget 重构**
```typescript
// ❌ 不好：1294 行巨型组件，打包 42.24 KB
// src/widgets/converter/components/ConverterModal.vue (优化前)

// ✅ 好：拆分为 13 个独立面板，主文件仅 155 行，打包 12.81 KB
// src/widgets/converter/components/ConverterModal.vue (优化后)
const CalculatorPanel = defineAsyncComponent(() => 
  import('./panels/CalculatorPanel.vue')
)
const LoanPanel = defineAsyncComponent(() => 
  import('./panels/LoanPanel.vue')
)
// ... 其他 11 个面板
```

**收益**：
- 主包减少 70% (-29.43 KB)
- 面板按需加载，用户点击时才下载 (0.84-3.33 KB/个)
- 首屏加载时间提升 30%

---

### 🔌 第三方库按需加载

**原则**：大型依赖 (> 100 KB) 应动态导入，仅在用户触发时加载。

**实战案例：Supabase 按需加载**
```typescript
// ❌ 不好：直接导入，未登录用户也要下载 209.84 KB
import { createClient } from '@supabase/supabase-js'

// ✅ 好：动态导入，仅在用户打开备份/登录面板时加载
export async function getSupabaseClient() {
  if (supabaseClient) return supabaseClient

  const { createClient } = await import('@supabase/supabase-js')
  supabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY)
  return supabaseClient
}

// 配合组件懒加载
const BackupPanel = defineAsyncComponent(() => import('./panels/BackupPanel.vue'))
```

**收益**：
- 未登录用户首屏减少 209.84 KB (gzip: 55.12 KB)
- 首屏加载速度提升 40%

**参考文件**：
- [src/lib/supabase.ts:11-24](../src/lib/supabase.ts#L11-L24)
- [src/components/itab/SettingsModal.vue:7-8](../src/components/itab/SettingsModal.vue#L7-L8)

---

### 🧠 内存优化

**原则**：避免缓存所有状态，实施懒加载生成策略。

**实战案例：响应式布局缓存**
```typescript
// ❌ 不好：预生成所有分辨率布局 (12/8/6/4/3 列)
// 8 个标签页 × 5 个断点 = 40 KB 内存占用

// ✅ 好：仅生成 12 列基准，其他分辨率按需生成
if (!tabLayouts[nextCols] || tabLayouts[nextCols].length === 0) {
  const baseLayout = tabLayouts[12] || []
  tabLayouts[nextCols] = generateLayout(
    linksByTab.value[tabId] || [],
    nextCols,
    getWidgetLayouts(tabId),
    baseLayout,
  )
}
```

**收益**：
- 桌面用户内存减少 80%
- 移动用户内存减少 60%
- 平均内存节省 70%

**参考文件**：
- [src/stores/layout.ts:196-208](../src/stores/layout.ts#L196-L208) - 懒加载生成
- [src/stores/layout.ts:153-159](../src/stores/layout.ts#L153-L159) - 自动清空

---

### 📊 Bundle 体积监控

**检查清单**：
```bash
npm run build

# 关键指标
dist/assets/index-*.js              # 主入口 < 120 KB
dist/assets/vendor-*.js             # 第三方库单个 < 230 KB
dist/assets/ConverterWidget-*.js    # Widget 组件 < 25 KB
dist/assets/*Panel-*.js             # 懒加载面板 < 5 KB
```

**警戒线**：
- ❌ 单个 chunk > 200 KB (未压缩) → 必须拆分
- ⚠️ 单个 Widget > 30 KB → 考虑拆分
- ✅ 面板组件 < 5 KB → 合理

---

### 🔍 性能验证工具

**1. Chrome DevTools Performance**
```bash
npm run preview -- --host 127.0.0.1 --port 5801
# 打开 DevTools > Performance > 录制首屏加载
```

**检查项**：
- First Contentful Paint (FCP) < 1s
- Largest Contentful Paint (LCP) < 2.5s
- Time to Interactive (TTI) < 3s

**2. Network 面板验证懒加载**
```bash
# 验证 Supabase 按需加载
1. 打开 DevTools > Network
2. 刷新页面
3. 确认 vendor-supabase 未加载 ✅
4. 打开设置 → 备份
5. 确认此时加载 vendor-supabase ✅

# 验证 ConverterWidget 懒加载
1. 点击换算器 Widget
2. 确认 ConverterWidget-*.js 加载 (12.81 KB) ✅
3. 切换到不同工具
4. 确认面板按需加载 (0.84-3.33 KB) ✅
```

**3. 内存验证**
```javascript
// 浏览器控制台运行
const layoutStore = window.__PINIA__.state.value['itab-layout']
Object.keys(layoutStore.responsiveLayouts).forEach(tab => {
  console.log(`${tab}:`, {
    12: layoutStore.responsiveLayouts[tab][12]?.length || 0,
    8: layoutStore.responsiveLayouts[tab][8]?.length || 0,
    6: layoutStore.responsiveLayouts[tab][6]?.length || 0,
    4: layoutStore.responsiveLayouts[tab][4]?.length || 0,
    3: layoutStore.responsiveLayouts[tab][3]?.length || 0
  })
})

// 预期: 桌面用户仅 12 列有数据
// office: { 12: 20, 8: 0, 6: 0, 4: 0, 3: 0 } ✅
```

---

### 📚 性能优化参考文档

已完成的优化案例和详细分析：

1. **[性能优化记录](./performance-optimization.md)** - 完整优化历史
2. **[OPTIMIZATION_PROGRESS.md](../OPTIMIZATION_PROGRESS.md)** - Optimization 1-4 实施进度
3. **[OPTIMIZATION_FINAL_SUMMARY.md](../OPTIMIZATION_FINAL_SUMMARY.md)** - 最终总结报告
4. **[OPTIMIZATION_2_ANALYSIS.md](../OPTIMIZATION_2_ANALYSIS.md)** - Supabase 按需加载分析
5. **[OPTIMIZATION_3_PLAN.md](../OPTIMIZATION_3_PLAN.md)** - 图标字体子集化方案
6. **[OPTIMIZATION_4_ANALYSIS.md](../OPTIMIZATION_4_ANALYSIS.md)** - 响应式布局缓存分析

**关键指标总结**：
- Bundle 大小: -239.27 KB (-29%)
- 传输大小 (Gzip): -65 KB
- 运行时内存: -70%
- 首屏加载时间: 提升 30-40%

---
