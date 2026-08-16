# 📄 [PRD] iTabLink 架构现代化与去轮子化改造需求文档

| 文档版本 | 创建时间 | 负责人 | 状态 | 涉及模块 |
| :--- | :--- | :--- | :--- | :--- |
| **v1.0.0** | 2026-08-16 | Core Team | 待评审 / 规划中 | Composables、Storage、Widgets、UI 基础库 |

---

## 一、 项目背景与现状痛点 (Background & Pain Points)

### 1.1 现状与痛点分析
iTabLink 是一个基于 Vue 3 + Vite + TypeScript 构建的高性能浏览器新标签页扩展。随着功能的快速迭代与小组件库的丰富，项目中逐渐积累了以下架构痛点：

1. **手写底层轮子过多**：项目中手写了大量与浏览器底层事件、窗口尺寸、页面生命周期绑定的 Composable（如 `useResponsive`、`useClock`、`usePageVisibility`、`useGlobalShortcuts`、原生 IndexedDB 事务操作），不仅维护负担重，且在边缘场景下容易产生内存泄漏或未解绑监听。
2. **小组件单文件膨胀严重**：部分核心小组件单文件代码量超过 2000 行（例如 `ConverterWidget.vue` 达到 2293 行、`NetSpeedWidget.vue` 达到 2036 行），将 UI 渲染、算法引擎、静态数据字典揉在单个 `.vue` 文件中，导致代码可读性降低、类型推导缓慢以及 Vite 热更新（HMR）性能下降。
3. **UI 浮层与右键菜单定位脆弱**：当前右键菜单主要依赖手写鼠标坐标与简易边界计算，在小屏幕、高缩放比或边缘点击时容易被视口截断。

### 1.2 改造目标与量化指标
* 📉 **代码大幅减负**：预计消除 **600+ 行手写底层样板代码**。
* 🚀 **组件彻底瘦身**：将所有超过 1000 行的单文件组件解耦拆分，使核心 `.vue` 视图文件控制在 **300 行以内**。
* 🛡️ **生产级稳定性**：接入数亿级下载量验证的开源生态标准库（`@vueuse/core`、`idb-keyval`、`@floating-ui/dom`），彻底消除事件监听、多标签页并发与边缘布局隐患。
* 🔒 **零破坏性升级**：保证 Chrome / Edge **Manifest V3** 扩展环境与本地已有数据 **100% 兼容**。

---

## 二、 改造范围与边界 (Scope & Boundaries)

```
┌────────────────────────────────────────────────────────┐
│                        纳入改造范围 (In-Scope)          │
│  1. 引入 @vueuse/core 替换手写底层浏览器 Hooks          │
│  2. 引入 idb-keyval 替换 useWidgetStorage 原生 DB 事务  │
│  3. 引入 @floating-ui/dom 增强右键菜单视口自适应定位    │
│  4. 拆解 ConverterWidget / NetSpeedWidget 等巨型组件   │
└────────────────────────────────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│                      保持不变/保留 (Out-of-Scope)       │
│  1. storageAdapter.ts (扩展环境双向水合机制成熟且必要)   │
│  2. WidgetShell / WidgetLayout (磁贴网格插槽架构合理)   │
│  3. Pinia 模块化状态管理结构 (itab, layout, settings)  │
└────────────────────────────────────────────────────────┘
```

---

## 三、 核心功能与技术改造需求 (Detailed Requirements)

### 模块 1：基础 Composable 现代化重构（引入 `@vueuse/core`）

通过标准化 VueUse 替换项目中手写的浏览器 API 监听：

| 目标文件 | 现有手写实现 | 目标替换方案 (`@vueuse/core`) | 预期改造收益 |
| :--- | :--- | :--- | :--- |
| `src/composables/useResponsive.ts` | 手写 `window.resize` 监听 + 定时器防抖 + 5 级断点 | `useBreakpoints` / `useWindowSize` | 消除 56 行代码，建立标准响应式断点系统 |
| `src/composables/useClock.ts` | 手写 `setInterval` 计时器 + 日期拼接 | `useNow` + `useDateFormat` | 避免定时器未销毁引发的内存泄漏，性能更优 |
| `src/composables/usePageVisibility.ts` | 手写 `document.addEventListener('visibilitychange')` | `useDocumentVisibility` | 1 行代码代替 25 行手写生命周期监听 |
| `src/composables/useHomepageEditingExit.ts` | 手写 DOM `.closest()` 判定全局点击 | `onClickOutside` | 避免直接操作 DOM class，降低组件耦合 |
| `src/composables/useGlobalShortcuts.ts` | 手写 `keydown` 事件监听与按键过滤 | `onKeyStroke` / `useMagicKeys` | 声明式按键绑定，防快捷键冲突 |
| 全局多处分散防抖逻辑 | 手写 `setTimeout` 与 `clearTimeout` | `useDebounceFn` / `watchDebounced` | 统一防抖行为，消除散落的计时器 ID |

---

