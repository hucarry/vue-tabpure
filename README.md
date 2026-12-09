# iTabLink

<div align="center">

一个高度可定制的浏览器新标签页扩展，支持自定义图标、小组件和个性化配置。

[![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vue.js)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.0-646CFF?logo=vite)](https://vitejs.dev/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

</div>

## ✨ 特性

- 🎨 **自定义图标** - 支持多种图标样式和自定义快捷方式
- 🧩 **丰富的小组件** - 22 个实用小组件（天气、日历、番茄钟、翻译等）
- 🎯 **多标签页管理** - 支持自定义标签分类管理图标
- 🌈 **主题与壁纸** - 内置多种主题和壁纸配置
- 💾 **备份与恢复** - 支持本地文件备份，也可选用 Supabase 保存云端备份
- ⚡ **高性能** - 优化后的构建体积和运行时性能
- 🔧 **易于扩展** - 提供脚手架工具快速创建新组件

## 📦 快速开始

### 环境要求

- Node.js `^20.19.0 || >=22.12.0`
- npm `>=9.0.0`

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
# 启动开发服务器（在浏览器中预览）
npm run dev

# 构建扩展并监听文件变化（用于加载到浏览器扩展）
npm run dev:ext
```

### 生产构建

```bash
npm run build
```

构建产物位于 `dist/` 目录，可直接加载到 Edge/Chrome 浏览器。

## 🔧 加载到浏览器

### Microsoft Edge / Google Chrome

1. 运行 `npm run build` 生成 `dist/` 目录
2. 打开浏览器扩展管理页面
   - Edge: `edge://extensions/`
   - Chrome: `chrome://extensions/`
3. 开启"开发者模式"
4. 点击"加载已解压的扩展程序"
5. 选择项目的 `dist/` 目录

## 📖 文档

- [开发指南](docs/development-guide.md) - 项目架构、技术栈和开发规范
- [组件开发](docs/widget-development.md) - 如何创建新的小组件
- [部署指南](docs/deployment.md) - 打包发布和版本管理
- [配置说明](docs/configuration.md) - 环境变量和配置选项
- [性能优化](docs/performance.md) - 性能优化最佳实践

## 🎯 可用小组件

项目内置 22 个实用小组件：

| 小组件 | 功能说明 |
|--------|---------|
| 天气预报 (`weather`) | 天气与城市信息 |
| 万年历 (`calendar`) | 日历与日期信息 |
| 番茄时钟 (`pomodoro`) | 专注计时 |
| 待办事项 (`todo`) | 任务清单 |
| 倒计时与纪念日 (`cutdown`) | 日期倒计时与纪念日 |
| 在线翻译 (`translator`) | 文本翻译 |
| 换算器 (`converter`) | 常用单位换算 |
| 书签管理 (`bookmarks`) | 书签整理与访问 |
| 剪贴板 (`clipboard`) | 剪贴板记录 |
| 热搜榜单 (`hotlist`) | 热门资讯榜单 |
| 电子木鱼 (`woodenfish`) | 电子木鱼与计数 |
| 下班倒计时 (`offwork`) | 下班时间倒计时 |
| 备忘录 (`notes`) | 便签记录 |
| 今日金价 (`gold`) | 黄金行情信息 |
| 网速及网络诊断 (`netspeed`) | 网速与网络检查 |
| 股市基金 (`finance`) | 行情信息 |
| 音乐播放器 (`music`) | 音乐播放 |
| 白噪音空间 (`soundscape`) | 白噪音播放 |
| IP地址 (`ip`) | IP 地址信息 |
| 答案之书 (`answerbook`) | 随机答案 |
| 每日一言 (`quote`) | 每日语录 |
| 今日诗词 (`poem`) | 诗词展示 |

## 🛠️ 技术栈

- **框架**: Vue 3 (Composition API)
- **语言**: TypeScript 6.0
- **构建工具**: Vite 8.0
- **状态管理**: Pinia 3.0
- **CSS**: Tailwind CSS 4.0
- **工具库**: VueUse, grid-layout-plus
- **测试**: Vitest + Vue Test Utils
- **云服务**: Supabase (可选)

## 📂 项目结构

```
vue-itablink/
├── public/              # 静态资源
│   ├── manifest.json    # 浏览器扩展配置
│   └── favicon.ico
├── src/
│   ├── components/      # 通用组件
│   │   └── itab/       # 核心UI组件
│   ├── composables/    # 组合式函数
│   ├── stores/         # Pinia状态管理
│   ├── widgets/        # 小组件目录
│   ├── utils/          # 工具函数
│   ├── types/          # TypeScript类型定义
│   ├── styles/         # 全局样式
│   ├── data/           # 静态数据
│   ├── App.vue         # 根组件
│   └── main.ts         # 入口文件
├── scripts/            # 构建脚本
│   └── create-widget.mjs  # 小组件脚手架
├── docs/               # 项目文档
├── vite.config.ts      # Vite配置
├── tsconfig.json       # TypeScript配置
└── package.json        # 项目依赖
```

## 🚀 常用命令

```bash
# 开发
npm run dev              # 启动开发服务器
npm run dev:ext          # 构建扩展并监听变化

# 构建
npm run build            # 生产构建
npm run preview          # 预览构建产物

# 代码质量
npm run type-check       # TypeScript类型检查
npm run test:unit        # 运行单元测试
npm run verify           # 完整验证（类型+测试+构建）
npm run format           # 代码格式化

# 工具
npm run create-widget    # 创建新的小组件
```

## 🔐 环境配置

复制 `.env.example` 为 `.env` 并配置（可选）：

```bash
# Supabase 配置（用于云端备份功能）
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

> **注意**: 不配置 Supabase 不影响本地使用。应用数据保存在浏览器本地，Supabase 用于手动上传和恢复云端备份。

## 🤝 贡献指南

欢迎贡献代码、报告问题或提出建议！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'feat: add amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 提交 Pull Request

详见 [开发指南](docs/development-guide.md)。

## 📝 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件。

## 🙏 致谢

- [Vue.js](https://vuejs.org/) - 渐进式 JavaScript 框架
- [Vite](https://vitejs.dev/) - 下一代前端构建工具
- [Tailwind CSS](https://tailwindcss.com/) - 实用优先的 CSS 框架
- [grid-layout-plus](https://github.com/zcgzxg/grid-layout-plus) - 拖拽布局组件

## 📮 联系方式

如有问题或建议，欢迎提交 [Issue](../../issues)。

---

<div align="center">
使用 ❤️ 和 Vue 构建
</div>
