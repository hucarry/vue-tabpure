# 文档导航

欢迎查看 TabPure 项目文档！本页面提供了文档索引和快速导航。

## 📚 文档目录

### 新手入门

| 文档 | 描述 | 阅读时间 |
|------|------|----------|
| [快速上手](quick-start.md) | 5分钟快速安装和配置指南 | 5 分钟 |
| [README](../README.md) | 项目概述、特性和基本说明 | 3 分钟 |

### 开发文档

| 文档 | 描述 | 适合人群 |
|------|------|----------|
| [开发指南](development-guide.md) | 项目架构、技术栈、开发规范 | 所有开发者 |
| [存储边界与依赖方向](storage-architecture.md) | 当前持久化链路、opt-in 数据登记和渐进整理顺序 | 架构与存储开发 |
| [Edge 插件开发规范](edge-extension-standards.md) | MV3 合规、安全、小组件与提交门禁规范 | 所有开发者 / AI |
| [小组件开发](widget-development.md) | 如何创建自定义小组件 | 功能开发者 |
| [配置说明](configuration.md) | 环境变量、构建配置、用户设置 | 高级用户 |
| [性能优化](performance.md) | 构建优化、运行时优化最佳实践 | 性能优化者 |
| [部署指南](deployment.md) | 构建、打包、发布到浏览器商店 | 发布管理者 |

## 🎯 按使用场景查找

### 我想开始使用

1. [快速上手](quick-start.md) - 安装和基本配置
2. [README](../README.md) - 了解项目特性

### 我想参与开发

1. [开发指南](development-guide.md) - 了解项目结构和技术栈
2. [小组件开发](widget-development.md) - 学习如何创建新功能
3. [配置说明](configuration.md) - 配置开发环境

### 我想优化性能

1. [性能优化](performance.md) - 学习优化策略
2. [配置说明](configuration.md) - 调整构建配置

### 我想发布扩展

1. [部署指南](deployment.md) - 打包和发布流程
2. [配置说明](configuration.md) - 环境变量配置

## 📖 核心概念速查

### 技术架构

- **前端框架**: Vue 3 + TypeScript
- **构建工具**: Vite 8.0
- **状态管理**: Pinia 3.0
- **样式方案**: Tailwind CSS 4.0
- **网格布局**: 原生 CSS Grid（`DesktopGrid`）
- **云端备份**: WebDAV 手动备份 + `.itablink` 文件导入导出 (可选，无自动同步)

### 项目结构

```
src/
├── components/      # 可复用组件
├── composables/    # 组合式函数（业务逻辑）
├── stores/         # Pinia 状态管理
├── widgets/        # 小组件目录
├── utils/          # 工具函数
├── types/          # TypeScript 类型
└── App.vue         # 根组件
```

### 核心文件

| 文件 | 作用 |
|------|------|
| `src/App.vue` | 应用根组件 |
| `src/main.ts` | 应用入口 |
| `src/stores/itab.ts` | 主状态管理 |
| `vite.config.ts` | 构建配置 |
| `public/manifest.json` | 扩展配置 |

## 🔧 常用命令速查

```bash
# 开发
npm run dev              # 浏览器预览
npm run dev:ext          # 扩展开发模式

# 构建
npm run build            # 生产构建
npm run verify           # 类型检查 + 测试 + 构建

# 测试
npm run test:unit        # 运行单元测试
npm run type-check       # TypeScript 类型检查

# 工具
npm run create-widget    # 创建新组件脚手架
npm run format           # 代码格式化
```

## 🎓 学习路径

### 初学者路径

1. ✅ [快速上手](quick-start.md) - 完成安装
2. ✅ 熟悉界面和基本操作
3. ✅ [开发指南](development-guide.md) - 理解项目结构
4. ✅ [小组件开发](widget-development.md) - 创建第一个组件

### 进阶路径

1. ✅ [配置说明](configuration.md) - 深度定制
2. ✅ [性能优化](performance.md) - 提升性能
3. ✅ [部署指南](deployment.md) - 发布扩展
4. ✅ 贡献代码到主仓库

## 💡 最佳实践

