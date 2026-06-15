# Edge 扩展动态调试开发指南

本指南详细介绍如何在 Edge 浏览器上以插件形式动态调试开发 iTabLink 项目。

## 📋 前提条件

- Node.js 版本 >= 20.19.0
- Microsoft Edge 浏览器（最新版本）
- 项目依赖已安装（`npm install`）

## 🚀 快速开始

### 1. 启动开发构建

在项目根目录运行以下命令：

```bash
npm run dev:ext
```

这会启动 Vite 的监听模式，自动将代码构建到 `dist` 目录。每次修改源代码后会自动重新构建。

**特点：**
- ✅ 保留完整的 source maps（内联模式）
- ✅ 不压缩代码，便于调试
- ✅ 自动监听 `src` 目录变化
- ✅ 快速增量构建

### 2. 在 Edge 中加载扩展

#### 首次加载

1. 打开 Edge 浏览器
2. 地址栏输入：`edge://extensions/`
3. 右上角启用「**开发人员模式**」
4. 点击「**加载解压缩的扩展**」按钮
5. 选择项目的 `dist` 目录（`E:\Desktop\itab\vue-itablink\dist`）
6. 扩展加载成功！你会看到 iTabLink 出现在扩展列表中

#### 后续刷新

每次修改代码后：

**方法 1：扩展管理页面刷新**
1. 在 `edge://extensions/` 页面
2. 找到 iTabLink 扩展
3. 点击「**刷新**」图标（圆形箭头）

**方法 2：快捷键刷新**
- 在扩展页面按 `Ctrl + R` 或 `F5` 刷新页面
- 或者直接在扩展卡片上点击刷新按钮

**方法 3：右键菜单刷新**
- 右键点击扩展图标 → 「管理扩展」→「刷新」

### 3. 打开新标签页测试

- 打开新标签页（`Ctrl + T`）会自动显示你的 iTabLink 页面
- 每次刷新扩展后，需要关闭旧的标签页，重新打开新标签页才能看到最新效果

## 🛠️ 调试工具

### Chrome DevTools 调试

1. 打开 iTabLink 新标签页
2. 按 `F12` 或右键 → 「检查」打开开发者工具
3. 可以使用所有标准 DevTools 功能：
   - **Console**：查看日志输出
   - **Sources**：设置断点、单步调试（支持 source maps）
   - **Network**：查看网络请求
   - **Application**：查看 storage、IndexedDB 等
   - **Performance**：性能分析
   - **Vue DevTools**：需要安装 Vue.js DevTools 扩展

### Vue DevTools

本项目已集成 `vite-plugin-vue-devtools`，在开发模式下会自动启用：

1. 确保运行 `npm run dev:ext` 而不是 `npm run build`
2. 打开新标签页后，DevTools 中会出现 Vue 面板
3. 可以查看组件树、Pinia 状态、路由等

### Source Maps

开发模式下已启用内联 source maps，你可以：
- 在原始 `.vue` 和 `.ts` 文件中设置断点
- 看到原始源代码而非编译后的代码
- 错误堆栈显示原始文件位置

## 📝 开发工作流

### 典型的开发循环

```
1. 修改代码（src 目录）
   ↓
2. Vite 自动重新构建（通常 < 1 秒）
   ↓
3. 在 Edge 扩展页面点击刷新按钮
   ↓
4. 关闭旧标签页，打开新标签页
   ↓
5. 测试新功能
   ↓
6. 使用 DevTools 调试（如果需要）
   ↓
7. 回到步骤 1
```

### 推荐的 VS Code 配置

如果你使用 VS Code，可以添加以下任务配置（`.vscode/tasks.json`）：

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Watch Extension Build",
      "type": "npm",
      "script": "dev:ext",
      "problemMatcher": [],
      "isBackground": true,
      "presentation": {
        "reveal": "always",
        "panel": "new"
      }
    }
  ]
}
```

然后按 `Ctrl + Shift + B` → 选择 "Watch Extension Build" 即可在 VS Code 中启动监听构建。

## 🔧 常见问题

### Q1: 修改代码后新标签页没有变化？

**A:** 需要执行以下步骤：
1. 确认 `npm run dev:ext` 已经重新构建完成（查看终端输出）
2. 在 `edge://extensions/` 点击扩展的刷新按钮
3. **关闭所有 iTabLink 标签页**
4. 重新打开新标签页

### Q2: 扩展加载失败或报错？

**A:** 检查以下事项：
- 确认 `dist` 目录存在且包含 `manifest.json`
- 运行 `npm run build` 或 `npm run dev:ext` 确保构建成功
- 查看 Edge 扩展页面的错误提示
- 检查 manifest.json 格式是否正确

### Q3: 无法调试 TypeScript/Vue 源代码？

**A:** 确认：
- 使用 `npm run dev:ext` 而不是 `npm run build`
- DevTools 的 Sources 面板中启用了 "Enable JavaScript source maps"
- 清除浏览器缓存后重试

### Q4: Vue DevTools 无法使用？

**A:** 
- 确保在开发模式下构建（`npm run dev:ext`）
- 安装 Vue.js DevTools 浏览器扩展
- 刷新页面并重新打开 DevTools

### Q5: 构建速度慢？

**A:** 开发模式已优化：
- 使用 `--watch` 模式，只重新构建改动的文件
- 禁用了代码压缩
- 可以考虑调整 `vite.config.ts` 中的 `build.watch.include` 范围

## 📦 生产构建

开发完成后，使用以下命令构建生产版本：

```bash
npm run build
```

生产构建会：
- 启用代码压缩和优化
- 移除 source maps
- 生成最小化的 bundle
- 输出到 `dist` 目录

## 🎯 进阶技巧

### 1. 多窗口调试

打开多个 Edge 窗口，分别：
- 窗口 1：`edge://extensions/` 用于快速刷新扩展
- 窗口 2：新标签页 + DevTools 用于测试和调试
- 窗口 3：VS Code 编辑代码

### 2. 快捷键设置

在 `edge://extensions/shortcuts` 可以为扩展设置快捷键，方便测试。

### 3. 控制台日志技巧

使用带颜色的日志便于区分：

```typescript
console.log('%c[iTabLink]%c 组件已挂载', 'color: #42b983; font-weight: bold', 'color: inherit')
```

### 4. 网络请求调试

如果需要调试 API 请求（Pexels、Supabase 等）：
1. 打开 DevTools → Network 面板
2. 筛选 XHR/Fetch 请求
3. 查看请求头、响应数据等
4. 可以使用 "Preserve log" 保留跨页面的日志

## 📚 相关资源

- [Chrome Extensions 官方文档](https://developer.chrome.com/docs/extensions/)（Edge 完全兼容）
- [Manifest V3 迁移指南](https://developer.chrome.com/docs/extensions/mv3/intro/)
- [Vite 构建优化](https://vitejs.dev/guide/build.html)
- [Vue.js DevTools](https://devtools.vuejs.org/)

## 🎉 开始开发

现在你已经掌握了完整的开发调试流程！运行以下命令开始：

```bash
npm run dev:ext
```

祝你开发愉快！🚀
