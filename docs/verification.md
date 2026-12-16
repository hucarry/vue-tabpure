# 本地验证与 CI

## 提交前

```bash
npm ci
npm run format:check
npm run verify
```

`format:check` 只检查相对当前 HEAD 有变更的受支持文件（TypeScript、Vue、CSS、MJS、JSON、YAML）。PR 同时检查 PR base 与 HEAD 之间的提交差异；不会要求全仓历史文件一次性重新排版，也不会修改文件。Markdown 和 Python 由人工审阅。

`verify` 运行严格类型检查、全部 Vitest 单测、生产构建、清单、权限和压缩体积检查。

## 浏览器发布检查

```bash
npx playwright-core install chromium
npm run verify:release
```

该流程再运行扩展浏览器升级、引导、布局、组件、恢复、跨标签同步与重启回归。CI 在手动触发或推送版本 tag 时安装 Chromium，并执行发布检查。外部 HTTP 请求由浏览器测试拦截。

若同一工作区已经运行 `npm run dev:ext`，可将生产输出隔离到临时目录，避免覆盖开发监听输出：

```powershell
$env:TABPURE_DIST_DIR = 'node_modules/.tmp/tabpure-release'
npm run verify:release
npm run measure:performance -- --debug --samples=2 --output=node_modules/.tmp/performance-smoke.json
```

Windows 新分支的首次 push 没有上一个提交 SHA，因此该次 push 会跳过按差异选文件的格式检查；CI 仍执行完整 `verify`。创建 PR 或后续 push 会运行格式检查。

## 性能测量

```bash
npm run build-only
npm run measure:performance
node scripts/benchmark-layout.mjs
```

浏览器测量默认 20 组新配置启动及热重载样本，分别覆盖默认桌面、500 个网址/20 个文件夹和四个组件实例（1000 条待办、100 篇笔记）。报告包含原始观测、median/P95、启动阶段、交互和长任务，并写入 `node_modules/.tmp`。浏览器进程与代码缓存仍为热状态、网络被屏蔽；报告会明确记录环境和数据分布。

布局 microbenchmark 是同一进程里的算法比较，不代表整页速度。代码变更前后运行结果需使用同一个固定 `TABPURE_LAYOUT_BASE` 提交，并保留报告中的源码哈希及 Node 版本。
