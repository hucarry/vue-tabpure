# Vue iTabLink 文档导航

欢迎使用 Vue iTabLink！本文档集合为开发者提供完整的上手指引、架构说明与维护规范。

---

## 🚀 快速开始

### 新手上手（必读）
1. **[开发者上手指南](./developer-onboarding-guide.md)** ⭐
   - 技术栈与生态选型
   - 项目目录结构全景
   - 小组件标准架构（5-File 解耦模式）
   - 关键开发守则与最佳实践
   - 性能优化最佳实践（代码分割、懒加载、内存管理）

2. **[维护指南](./maintenance-guide.md)** ⭐
   - 代码边界与职责划分
   - 持久化约定
   - 性能约束（代码分割、Bundle 体积、内存管理）
   - 发布前检查清单
   - 运行时冒烟检查

### 常用命令
```bash
# 安装依赖
npm install

# 本地开发（默认 5800 端口）
npm run dev

# 完整验证（类型检查 + 测试 + 构建）
npm run verify

# 生产构建
npm run build

# 预览构建产物
npm run preview
```

---

## 📚 详细文档

### 核心开发指南

#### [Widget 开发指南](./widget-development-guide.md)
- Widget 生命周期与注册机制
- `WidgetModule` 接口规范
- 尺寸适配与响应式布局
- 状态管理与持久化
- 完整示例与常见问题

#### [创建新 Widget](./create-widget.md)
- 一键脚手架生成
- 标准 5-File 架构详解
- 样式与交互规范
- 测试与调试

#### [Edge 扩展开发](./edge-development-guide.md)
- Edge 扩展打包与发布
- Manifest V3 配置
- 权限与安全策略
- 调试与测试

---

### 性能与优化

#### [性能优化记录](./performance-optimization.md) ⭐
- **已完成优化项**：
  - ✅ ConverterWidget 代码拆分 (-70% bundle)
  - ✅ Supabase 按需加载 (-209.84 KB 首屏)
  - ✅ 响应式布局缓存 (-70% 内存)
  - ✅ 布局算法优化 (+30-40% 速度)
- **性能指标对比**（优化前后）
- **测试验证方法**（Chrome DevTools、Network 面板、内存验证）
- **总计节省**：-239.27 KB bundle, -65 KB gzip, -70% 内存

#### [优化历史过程归档](./optimization/)
- 包含阶段分析、重构进展与完整执行记录（`OPTIMIZATION_*.md` 及 `REFACTORING_COMPLETE.md` 归档）。

#### [优化路线图](./optimization-roadmap.md)
- 长期优化规划
- 待实施项目
- 优先级评估

---

### 架构与设计

#### [架构现代化 PRD](./architecture-modernization-prd.md)
- 项目背景与目标
- 技术债务分析
- 现代化升级方案
- 里程碑与验收标准

---

## 🎯 常见场景快速查找

### 我想...

- **创建一个新 Widget** → [Widget 开发指南](./widget-development-guide.md) + [创建新 Widget](./create-widget.md)
- **优化性能/减小包体积** → [性能优化记录](./performance-optimization.md)
- **理解项目架构** → [开发者上手指南](./developer-onboarding-guide.md)
- **修复 Bug/添加功能** → [维护指南](./maintenance-guide.md)
- **发布 Edge 扩展** → [Edge 扩展开发](./edge-development-guide.md)

---

## 📊 项目关键指标

### 技术栈
- **框架**：Vue 3 (Composition API + `<script setup>`)
- **构建**：Vite 7 + TypeScript
- **测试**：Vitest (142 个测试用例通过)
- **状态管理**：Pinia
- **工具库**：@vueuse/core, idb-keyval, @floating-ui/dom

### 性能基线
- **首屏加载**：< 1s (FCP)
- **交互时间**：< 3s (TTI)
- **主入口包**：< 120 KB
- **单个 Widget**：< 25 KB
- **内存占用**：-70% (响应式布局缓存优化后)

---

## 🔧 故障排查

### 开发服务器启动失败
```bash
Error: listen EACCES: permission denied 127.0.0.1:5800
```

**解决方案**：
1. 以管理员身份运行终端
2. 检查端口占用：`netstat -ano | findstr :5800`
3. 使用其他端口：`npm run dev -- --port 3000`
4. 检查防火墙/杀毒软件设置

### 构建失败
```bash
npm run verify
```
依次执行类型检查 → 单元测试 → 生产构建，定位具体问题。

### 性能问题
参考 [性能优化记录](./performance-optimization.md) 中的验证工具：
- Chrome DevTools Performance 录制
- Network 面板检查懒加载
- 内存验证脚本

---

## 🤝 贡献指南

1. 阅读 [维护指南](./maintenance-guide.md) 了解代码边界
2. 遵循 [开发者上手指南](./developer-onboarding-guide.md) 中的开发守则
3. 运行 `npm run verify` 确保所有检查通过
4. 提交前参考 [维护指南](./maintenance-guide.md) 中的发布前检查清单

---

## 📝 文档更新日志

- **2026-08-24**：新增文档导航 (README.md)
- **2026-08-24**：更新性能优化记录，完成 Optimization 1-4
- **2026-08-24**：增强维护指南，添加性能约束与代码分割指引
- **2026-08-24**：完善开发者上手指南，补充性能优化最佳实践

---

**维护者**：Vue iTabLink 团队  
**最后更新**：2026-08-24