### 模块 2：底层存储与持久化精简（引入 `idb-keyval`）

* **现状**：`src/composables/useWidgetStorage.ts` 中手写了 70+ 行原生 IndexedDB 事务、数据库连接与超时处理逻辑。
* **改造需求**：
  1. 引入轻量级（~600B）的 `idb-keyval`，使用其 `get` / `set` 统一处理异步大容量数据读写。
  2. 保持对外 API 签名不变：`useWidgetStorage<T>(baseKey, defaultValue, options)`。
  3. 保留已有的内存 Map 兜底与 `localStorage` 降级容错策略。
  4. 利用 VueUse 的 `watchDebounced` 替代内部手写的防抖计时器。

---

### 模块 3：上下文菜单与弹层浮动定位（引入 `@floating-ui/dom`）

* **现状**：`ContextMenu.vue` 依赖鼠标点击坐标绝对定位，缺乏屏幕边缘检测，容易跑出屏幕外或被遮挡。
* **改造需求**：
  1. 引入 `@floating-ui/dom` 核心定位引擎。
  2. 使用 Virtual Element 虚拟元素承接右键坐标 `(x, y)`。
  3. 启用 `flip()` 自动翻转和 `shift({ padding: 8 })` 自动视口边缘推移，确保在任意分辨率与缩放比例下菜单完整可见。

---

### 模块 4：巨型单体小组件拆分与解耦

#### 4.1 `ConverterWidget.vue`（换算工具箱，原 2293 行）
* **拆分架构**：
  * `src/widgets/converter/converters/`
    * `calculator.ts`：纯数学四则运算与按键状态机。
    * `loan.ts`：房贷等额本息/等额本金公式算法。
    * `tax.ts`：个人所得税梯次计算逻辑。
    * `unitRates.ts`：长度、质量、面积、进制、汇率等静态转换率矩阵。
    * `relatives.ts`：亲戚关系链推导算法。
  * `ConverterWidget.vue`：仅保留界面 Tab 切换与表单输入控件，代码精简至 **250 行以内**。

#### 4.2 `NetSpeedWidget.vue`（网络监控，原 2036 行）
* **拆分架构**：
  * 提取 `src/widgets/netspeed/composables/useNetworkEngine.ts`：负责测速模拟算法、节点延迟探测、丢包率统计。
  * `NetSpeedWidget.vue`：专注于仪表盘 UI、SVG 历史折线绘制与交互设置面板。

---

## 四、 非功能性需求与质量保障 (NFR & QA)

1. **打包体积控制**：
   * 引入的 `@vueuse/core`、`idb-keyval`、`@floating-ui/dom` 均支持完备的 ESM Tree-shaking。
   * 预计打包后产物体积增长小于 **35KB**（Gzip 后小于 **10KB**）。
2. **测试与回归基准**：
   * 保持现有 **24 个 Vitest 测试套件全部通过**（`npm run test:unit`）。
   * 针对重构后的 `useResponsive`、`useClock`、`useWidgetStorage` 等更新单元测试用例。
3. **数据安全性与迁移**：
   * 不改变任何 LocalStorage / IndexedDB 存储 Key 前缀与数据结构，确保老用户无感知平滑过渡。

---

## 五、 实施里程碑与排期计划 (Milestones)

```mermaid
gantt
    title iTabLink 去轮子化与重构项目排期
    dateFormat  YYYY-MM-DD
    section Phase 1: 基础设施接入
    安装 VueUse, idb-keyval, Floating UI :p1_1, 2026-08-17, 1d
    重构 5 个基础 Composables           :p1_2, after p1_1, 2d
    存储层 useWidgetStorage 瘦身        :p1_3, after p1_2, 1d
    section Phase 2: UI 与浮动定位
    Floating UI 改造 ContextMenu       :p2_1, after p1_3, 1d
    section Phase 3: 巨型组件解耦
    拆解 ConverterWidget 算法库        :p3_1, after p2_1, 2d
    拆解 NetSpeedWidget 网络引擎       :p3_2, after p3_1, 1d
    section Phase 4: 全量验证与交付
    Vitest 全量回归 & 生产构建验证      :p4_1, after p3_2, 1d
```

---

## 六、 风险评估与应对预案 (Risks & Mitigation)

| 风险点 | 影响等级 | 应对预案 |
| :--- | :--- | :--- |
| VueUse 在 Chrome Extension 隔离环境下的 API 兼容性 | 低 | VueUse 经大量扩展项目验证，核心 DOM API 与标准 Web 完全一致；开发模式下运行 `npm run dev:ext` 实时在 Edge 中挂载验证。 |
| 拆解 ConverterWidget 算法时可能引起边缘计算精度偏差 | 中 | 在拆分前编写/补充算术换算单元测试，以现有计算结果作为基准进行断言对比。 |
| 存储层迁移造成旧数据读取失败 | 高 | 保留完整的 Schema Registry 迁移函数机制，`idb-keyval` 仅替换底层 driver，key 与数据格式保持不变。 |