### 代码规范

- 使用 TypeScript 严格模式
- 遵循 Vue 3 Composition API 最佳实践
- 优先使用 Tailwind CSS 工具类
- 组件命名使用 PascalCase
- 文件命名使用 kebab-case

### Git 提交规范

```
feat: 新功能
fix: 修复 bug
refactor: 重构
perf: 性能优化
docs: 文档更新
style: 代码格式
test: 测试相关
chore: 构建/工具链
```

### 性能优化要点

- ✅ 使用组件懒加载
- ✅ 大型数据使用 `shallowRef`
- ✅ API 请求使用缓存
- ✅ 长列表使用虚拟滚动
- ✅ 频繁事件使用防抖/节流

## 🔍 常见问题速查

### 安装问题

**Node 版本不匹配**
- 解决：安装 Node.js >= 20.19.0

**依赖安装失败**
- 解决：优先运行 `npm ci` 按 `package-lock.json` 安装锁定依赖；检查 Node.js 版本和网络错误，不要删除锁文件来绕过问题。

### 开发问题

**扩展无法加载**
- 解决：确保加载 `dist/` 目录，而非项目根目录

**修改代码不生效**
- 解决：重新构建（`npm run build`）并刷新扩展

**类型错误**
- 解决：运行 `npm run type-check` 检查错误

### 部署问题

**版本号不同步**
- 解决：同步更新 `package.json`、`package-lock.json` 和 `public/manifest.json`；构建只会将 `package.json` 版本写入生成的 `dist/manifest.json`。

**包体积过大**
- 解决：查看[性能优化](performance.md)进行优化

## 📊 项目指标

### 性能指标

- **构建体积**: 生产构建由 `scripts/check-dist.mjs` 检查，2026-12-20 实测约 JS gzip 374 KiB、CSS gzip 107 KiB；当前检查器上限分别为 380 KiB、110 KiB。
- **启动测量**: 三组数据集各采样 20 次新配置启动与 20 次重载，方法及限制见 [性能实测](performance-results.md)。
- **完整加载与交互指标**: 浏览器基线与算法对照已记录；冷浏览器启动、真实联网及拖拽时延尚未量化。
- **性能门槛**: 先完成可重复测量，再制定启动和交互目标。

### 代码质量

- **类型检查**: 使用 vue-tsc 检查源码与 Vue 组件；类型覆盖率尚未量化。
- **测试覆盖率**: 逐步提升中
- **Lighthouse**: 当前仓库没有可复现的固定 Lighthouse 测试结果。

## 🗺️ 开发路线图

### 已完成 ✅

- [x] 核心架构设计
- [x] 注册 30 个小组件模块，全部标记为 `published` 并列入生产发布清单
- [x] 拖拽布局系统
- [x] 主题和壁纸支持
- [x] WebDAV 手动上传与恢复、`.itablink` 可选口令加密备份
- [x] 建立构建体积检查与组件懒加载；内存改善需要按固定设备和数据集重新测量。
- [x] 组件脚手架工具

### 进行中 🚧

- [ ] 更多小组件
- [ ] 国际化支持
- [ ] 移动端适配优化
- [ ] 插件系统

### 计划中 📋

- [ ] AI 助手集成
- [ ] 更多主题选项
- [ ] 社区小组件市场

## 🤝 贡献指南

1. Fork 项目
2. 创建特性分支
3. 提交代码（遵循提交规范）
4. 提交 Pull Request

详见[开发指南](development-guide.md#贡献)。

## 📞 获取帮助

- 📖 查看相关文档
- 🐛 [提交 Issue](../../issues)
- 💬 [参与讨论](../../discussions)
- 📧 联系维护者

## 📝 更新日志

查看项目的 [Git 提交历史](../../commits) 了解最新变更。

主要里程碑：
- `v0.1.0` - 初始版本发布
- 性能优化系列 (Optimization 1-4)
- 架构现代化重构

---

<div align="center">

**开始你的 TabPure 之旅吧！**

[快速上手](quick-start.md) • [开发指南](development-guide.md) • [提交 Issue](../../issues)

</div>
