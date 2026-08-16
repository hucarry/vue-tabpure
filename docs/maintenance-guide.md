# iTabLink 维护指南

这份文档面向接手项目的开发者，记录项目边界、验证方式和扩展约定。

## 快速验证

```bash
npm install
npm run verify
```

`verify` 会依次执行 TypeScript 检查、Vitest 单元测试和生产构建。Edge 扩展产物位于 `dist/`，可在 `edge://extensions/` 中通过“加载解压缩的扩展”验证。

## 代码边界

- `src/App.vue`：页面编排和顶层交互，不放 Widget 业务逻辑。
- `src/stores/`：跨组件状态和状态变更动作。
- `src/utils/`：持久化、数据清洗、网络解析等无界面逻辑。
- `src/composables/`：可复用的响应式行为。
- `src/components/itab/`：页面壳层、设置面板和通用交互。
- `LazyWidgetHost.vue`：通过 `IntersectionObserver` 延迟挂载非首屏 Widget，避免新标签页启动时一次性初始化全部组件。
- `src/widgets/<id>/`：独立 Widget；`index.ts` 是唯一注册入口。

## 新增 Widget

1. 执行 `npm run create-widget -- my-widget "我的组件" "apps"`，或复制一个现有 Widget 目录。
2. 在 `index.ts` 导出 `WidgetModule`，必须提供 `id`、`title`、`description`、`icon`、`defaultSize` 和组件。
3. 使用 `WidgetShell` 和 `WidgetLayout`，不要重复实现尺寸容器和布局分支。
4. 组件自身数据使用 `useWidgetStorage`，实例数据传入 `widgetId`，共享配置使用 `scope: 'global'`。
5. 为存储迁移或核心交互补充 `src/__tests__` 测试。

## 持久化约定

- 主应用数据键统一使用 `itab-` 前缀。
- 读取外部数据时必须做运行时校验，不能直接信任 JSON 类型。
- 修改存储结构时，在 `schemaRegistry.ts` 增加迁移逻辑，并保持旧键兼容。
- `localStorage` 是同步首选；大数据才使用 IndexedDB。
- 不要在 Widget 中直接散落 `localStorage.getItem/setItem`。

## 性能约束

- 首屏不要引入设置、备份等非关键模块；设置面板保持异步加载。
- 网络请求必须有超时、失败分支和可接受的缓存策略。
- 高频输入、拖拽和滚动逻辑不得触发无界限的同步写入。
- 轮询、模拟行情和动态刷新必须响应 `document.visibilityState`，Edge 页面进入后台时暂停。
- 新增第三方依赖前先检查生产包体积；运行 `npm run build` 观察最大 chunk。
- 长期驻留的新标签页避免无限增长的缓存、定时器和事件监听器。

## 发布前检查

- `npm run verify` 全部通过。
- Edge 中验证首次打开、刷新、关闭再打开、拖拽布局、设置保存和备份恢复。
- 检查没有新增未处理的控制台错误、网络请求失败白屏或数据丢失。
- 更新相关文档和测试，不要只修改构建产物 `dist/`。

## 运行时冒烟检查

```bash
npm run build-only
npm run preview -- --host 127.0.0.1 --port 5801
```

打开 `http://127.0.0.1:5801/` 后检查：

- 首屏只挂载当前可视区域附近的 Widget；本项目基线约为 8 个，而不是一次性挂载全部 21 个。
- 向下滚动后，Widget 会按需挂载，页面没有空白占位或控制台错误。
- 打开设置面板时才加载设置/备份相关代码。
- 网络接口失败时应显示缓存或模拟数据，不能持续快速重试或刷屏式打印日志。
- 切换标签页、刷新页面后，布局、设置和 Widget 数据仍然保持。
