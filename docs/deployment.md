# 部署指南

本文档介绍如何构建、打包和发布 TabPure 扩展。

## 目录

- [构建流程](#构建流程)
- [版本管理](#版本管理)
- [发布到浏览器商店](#发布到浏览器商店)
- [自托管部署](#自托管部署)
- [CI/CD 集成](#cicd-集成)

## 构建流程

### 开发构建

开发构建保留源码映射和调试信息：

```bash
npm run dev:ext
```

特点：
- 生成 source maps（inline）
- 不压缩代码
- 监听文件变化自动重建
- 保留 `console.*` 语句

### 生产构建

生产构建优化性能和体积：

```bash
npm run build
```

特点：
- 代码压缩（esbuild）
- 清理应用调试日志，保留 `console.error`
- Tree-shaking 移除未使用代码
- 代码分割和 chunk 优化
- 自动同步版本号到 manifest.json

### 构建输出

构建产物位于 `dist/` 目录：

```
dist/
├── assets/
│   ├── index-{hash}.js        # 主应用代码
│   ├── vendor-vue-{hash}.js   # Vue + Pinia
│   ├── vendor-grid-{hash}.js  # grid-layout-plus
├── theme-init.js              # 首屏主题初始化
├── index.html
├── manifest.json
└── favicon.ico
```

### 验证构建

运行完整验证流程：

```bash
npm run verify
```

此命令会：
1. 执行 TypeScript 类型检查
2. 运行所有单元测试
3. 执行生产构建并检查已发布组件列表
4. 用 `npm run check:dist` 检查清单版本、新标签页入口、HTML 引用的资源及源码映射

### 扩展端到端验证

首次在开发机安装对应的 Chromium，之后可直接运行发布检查。

```bash
npx playwright-core install chromium
npm run verify:release
```

`verify:release` 先执行 `verify`，再运行 `npm run test:extension`。浏览器测试加载 `dist/`，使用独立临时配置并拦截外部 HTTP 请求。它通过界面创建文件夹，检查宽窄两个页面间的同步与扩展存储副本；还会导出并完整恢复备份，核对旧数据从本地与扩展镜像清除，并在浏览器重启后复验。

默认运行 Chromium。可设置 `TABPURE_BROWSER=msedge` 测试 Edge，或单独设置 `TABPURE_BROWSER_PATH` 指向 Chrome for Testing 的可执行文件。每次换浏览器后执行 `npm run test:extension`。

脚本报告同一页面连续 5 次刷新时，从导航开始到检测到首个网格项的耗时和中位数。可在同一设备上比较不同提交。这个指标不包含浏览器冷启动和全部组件加载时间。

## 版本管理

### 版本号规范

遵循 [Semantic Versioning 2.0.0](https://semver.org/lang/zh-CN/)：

```
主版本号.次版本号.修订号

例如：1.2.3
```

- **主版本号**: 不兼容的 API 修改
- **次版本号**: 向下兼容的功能性新增
- **修订号**: 向下兼容的问题修正

### 更新版本号

1. 修改 `package.json` 中的 `version` 字段：

```json
{
  "version": "1.2.3"
}
```

2. 运行构建命令，版本号会自动同步到 `dist/manifest.json`：

```bash
npm run build
```

3. 提交版本更改：

```bash
git add package.json
git commit -m "chore: bump version to 1.2.3"
git tag v1.2.3
git push origin main --tags
```

### 使用 npm version 自动化

```bash
# 修订号 +1 (1.2.3 -> 1.2.4)
npm version patch

# 次版本号 +1 (1.2.3 -> 1.3.0)
npm version minor

# 主版本号 +1 (1.2.3 -> 2.0.0)
npm version major
```

这会自动：
- 更新 `package.json`
- 创建 git commit
- 创建 git tag

## 发布到浏览器商店

### Microsoft Edge Add-ons

#### 1. 准备材料

- 扩展包：`dist/` 目录打包为 `.zip` 文件
- 图标素材：
  - 128x128 图标（必需）
  - 其他尺寸：16x16, 48x48, 256x256
- 截图：至少 1 张，最多 10 张（1280x800 或 640x400）
- 隐私政策 URL（如果收集用户数据）

#### 2. 打包扩展

**Windows (PowerShell)**:

```powershell
# 构建生产版本
npm run build

# 创建 zip 包（用于上传 Edge Add-ons）
$version = node -p "require('./package.json').version"
Compress-Archive -Path dist\* -DestinationPath "TabPure-v$version.zip" -Force
```

**macOS / Linux (Bash)**:

```bash
# 构建生产版本
npm run build

# 创建 zip 包
VERSION=$(node -p "require('./package.json').version")
cd dist && zip -r "../TabPure-v${VERSION}.zip" . && cd ..
```

#### 3. 提交审核

1. 访问 [Edge Add-ons 开发者仪表板](https://partner.microsoft.com/dashboard/microsoftedge/overview)
2. 点击"创建新扩展"
3. 上传 `.zip` 包
4. 填写扩展信息：
   - 名称：TabPure
   - 简短描述：一个高度可定制的新标签页扩展
   - 详细描述：（参考 README.md）
   - 分类：生产力工具
5. 上传截图和图标
6. 提交审核

审核通常需要 1-3 个工作日。

### Chrome Web Store

流程与 Edge 类似：

1. 访问 [Chrome 开发者仪表板](https://chrome.google.com/webstore/devconsole/)
2. 支付一次性开发者注册费（$5）
3. 上传扩展包并填写信息
4. 提交审核

### 注意事项

1. **权限说明**: 在描述中明确说明需要的权限及其用途
2. **隐私政策**: 应提供隐私政策，说明本地存储、第三方请求与用户手动 WebDAV 备份的数据处理方式
3. **截图质量**: 使用高质量截图展示主要功能
4. **更新策略**: 重大更新需重新审核，小修订通常自动通过

## 自托管部署

### 方式 1: 直接加载

1. 构建扩展：
   ```bash
   npm run build
   ```

2. 在浏览器中加载：
   - Edge: `edge://extensions/`
   - Chrome: `chrome://extensions/`
   - 开启"开发者模式"
   - 点击"加载已解压的扩展程序"
   - 选择 `dist/` 目录

### 方式 2: 企业部署

对于企业内部分发，可以使用 `.crx` 格式：

#### 生成私钥和 CRX 文件

```bash
# 使用 Chrome 生成 CRX（需要 Chrome 浏览器）
# 1. 在 chrome://extensions/ 加载 dist/ 目录
# 2. 点击"打包扩展程序"
# 3. 选择 dist/ 目录
# 4. 生成 .crx 和 .pem 文件

# 或使用命令行工具
npm install -g crx3
crx3 dist -o TabPure.crx
```

⚠️ **安全警告**: 私钥文件 (`.pem`) 必须妥善保管，不可提交到版本控制。

#### 通过组策略部署

企业管理员可以通过组策略强制安装扩展：

1. 将 `.crx` 文件部署到内部服务器
2. 配置组策略：
   - Windows: `计算机配置 > 管理模板 > Microsoft Edge > 扩展`
   - 添加强制安装的扩展 URL

## CI/CD 集成

### GitHub Actions

创建 `.github/workflows/build.yml`：

```yaml
name: Build and Test

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '20'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Type check
      run: npm run type-check
    
    - name: Run tests
      run: npm run test:unit -- --run
    
    - name: Build
      run: npm run build
    
    - name: Upload artifact
      uses: actions/upload-artifact@v3
      with:
        name: extension-build
        path: dist/
```

### 自动发布

创建 `.github/workflows/release.yml`：

```yaml
name: Release

on:
  push:
    tags:
      - 'v*'

jobs:
  release:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '20'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Build
      run: npm run build
    
    - name: Create zip
      run: |
        cd dist
        zip -r ../TabPure-${{ github.ref_name }}.zip .
        cd ..
    
    - name: Create Release
      uses: softprops/action-gh-release@v1
      with:
        files: TabPure-${{ github.ref_name }}.zip
        generate_release_notes: true
      env:
        GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

### GitLab CI/CD

创建 `.gitlab-ci.yml`：

```yaml
stages:
  - test
  - build
  - deploy

variables:
  NODE_VERSION: "20"

test:
  stage: test
  image: node:${NODE_VERSION}
  cache:
    paths:
      - node_modules/
  script:
    - npm ci
    - npm run type-check
    - npm run test:unit -- --run
  only:
    - main
    - develop
    - merge_requests

build:
  stage: build
  image: node:${NODE_VERSION}
  cache:
    paths:
      - node_modules/
  script:
    - npm ci
    - npm run build
  artifacts:
    paths:
      - dist/
    expire_in: 1 week
  only:
    - main
    - tags

deploy:
  stage: deploy
  image: alpine:latest
  script:
    - apk add --no-cache zip
    - cd dist && zip -r ../TabPure-${CI_COMMIT_TAG}.zip . && cd ..
  artifacts:
    paths:
      - TabPure-${CI_COMMIT_TAG}.zip
  only:
    - tags
```

## 环境变量管理

当前构建无需后端环境变量或 Supabase 密钥。WebDAV 地址、账号与可选加密口令由用户在「设置 → 备份恢复」配置，不应注入构建产物。备份仅由用户手动上传或恢复。

## 发布检查清单

发布前确认：

- [ ] 更新版本号（`package.json`）
- [ ] 更新 CHANGELOG.md
- [ ] 运行 `npm run verify:release` 全部通过
- [ ] 用旧版导出的普通和加密备份校验链接、图标、待办和备忘录
- [ ] 复测 Edge 与 Chrome for Testing 的新标签页、跨页同步和重启恢复
- [ ] 解压发布包，确认根目录含 `manifest.json`，文件与 `dist/` 一致
- [ ] 测试生产构建在浏览器中运行正常
- [ ] 检查 `dist/manifest.json` 版本号正确
- [ ] 审查代码改动，确保没有敏感信息
- [ ] 准备发布说明和截图
- [ ] 标记 git tag
- [ ] 创建 GitHub Release

## 回滚策略

如果发布后发现严重问题：

1. **商店回滚**: 在开发者仪表板撤回或隐藏当前版本
2. **用户通知**: 在扩展描述中添加已知问题说明
3. **紧急修复**: 创建热修复分支，快速修复并发布新版本
4. **版本锁定**: 在 manifest.json 中指定最小支持版本

```json
{
  "minimum_chrome_version": "120",
  "version": "1.2.4"
}
```

## 监控和反馈

### 用户反馈渠道

- GitHub Issues
- 浏览器商店评论
- 用户反馈表单（如果集成）

### 错误监控

考虑集成错误追踪服务（可选）：

```typescript
// src/utils/errorTracking.ts
export function logError(error: Error, context?: Record<string, any>) {
  console.error(error)
  
  if (import.meta.env.PROD) {
    // 发送到错误追踪服务
    // 例如：Sentry, Rollbar, Bugsnag
  }
}
```

## 最佳实践

1. **渐进式发布**: 先发布到小范围用户，观察反馈后再全量发布
2. **版本兼容**: 保持数据结构向后兼容，避免破坏旧版本用户数据
3. **自动化测试**: 提高测试覆盖率，减少手动测试负担
4. **文档更新**: 每次重大更新同步更新文档
5. **性能监控**: 定期检查包体积和运行时性能

---

更多信息请参考：
- [开发指南](development-guide.md)
- [小组件开发](widget-development.md)
- [性能优化](performance.md)
