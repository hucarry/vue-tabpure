# Microsoft Edge 插件开发与提交规范（Manifest V3）

本规范适用于 **TabPure** 项目的所有开发者及 AI 编程助手。**后续所有功能开发、重构与代码提交，均须严格遵守本规范。**

---

## 1. Manifest V3 合规与最小权限原则

1. **禁止过度授权**
   - `public/manifest.json` 中的 `permissions` 与 `host_permissions` 必须坚持最小权限原则。
   - 不得添加与业务无关的固定主机权限。当前 Manifest 使用 `https://*/*` 作为可选主机权限，供用户配置自定义 HTTPS WebDAV 服务时按需授权；明文 HTTP 不受支持。不要将其改为必需主机权限。新增权限或调整授权流程时，须在 PR/提交说明及隐私文档中说明用途。
2. **严格遵守 MV3 安全策略（CSP）**
   - 严禁使用 `eval()`、`new Function()`、内联事件脚本（`onclick="..."`）或动态注入远程 `<script>`。
   - 所有运行时逻辑与第三方库必须在构建阶段随 Vite 打包进 `dist/`，禁止运行时拉取远程可执行代码。
3. **版本同步**
   - 扩展版本号以 `package.json` 的 `version` 为单一事实来源，构建时由 `vite.config.ts` 自动同步至 `dist/manifest.json`。

---

## 2. 安全、隐私与密钥管理

1. **禁止提交敏感文件与构建产物**
   - 严禁将 `.env`、扩展签名私钥（`*.pem`、`dist.pem`）、打包产物（`*.crx`、`dist.crx`）或 `dist/` 目录提交至 Git。
   - 严禁在源码中硬编码 API Key、Token 或用户隐私凭证。
2. **XSS 与导航安全**
   - 外部链接跳转统一使用 `safeOpenUrl()`（`src/utils/url.ts`），拦截 `javascript:`、`data:` 等危险协议。
   - 禁止使用 `v-html` 直接渲染未经净化的外部或用户输入内容。
3. **存储与隐私**
   - 本地持久化统一通过 `useWidgetStorage` 或 `src/utils/storageAdapter.ts` 进行，键名须以 `itab-`、`itab:` 或 `pomodoro-` 开头，以便纳入扩展存储同步与备份恢复体系。
   - 不得在未告知用户的情况下静默采集或上报用户浏览数据。

---

## 3. 架构与小组件开发规范

1. **模块化与零侵入扩展**
   - 小组件应在 `src/widgets/<widget-id>/` 目录内闭环开发，入口 `index.ts` 必须使用 `defineAsyncComponent` 实现异步分包懒加载。
   - `WidgetId` 支持任意 `component:<id>` 格式，新增小组件不得随意修改主应用路由或无关全局文件。
2. **发布状态流转（`published` / `experimental` / `unreleased`）**
   - 新建或尚未完成的小组件必须标记 `status: 'unreleased'`（添加面板显示“未发布”且禁用添加，不挂载到默认桌面）。
   - 实验组件使用 `status: 'experimental'`，默认关闭，须由用户主动启用后才可添加；关闭后已有实例保留数据并暂停。
   - 生产构建只打包显式列入 `src/widgets/released.ts` 的稳定与实验组件。注册表状态和发布清单须保持一致，未完成组件保持 `'unreleased'`。
3. **双击弹窗 4 挡位规范**
   - 所有小组件双击详情弹窗统一使用 `WidgetDialog`（或 `WidgetPanel` 的 `size` 属性），按内容密度选择：
     - `sm`：轻量设置 / 单卡确认（`min(440px, calc(100vw - 32px))` × 自适应）
     - `md`：列表管理 / 常规工具（`min(680px, calc(100vw - 48px))` × `min(560px, calc(100vh - 64px))`）
     - `lg`：复合视图 / 日历面板（`min(920px, calc(100vw - 64px))` × `min(640px, calc(100vh - 64px))`）
     - `xl`：双栏编辑器 / 工作台（`min(1120px, calc(100vw - 80px))` × `min(700px, calc(100vh - 80px))`）
   - 弹窗必须支持 `Escape` 关闭、遮罩点击关闭、无障碍语义（`role="dialog"` / `aria-modal="true"`）与焦点管理（`useDialogFocus`），并禁止在弹窗外层容器残留 `:focus-visible` 整圈高亮框。

---

## 4. 网络健壮性与资源生命周期

1. **请求超时与降级**
   - 所有外部 HTTP 请求必须使用 `AbortController` 设置超时，并提供缓存回退或友好的降级状态。
   - 捕获取消异常时，应使用跨环境可靠的 `error?.name === 'AbortError'` 判断，避免在 jsdom / 扩展环境下误报为网络故障。
2. **生命周期清理**
   - 组件卸载（`onBeforeUnmount`）时，必须清理所有定时器（`setInterval` / `setTimeout`）、全局事件监听（`window` / `document`）、`IntersectionObserver` 及未完成的 `AbortController`。
3. **性能要求**
   - 首屏不引入同步重型依赖，非首屏弹窗与小组件保持按需加载。
   - 异常记录优先使用 `src/utils/errorTracking.ts`（`logError` / `logWarn`），生产构建自动清理调试日志。

---

## 5. 测试与提交前强制门禁（Pre-Commit Gate）

1. **单元测试要求**
   - 新增工具函数、Composable、Store 逻辑或核心 UI 组件必须配套 Vitest 单元测试（`src/__tests__/`）。
   - 涉及外部 API 的组件/集成测试必须通过 `vi.stubGlobal('fetch', ...)` 隔离真实网络请求，并在 `afterEach` 中清理组件挂载与全局 stub。
2. **提交前强制验证（缺一不可）**
   - 每次提交前必须执行并全部通过以下命令：
     ```bash
     npm run verify
     ```
     该命令依次执行：
     1. `npm run type-check`（`vue-tsc --build` 严格类型检查）
     2. `npm run test:unit -- --run`（全量 Vitest 单元测试）
     3. `npm run build-only`（Vite 生产环境打包与扩展清单版本同步）
3. **文档同步与提交信息规范**
   - **文档同步**：涉及架构、配置、权限、脚手架或公共组件规范的变更，必须在同一次提交中同步更新 `docs/` 对应文档。
   - **Commit Message**：采用 Conventional Commits 格式，**前缀使用英文，冒号后的提交说明必须使用简洁明确的中文**：
     - `feat: ...` 新功能（例：`feat: 统一小组件弹窗挡位与发布状态流转`）
     - `fix: ...` 缺陷修复（例：`fix: 修复弹窗容器外圈焦点框与网络异常判断`）
     - `refactor: ...` 重构（无功能变化）
     - `docs: ...` 文档更新（例：`docs: 新增 Edge MV3 插件开发与提交规范`）
     - `test: ...` 测试补充或修复
     - `chore: ...` 构建、脚手架或工程配置调整
