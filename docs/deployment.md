# 部署与发布

本文档说明如何构建、验证和打包 TabPure。发布包在本机生成，项目当前没有自动上传商店或 GitHub Release 的流程。

## 环境要求

- Node.js `^20.19.0 || >=22.12.0` 和 npm。
- 浏览器扩展端到端测试需要 Playwright Chromium。首次运行可执行 `npx playwright-core install chromium`。
- `npm run release` 还需要 Python 3.9 或更高版本。

## 本地构建与验证

```bash
npm ci
npm run verify
```

`verify` 依次执行 TypeScript 类型检查、全部 Vitest 单测、生产构建和 `check:dist`。产物检查核对 Manifest V3 清单与版本、扩展入口、HTML 本地资源、权限、JS/CSS gzip 预算，以及不应进入 `dist/` 的密钥或开发文件。

发布候选还应运行浏览器扩展回归：

```bash
npx playwright-core install chromium
npm run verify:release
```

该流程在隔离的临时浏览器配置中加载生产扩展，覆盖新手引导、响应式布局、桌面操作、备份恢复、数据同步和重启恢复。测试拦截外部 HTTP 请求，不会访问真实 WebDAV 服务。

完整的本地打包流程为：

```bash
npm run release
```

此命令先运行 `verify:release`，通过后调用 `scripts/package-release.py`，检查版本一致性和包内文件类型，生成版本 ZIP 并打印 SHA-256。若同版本 ZIP 已存在且内容不同，会生成带摘要前缀的新文件。命令不会提交代码、创建 tag、上传文件或发布到商店。

如果 `npm run dev:ext` 正在使用默认 `dist/`，可将发布验证输出单独放到临时目录：

```powershell
$env:TABPURE_DIST_DIR = 'node_modules/.tmp/tabpure-release'
npm run verify:release
```

## 版本号

版本号需在 `package.json`、`package-lock.json` 和 `public/manifest.json` 中保持一致。`vite.config.ts` 根据 `package.json` 生成 `dist/manifest.json`，但不会自动修改源文件中的版本号。修改版本时同步更新三个文件，再运行完整验证。

## Manifest 权限

当前必需权限只有 `storage`。固定主机权限用于项目配置的壁纸来源。Manifest 声明 `https://*/*` 为可选主机权限，供用户配置自定义 HTTPS WebDAV 目标；访问自定义服务器前，浏览器会要求扩展取得对应站点的访问权限。WebDAV 不支持明文 HTTP，以免账号密码和备份在传输途中暴露。不要将可选权限改成必需权限，也不要添加与实际功能无关的固定主机权限。

相关用途和联网行为见[隐私说明](PRIVACY.md)。权限调整须同时更新 `public/manifest.json`、`scripts/check-dist.mjs` 的校验约束及相关说明。

## 发布前检查

- [ ] 更新 `package.json`、`package-lock.json`、`public/manifest.json` 的版本号。
- [ ] 更新 `docs/CHANGELOG.md`。
- [ ] 运行 `npm run verify:release`，确认类型检查、测试、构建、产物检查和浏览器回归通过。
- [ ] 运行 `npm run release` 生成 ZIP，并核对 SHA-256。
- [ ] 确认 ZIP 根目录包含 `manifest.json` 和 `index.html`，文件来自本次 `dist/` 构建。
- [ ] 检查权限变更、隐私说明、发布组件清单和商店描述。
- [ ] 人工审核后，再由发布负责人上传商店或其他分发平台。

GitHub Actions 在 push、PR 和手动触发时执行验证。版本 tag 或手动触发会额外运行 Chromium 扩展测试，但 workflow 不创建 Release，也不上传构建物。

## 安全注意事项

不要将 `.env`、签名密钥（如 `.pem`、`.key`、`.p12`）、CRX 或历史 ZIP 放入项目目录、`dist/` 或提交到 Git。Windows 本机签名密钥应放在 `%LOCALAPPDATA%\TabPure\signing\itablink-extension.pem`；WebDAV 凭据由用户本地配置，无需构建环境变量。发布前检查源码改动和最终 ZIP，避免将密钥或个人数据打包。
