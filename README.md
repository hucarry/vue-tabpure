<div align="center">

# TabPure

**完全免费、无广告、无内购的现代浏览器新标签页扩展（Manifest V3）**

支持自由拖拽网格布局、23 个小组件模块（7 个稳定发布，3 个实验组件默认关闭）、多标签工作区、个性化壁纸与 WebDAV 手动云备份，为 Microsoft Edge 与 Chromium 内核浏览器打造。

[![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?style=flat-square&logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.0-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-0078D7?style=flat-square&logo=microsoftedge&logoColor=white)](public/manifest.json)
[![Vitest](https://img.shields.io/badge/Tests-Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)](vitest.config.ts)

[快速开始](#-快速开始) · [小组件一览](#-内置小组件) · [文档中心](docs/README.md) · [常见问题](docs/FAQ.md) · [提交反馈](https://github.com/hucarry/vue-tabpure/issues)

</div>

---

## ✨ 核心特性

- **自由网格布局**：基于原生 CSS Grid（`DesktopGrid`）实现图标与小组件拖拽排布，支持 `1x1` / `1x2` / `2x1` / `2x2` / `2x4` 多尺寸自适应。
- **23 个小组件模块**：7 个稳定组件、3 个默认关闭的实验组件（答案之书、电子木鱼、天气预报），其余组件保持未发布；小组件添加面板支持分类、成熟度、离线能力筛选与搜索。
- **多标签工作区**：侧边栏支持自定义分类标签、快捷键与滚轮切换，工作与生活互不干扰。
- **外观与壁纸定制**：支持浅色 / 深色 / 跟随系统主题、在线壁纸切换、本地壁纸与遮罩透明度调节。
- **本地优先 + 手动云备份**：默认通过 `localStorage` 与 IndexedDB 离线持久化，支持 `.itablink` 备份导入导出（可选口令加密）及 WebDAV（坚果云等）手动上传和恢复；当前没有自动同步或冲突合并。
- **工程化与扩展性**：内置 `create-widget` 脚手架、小组件懒加载（`LazyWidgetHost`）与完善的单测保障。

---

## 本地资料与备份

正式版本无需账号，头像入口用于设置本地昵称。网页登录尚未接入认证服务，仅在开发模式显式启用演示时可见；演示身份不代表认证账号。WebDAV 用于手动上传与恢复，不提供自动同步。

## 1.0 使用引导与发布

新用户首次打开可选外观，按 Esc 或「跳过引导」直接进入主页。升级时检测已有桌面和设置，保留原配置。「设置 → 关于」可重新打开引导和阅读[隐私说明](docs/PRIVACY.md)。键盘用户可按 Tab 选择「跳到桌面」。

在已安装项目依赖、Playwright 对应 Chromium 和 Python 3.9+ 的环境运行 `npm run release`。该命令先执行类型检查、单元测试、生产构建、产物和浏览器测试，再生成版本 ZIP 并输出 SHA-256。内容不同的同名包会保留，新文件名附加摘要前缀。命令只在本机构建，不会上传商店。

## 桌面管理

### v0.3.0 桌面体验

- 侧栏「桌面管理与快捷键」或 `?`：布局锁定、一键整理、手动保存/恢复布局及操作说明。锁定会禁止拖动、跨频道移动、尺寸调整、整理与恢复，不影响打开和增删内容。
- 编辑主页后，从空白处拖动可框选网站和文件夹；Ctrl / ⌘ 可追加。拖动网站或文件夹到侧栏频道可移动，已选中项目支持一起移动；触屏使用工具栏「移动到频道」。
- 文件夹可搜索内部网站、调整顺序，或整体移动到其他频道。
- 恢复点仅保存当前频道、当前列数的位置和尺寸，不是完整数据备份，不复活删除内容。最多保留 20 个，刷新后保留；整理和恢复前会自动保存。完整内容备份请使用 `.itablink` 或 WebDAV。

- 点击侧栏「快速搜索」或按 Ctrl/⌘ + Shift + K，跨频道搜索网站、网址或文件夹。用 ↑ ↓ 选择，Enter 打开，Esc 关闭。浏览器占用快捷键时请使用侧栏入口。
- 编辑主页时可用工具栏或 Ctrl/⌘ + Z 撤销布局调整，Ctrl/⌘ + Shift + Z 或 Ctrl + Y 重做。历史仅保留在当前页面，按频道和列数隔离，最多 50 步；不支持撤销增删项目。

- 右键选择「编辑主页」，或按住 Ctrl / ⌘ 点击网站图标进入多选。底部工具栏支持全选、批量调整尺寸、移动到其他频道和删除。点击「完成」或按 Esc 退出。
- 选中网站后可新建文件夹，或加入已有文件夹。普通模式下点击文件夹可打开网站、重命名、移出单个网站或解散文件夹。文件夹只容纳一层网站，解散会保留网站，删除则会连同内容一起移除。
- 右键频道可以编辑、上移、下移或删除。重新打开时默认进入频道列表中的第一个有效频道。不同窗口宽度的图标位置分别保存。
- 上传图片单张上限 1 MB。出现未保存提示时，请保留页面，释放空间后重试。备份包含已保存的文件夹和上传图片。

## 待办与备忘录

在桌面右键选择「添加图标 / 组件」，进入「小组件 → 效率」。待办与备忘录按需添加，每个实例独立保存。移除后，在添加面板展开「恢复已移除的效率组件」即可找回原实例。直接点击「添加」会创建空白实例。

- 待办支持截止时间、三级优先级、搜索、拖动排序与撤销最近一次删除。2×2 和 2×4 卡片可以直接添加和勾选任务。
- 备忘录支持全文搜索、置顶、七种配色、回收站、复制全文和导出 TXT 或 Markdown。Enter 换行，Ctrl / ⌘ + S 保存。可用「新建」按钮新建，浏览器未拦截时也支持 Ctrl / ⌘ + N。
- 同一浏览器配置中，已保存的更改会通知其他打开的标签页。并发编辑没有冲突合并，建议一次只在一个标签页编辑同一实例。

## 倒计时与番茄时钟

在「小组件 → 效率」中按需添加，单击卡片打开详情。两款组件按实例独立保存，移除后可从添加面板恢复。

- **倒计时与纪念日**：可按周、月、年重复。选择原始公历日期后，按年重复的事件可按农历月日计算。短月使用月末，无对应闰月时按普通月计算。正计时从原始日期累计。支持轮播、插画、主题色及 2 MB 以内的 PNG、JPEG、WebP 背景图。
- **番茄时钟**：默认专注 25 分钟、短休息 5 分钟，每四轮进入 15 分钟长休息。暂停和刷新均保留进度，统计按本地完成日期归档。自动衔接仅在结束后 5 秒内结算时触发；长时间休眠后只结算已开始的一轮。关闭所有新标签页后不提供后台通知，重新打开组件时恢复。提示音受浏览器音频策略影响。

## 🧩 内置小组件

源码注册了 **23** 个独立懒加载小组件：**7 个稳定组件、3 个默认关闭的实验组件，以及 13 个未发布组件**。生产包仅包含稳定及显式列入 `src/widgets/released.ts` 的实验组件。**稳定组件为万年历（calendar）、下班倒计时（offwork）、壁纸库（wallpaper）、待办事项（todo）、备忘录（notes）、倒计时与纪念日（cutdown）、番茄时钟（pomodoro）** 标记为 `published`；**答案之书、电子木鱼和天气预报为 `experimental`，默认关闭，须在小组件添加面板明确启用后才可加入桌面**。其余 **13** 个为 `unreleased`。已保存的未知组件保留实例 ID 并显示占位提示。

| 类别           | 小组件                                                                                                                            | 说明                           |
| :------------- | :-------------------------------------------------------------------------------------------------------------------------------- | :----------------------------- |
| **效率与日程** | `calendar` 万年历 · `todo` 待办事项 · `pomodoro` 番茄时钟 · `notes` 备忘录 · `cutdown` 倒计时与纪念日 · `offwork` 下班倒计时      | 日程、专注计时与重要日期追踪   |
| **工具与查询** | `translator` 在线翻译 · `converter` 换算器 · `bookmarks` 书签管理 · `clipboard` 剪贴板 · `netspeed` 网速及网络诊断 · `ip` IP 地址 | 常用效率工具与网络状态检测     |
| **资讯与行情** | `weather` 天气预报 · `hotlist` 热搜榜单 · `gold` 今日金价 · `finance` 股市基金                                                    | 实时天气、热榜与行情数据展示   |
| **休闲与灵感** | `music` 音乐播放器 · `soundscape` 白噪音空间 · `woodenfish` 电子木鱼 · `answerbook` 答案之书 · `quote` 每日一言 · `poem` 今日诗词 | 沉浸白噪音、解压互动与每日文案 |
| **外观**       | `wallpaper` 壁纸库                                                                                                                | 壁纸浏览与切换                 |

---

## 🚀 快速开始

### 环境要求

- **Node.js**：`^20.19.0 || >=22.12.0`
- **包管理器**：`npm >= 9.0.0`
- **浏览器**：Microsoft Edge（推荐）或 Google Chrome

### 安装与运行

```bash
# 1. 克隆仓库
git clone https://github.com/hucarry/vue-tabpure.git
cd vue-tabpure

# 2. 安装依赖
npm install

# 3. 本地开发预览（http://localhost:3000）
npm run dev

# 4. 生产构建（输出到 dist/）
npm run build
```

### 加载到浏览器（Edge / Chrome）

1. 执行 `npm run build` 生成 `dist/` 目录（开发调试可使用 `npm run dev:ext` 自动监听重建）。
2. 打开浏览器扩展管理页：Edge 访问 `edge://extensions/`，Chrome 访问 `chrome://extensions/`。
3. 开启右上角 **开发者模式**。
4. 点击 **加载已解压的扩展程序**，选择项目根目录下的 `dist/` 文件夹。
5. 新建标签页即可使用。

---

## 🛠️ 技术栈

| 领域           | 选型                                               | 说明                                                        |
| :------------- | :------------------------------------------------- | :---------------------------------------------------------- |
| **前端框架**   | Vue 3.5 + Pinia 3.0                                | Composition API + 模块化状态管理                            |
| **类型与构建** | TypeScript 6.0 + Vite 8.0                          | `vue-tsc` 严格检查 + 分包与产物压缩                         |
| **样式方案**   | Tailwind CSS 4.1                                   | `@tailwindcss/postcss` 按需样式生成                         |
| **布局与工具** | 原生 CSS Grid · `@vueuse/core` · `idb-keyval`       | 网格拖拽、组合式工具与本地持久化                            |
| **测试框架**   | Vitest 4 + `@vue/test-utils`                       | 单元测试与组件交互测试                                      |
| **云端备份**   | WebDAV + `.itablink`（可选）                       | 手动上传至 WebDAV 网盘及恢复，内置 gzip 与可选 AES-GCM 加密 |

---

## 📜 常用命令

| 命令                     | 作用                                                                                 |
| :----------------------- | :----------------------------------------------------------------------------------- |
| `npm run dev`            | 启动 Vite 本地开发服务器                                                             |
| `npm run dev:ext`        | 以开发模式监听源码并持续输出到 `dist/`                                               |
| `npm run build`          | 执行类型检查并打包生产版本到 `dist/`                                                 |
| `npm run verify`         | 类型检查、单元测试、生产构建与产物检查                                               |
| `npm run check:dist`     | 检查已有生产构建的清单、入口和资源                                                   |
| `npm run test:extension` | 用 Chromium 验证 `dist/` 扩展，首次运行前执行 `npx playwright-core install chromium` |
| `npm run verify:release` | 依次执行 `verify` 和 `test:extension`                                                |
| `npm run type-check`     | 运行 `vue-tsc --build` 类型检查                                                      |
| `npm run test:unit`      | 运行 Vitest 单元测试                                                                 |
| `npm run format`         | 使用 Prettier 格式化 `src/` 代码                                                     |
| `npm run create-widget`  | 交互式生成新小组件模板与测试文件                                                     |

---

## 📂 目录结构

```text
vue-tabpure/
├── public/                 # 扩展清单 (manifest.json) 与静态图标
├── scripts/                # 脚手架脚本 (create-widget.mjs)
├── docs/                   # 完整项目文档
├── src/
│   ├── assets/             # 字体与静态资源
│   ├── components/         # 通用组件与 itab 核心 UI
│   ├── composables/        # 组合式逻辑封装
│   ├── constants/          # 常量与默认配置
│   ├── data/               # 静态数据源
│   ├── stores/             # Pinia 状态管理
│   ├── styles/             # 全局样式
│   ├── types/              # TypeScript 类型定义
│   ├── utils/              # 工具函数
│   ├── widgets/            # 23 个小组件模块（7 个稳定，3 个实验）
│   └── __tests__/          # Vitest 单元测试
├── vite.config.ts          # Vite 与扩展构建配置
└── package.json            # 依赖与脚本定义
```

---

## 📖 文档导航

| 文档                                     | 内容说明                          |
| :--------------------------------------- | :-------------------------------- |
| [文档中心](docs/README.md)               | 完整文档总览与学习路径            |
| [快速上手](docs/quick-start.md)          | 安装、基础配置与小组件使用说明    |
| [开发指南](docs/development-guide.md)    | 项目架构、核心概念与代码规范      |
| [小组件开发](docs/widget-development.md) | 脚手架使用、生命周期与规范指南    |
| [配置说明](docs/configuration.md)        | 环境变量、Manifest 权限与构建配置 |
| [性能优化](docs/performance.md)          | 构建拆包、懒加载与运行时优化      |
| [部署指南](docs/deployment.md)           | 打包流程、Edge 商店发布与 CI/CD   |
| [常见问题](docs/FAQ.md)                  | 安装、开发与数据同步常见疑问      |

---

## 数据管理与恢复（v0.5.0）

在「设置 → 备份与恢复」查看应用数据、数据库和本地恢复点占用估算，创建、预览或删除恢复点。浏览器估算的站点配额与 localStorage 单独的容量限制可能不同。

- 本机 IndexedDB 单独保留最近 5 份数据恢复点，包含手动和恢复前自动保存的记录。它们未加密，不随文件导出，清除浏览器数据会一并删除。已有数据无法创建恢复点时，恢复操作会停止。
- 文件、WebDAV 和本地恢复点均先预览。默认完整恢复。取消勾选后可选择偏好与壁纸、桌面、组件内容与其他数据。选中组按备份替换，缺失记录会被移除。换设备时建议同时选中桌面和组件内容，以匹配实例 ID。
- 新备份使用 v3 数据格式和 SHA-256 摘要检测意外损坏，兼容旧版 v1/v2。旧文件可能没有摘要。摘要不能证明文件来源，敏感备份可设置加密口令。
- WebDAV 上传前检查远端文件并提示覆盖。在服务端支持时使用条件写入，版本不符时停止上传。缺少版本信息时仍可能发生并发覆盖，请先核对远端文件。

## 🔐 云备份与环境变量

项目采用本地存储与手动 WebDAV 备份，**无需配置任何服务端环境变量即可开箱即用**。如需云备份，可在「设置 → 备份恢复」中配置 WebDAV 地址、账号与可选加密口令（`.itablink` 容器支持 gzip 压缩与 PBKDF2-SHA256 + AES-GCM 加密）。

备份包含应用 localStorage 与小组件 IndexedDB 数据，导出文件排除 WebDAV 账号配置。完整恢复会移除备份中不存在的应用记录，保留非应用数据与本机 WebDAV 连接配置。localStorage 或 IndexedDB 写入失败会尝试回滚，扩展镜像失败会通过保留的标记在启动时重试。

---

## 🤝 参与贡献

欢迎提交 Issue 或 Pull Request！贡献前请先阅读 [贡献指南](docs/CONTRIBUTING.md)。

<div align="center">
<sub>Built with Vue 3, Vite, and TypeScript for Microsoft Edge & Chromium.</sub>
</div>
