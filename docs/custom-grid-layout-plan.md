# 自定义网格布局替换计划

## 目标

在 `feat/custom-grid-layout` 分支上逐步移除 `grid-layout-plus`，实现符合 TabPure 桌面、组件尺寸、响应式列数、拖动和恢复机制的网格渲染与交互。计划优先复用现有布局数据和桌面行为，降低用户数据迁移风险，并通过可回退的阶段验证动画、性能和功能。

当前基线提交为 `4b14aae`。本计划阶段开始前，先确认工作区干净，并记录仓库、浏览器和设备信息。

### 当前已记录基线

2026-12-17 在 Windows 10、AMD Ryzen 7 5800H、Chrome for Testing 141.0.7390.37、1920×1080 视口上完成 20 次/场景测量。源码运行前后 SHA-256 一致，`sourceChangedDuringRun: false`。

| 场景     | 首次网格出现中位数 |      p95 | 首次绘制机会中位数 |
| -------- | -----------------: | -------: | -----------------: |
| 默认桌面 |            98.6 ms | 113.0 ms |           188.8 ms |
| 桌面内容 |           104.2 ms | 120.3 ms |           132.6 ms |
| 含组件   |            95.4 ms | 141.0 ms |           178.8 ms |

交互中位数方面，默认桌面搜索为 40.0 ms，批量移动为 104.7 ms；桌面内容搜索为 54.8 ms，批量移动为 58.3 ms；含组件搜索为 47.1 ms，批量移动为 121.9 ms。生产包 gzip 体积为 JS 300,274 B、CSS 60,583 B。完整原始报告位于被 Git 忽略的 `node_modules/.tmp/performance-report.json`。该基线由当前分支起点代码 `4b14aae` 测得。

## 设计原则与范围

- 保留 `DesktopLayoutItem` 的 `i`、`x`、`y`、`w`、`h` 等字段，避免改变本地存储、备份和恢复数据格式。
- 将布局算法、DOM 网格渲染、指针交互和状态持久化分层，避免组件承担所有规则。
- 先替换渲染层，再替换交互细节，最后移除第三方依赖。
- 以 transform 为主要动画属性，尽可能避免拖动时读取布局后又同步写入布局。
- 动画尊重 `prefers-reduced-motion`，触控、鼠标和键盘用户均有可预测的操作反馈。
- 不在本计划范围内重写桌面频道、文件夹、备份、组件注册表或布局存储。

建议的 CSS Grid 映射如下。坐标使用从 0 开始的数据值，映射到 CSS Grid 时转换为从 1 开始的网格线。

```css
.desktop-grid {
  display: grid;
  box-sizing: border-box;
  padding: var(--grid-row-gap) var(--grid-column-gap);
  grid-template-columns: repeat(var(--grid-columns), minmax(0, 1fr));
  grid-auto-rows: var(--grid-cell-height);
  column-gap: var(--grid-column-gap);
  row-gap: var(--grid-row-gap);
}
```

当前 v1 网格左右和上下均包含外边距，因此新 CSS Grid 必须保留等价 padding。设容器宽度为 `W`、列数为 `C`、横向间距为 `Gx`，单元格宽度为 `cellW = (W - (C + 1) * Gx) / C`。第 `x` 列的左边为 `Gx + x * (cellW + Gx)`，宽 `w` 的项目宽度为 `w * cellW + (w - 1) * Gx`。设行高为 `H`、纵向间距为 `Gy`，第 `y` 行顶边为 `Gy + y * (H + Gy)`，高 `h` 的项目高度为 `h * H + (h - 1) * Gy`。这些公式对应 CSS Grid 的两侧 padding 加内部 gap。

每个网格项显式设置 `grid-column: x + 1 / span w` 和 `grid-row: y + 1 / span h`。当前 `DesktopGrid.vue` 的落点标记使用图标可视区域表达目标，而布局项目占用完整网格单元。阶段 1 要决定新实现是否保持这一视觉语义，测试需覆盖完整项目边界和空白单元格命中。

## 阶段 0：建立基线与替换边界

### 工作项

- 确认分支为 `feat/custom-grid-layout`，工作区无未提交文件。
- 保存 `npm run verify`、`npm run test:extension`、`npm run format:check` 的结果。
- 运行 `npm run measure:performance`，保存报告位置、浏览器版本、视口尺寸和 `sourceChangedDuringRun` 状态。
- 记录 `npm run check:dist` 的 JS/CSS gzip 体积。
- 从实际代码确认所有 `grid-layout-plus` 导入、测试 mock、CSS 选择器依赖和 package lock 记录。
- 盘点现有布局及拖动实现，包括 `DesktopGrid.vue`、`TabGridStage.vue`、`useDesktopDrag.ts`、`useDesktopSelection.ts`、`utils/layout.ts`、`layoutResponsive.ts` 与布局恢复、历史模块。

### 交付物

- 可重复运行的基线命令和结果记录。
- 依赖使用点清单与现有桌面行为清单。

### 验收门槛

- 所有基线命令通过，或已记录与替换无关的已有失败。
- 性能报告来自源码运行前后哈希一致的一次完整运行。

## 阶段 1：明确布局契约与几何规则

### 工作项

- 定义纯函数接口，覆盖网格尺寸、单元格坐标到像素位置、像素位置到单元格、项目尺寸、容器边界和拖动阈值。
- 明确列数约束为当前使用的 `12 | 8 | 6 | 4 | 3`，明确组件跨度大于列数时的缩放或降级规则。
- 明确稀疏位置、自由布局、流式布局、恢复点和 app:add 项的排列约束。
- 明确碰撞策略和排序稳定性。相同输入在不同运行和视口下应产生确定结果。
- 生产桌面布局 ID 使用非空且唯一的字符串。现有 `DesktopLayoutItem.i` 类型仍允许数字，需测试或在渲染边界验证 `String(i)` 不产生键冲突。
- 用当前网格截图及 DOM 尺寸记录建立新旧几何对照，覆盖列间距、行间距、最宽组件和窄断点。

### 建议代码边界

- 新增独立的 `src/utils/desktopGridGeometry.ts` 或相近命名的纯函数模块。
- 继续将持久化布局与响应式切换留在现有 store 和 `layoutResponsive.ts`。
- 继续复用 `utils/layout.ts` 中的生成、紧凑、重排和预览算法，只有测试揭示缺陷时才修改算法。

### 验收门槛

- 几何模块没有 Vue、DOM 或浏览器 API 依赖。
- 单元测试覆盖边界坐标、右下边界、负数输入、无效列数、宽高组件跨度和小数像素。
- 新旧布局在标准视口中的项目坐标、宽高和间距一致，误差不超过 1 CSS px。

## 阶段 2：建立布局算法不变量测试

### 工作项

- 对 `generateLayout`、`compactLayoutFlow`、`reorderLayoutFlow`、`placeDesktopGroup` 和 `previewDesktopDrop` 增加性质测试或固定种子的组合测试。
- 验证项目 ID 不丢失、不重复，项目尺寸受支持，位置为有效整数，列边界不越界。
- 在非自由布局模式验证不存在重叠；自由布局模式验证算法定义的碰撞行为和稳定性。
- 覆盖 3/4/6/8/12 列、单格图标、多格组件、多选组、空布局、app:add、频道切换和添加/删除项目。
- 覆盖布局恢复点和撤销/重做中的布局快照不可被后续操作意外修改。

### 验收门槛

- 所有属性和边界测试稳定、可重复。
- 测试失败能清楚定位几何、算法或持久化层的问题。
- 原有布局、备份、恢复和历史测试继续通过。

## 阶段 3：实现原生 CSS Grid 渲染器

### 工作项

- 改造 `DesktopGrid.vue`，移除其对 `GridLayout` 与 `GridItem` 的依赖，保留默认插槽、右键事件、项目 data 属性、拖动状态 class、落点标记和文件夹高亮。
- 根据 `colNum` 设置显式列数，根据图标尺寸、行高和间距设置单元格和 gap。
- 根据布局数据为项目设置 CSS Grid 行列跨度，保证大组件的内容尺寸与现有表现一致。
- 确保拖动中的浮起项目、选中组、删除按钮、组件设置按钮、上下文菜单和选择框不会因新 DOM 层级失效。
- 明确网格容器高度和滚动责任，验证长布局、窗口 resize 与桌面编辑模式下的自动滚动。
- 添加组件级渲染测试，验证列数、跨度、槽位内容和交互属性。

### 暂缓事项

- 本阶段不改变拖动算法和持久化。
- 暂不删除 `grid-layout-plus` 依赖，以便发现问题时回退渲染器。

### 验收门槛

- 新渲染器下所有桌面项位置和尺寸正确，长布局可滚动。
- 无隐藏内容、异常裁剪、布局抖动或频道切换闪烁。
- 旧拖动处理仍能在新 DOM 结构上运行。

## 阶段 4：完善拖动反馈和动画

### 工作项

- 将高频 pointermove 更新合并到 `requestAnimationFrame`，每帧最多运行一次命中检测和预览计算。
- 拖动期间缓存稳定的原始布局和容器度量，只有容器尺寸、列数或频道变化时重新测量。
- 验证 Pointer Capture、touch-action、鼠标/触控输入、pointercancel、Escape、blur、contextmenu、resize 和频道切换取消路径。
- 保持已有的分组移动、交换、边缘插入、文件夹悬停创建/移入、频道移动和自由布局行为。
- 放置后采用 FLIP 或受控 transform 动画呈现新旧坐标变化，避免依赖 CSS Grid 行列变化自身产生过渡。
- 在拖动高亮、落点标记和放置动画之间定义统一的时长、缓动和层级规则。
- 尊重减少动态效果设置，并避免过滤器、阴影或模糊造成明显掉帧。

### 验收门槛

- 快速连续移动和停在目标上时，预览稳定，不因指针事件频率改变结果。
- 拖动取消时恢复原布局、移除临时样式、清理计时器和动画帧。
- 放置动画不会阻塞下一次拖动，也不会覆盖内容交互。
- 鼠标和触控端到端场景通过。

## 阶段 5：接回应用状态与持久化

### 工作项

- 验证 `DesktopGrid` 输出变更仍经既有 `update:layout` / store 更新路径提交。
- 验证响应式列数切换后的布局隔离、布局锁定、尺寸调整和频道删除/初始化。
- 验证撤销/重做、恢复点、整理、跨频道移动、扩展 storage 同步和刷新恢复。
- 验证组件懒加载、暂停/恢复、未知组件占位和组件设置弹窗在新网格中正常工作。
- 确认持久化及 `.itablink` 备份结构没有引入渲染器专属字段。

### 验收门槛

- 数据 schema 无变化，现有数据无需迁移。
- 既有 storage、备份、恢复、历史和跨标签页同步测试通过。
- 连续操作后布局状态、界面布局与刷新恢复结果一致。

## 阶段 6：集成回归与性能对比

### 工作项

- 运行类型检查、完整 Vitest、格式检查、构建、`check:dist` 和 `test:extension`。
- 在相同浏览器、配置、视口与机器上重跑 `measure:performance`，确认源码哈希运行前后相同。
- 对比基线中的首次网格、绘制机会、搜索、批量移动、组件场景、长任务、堆内存及 gzip 体积。
- 在鼠标设备和触控设备上手动检查常见视口、窄屏、长页面、减少动态效果和低性能模式。
- 记录新旧方案差异。若性能或交互质量退化，回到前一阶段调整，避免仅凭主观观感进入移除依赖阶段。

### 建议性能门槛

- 首次网格出现中位数不比基线退化超过 10%，p95 不出现持续性明显回归。
- 拖动不产生连续长任务，批量移动和频道切换保持在可交互范围。
- JavaScript gzip 体积下降或持平，CSS 增量有明确收益依据，最终均低于项目预算。
- 动画主路径以 transform/opacity 为主，性能面板中没有持续布局抖动。

这些门槛用于同设备新旧对比，不作为跨机器的绝对速度承诺。

## 阶段 7：移除依赖并完成发布检查

### 工作项

- 删除 `package.json` 中的 `grid-layout-plus`，更新 `package-lock.json`。
- 删除所有 `grid-layout-plus` 导入和不再需要的测试 mock。
- 检查生产代码、测试、CSS、文档和脚本中没有残留引用。
- 再次运行完整验证和扩展测试。
- 检查最终包体、权限、资源、数据备份兼容和扩展重启行为。
- 保留阶段性提交，最终移除依赖前确保可通过回退到替换渲染器之前的提交恢复旧版。

### 最终验收

- `rg "grid-layout-plus|GridLayout|GridItem" src package.json package-lock.json` 无生产依赖残留；测试中的普通语义名称按实际情况审阅。
- `npm run verify`、`npm run test:extension`、`npm run format:check` 全部通过。
- 性能报告满足阶段 6 门槛，报告标记 `sourceChangedDuringRun: false`。
- 已安装用户的数据、布局、备份和恢复行为保持兼容。
- 分阶段提交可分别回退，不需要用户手工修复本地布局。

## 主要风险与处理

| 风险                                                  | 处理方式                                                     |
| ----------------------------------------------------- | ------------------------------------------------------------ |
| CSS Grid 对大跨度项目和隐式行的尺寸计算与旧库不同     | 阶段 1 建立像素级对照，阶段 3 覆盖长布局和多格组件           |
| 新 DOM 层级影响选择器、Teleport、上下文菜单或组件尺寸 | 先替换渲染器，保留拖动行为并逐项验证现有界面钩子             |
| 拖动期间重复测量和响应式更新造成掉帧                  | requestAnimationFrame 合并事件，缓存几何信息并运行性能测量   |
| 自由布局和流式布局的碰撞预览不一致                    | 以纯函数不变量测试为准，提交前校验预览和最终布局一致         |
| 响应式切换或历史恢复引发旧快照变异                    | 验证不可变快照、列数隔离及撤销/恢复后刷新                    |
| 新实现仍引入自己的复杂度                              | 每阶段都有退出条件；未满足性能和兼容门槛时暂停，不移除旧依赖 |

## 分阶段提交建议

1. `test: capture desktop grid layout invariants`
2. `feat: add native desktop grid renderer`
3. `perf: coalesce desktop pointer updates`
4. `feat: animate desktop grid placement`
5. `test: verify responsive layout persistence and recovery`
6. `build: remove grid-layout-plus dependency`
7. `docs: record native grid performance and behavior`

每个提交保持可构建，最终移除依赖的提交放在新旧行为和性能完成对照之后。

## 参考资料

- [grid-layout-plus npm 版本记录](https://www.npmjs.com/package/grid-layout-plus?activeTab=versions)
- [grid-layout-plus v2 迁移指南](https://github.com/qmhc/grid-layout-plus/blob/grid-layout-plus%402.0.0-beta.0/docs/zh/guide/migration.md)

截至本计划制定时，npm 上最新稳定版为 `1.1.1`，`2.0.0-beta.0` 为预发布版本。此次自定义网格计划不会以升级 v2 作为实施前提。

## 实施记录

本计划在 `feat/custom-grid-layout` 分支执行。2026-12-17 已完成阶段 0 至阶段 7 的首轮实现和回归。

- 阶段 0：确认性能基线，源码哈希一致。
- 阶段 1：确认 CSS Grid 外围 padding、轨道、跨列/跨行尺寸公式，修正小组件内部列宽公式。生产布局项 ID 目前使用字符串。
- 阶段 2：新增 `desktopGridInvariants.spec.ts`，覆盖五种列数下的算法边界和稳定性。
- 阶段 3：`DesktopGrid.vue` 改用 CSS Grid，移除生产组件的第三方网格依赖。
- 阶段 4：指针更新按动画帧合并，增加原网格位置偏移计算，避免 CSS Grid 静态格与拖动 transform 叠加导致的跳跃。新增拖动和框选测试。
- 阶段 5：布局更新仍沿用原 store、历史、恢复、响应式和持久化路径。扩展测试检查 3/4/6/8/12 列的小组件尺寸和布局行为。
- 阶段 6：类型检查、单测、构建、产物检查、格式检查和扩展端到端测试通过。完整性能测试期间源码前后哈希一致。
- 阶段 7：已从 `package.json` 和 lockfile 移除 `grid-layout-plus`，并清理不再需要的测试 mock。源码中已无包依赖引用。

### 替换后性能结果

运行环境与基线相同，每种场景 20 个样本。报告 `sourceChangedDuringRun: false`。JS gzip 为 255,729 B，较基线减少 44,545 B；CSS gzip 为 60,669 B，增加 86 B。

| 场景     | 基线首次网格中位数 | 替换后中位数 | 替换后 p95 |
| -------- | -----------------: | -----------: | ---------: |
| 默认桌面 |            98.6 ms |      63.1 ms |   122.8 ms |
| 桌面内容 |           104.2 ms |      59.4 ms |    72.0 ms |
| 含组件   |            95.4 ms |      62.5 ms |    96.6 ms |

首屏首次网格的中位数下降，但默认桌面和含组件的单机 p95 仍受偶发调度抖动影响。此性能结果不能替代低端设备和真实触屏设备上的交互检查。完整报告位于忽略目录 `node_modules/.tmp/performance-report.json`。

### 当前验收状态与后续

- 自动化功能验收通过，包含扩展新手引导、五种断点、组件实验开关、拖拽取消/交换/撤销、多选插入、文件夹停留与移动、备份恢复、跨标签同步和重启恢复。
- `npm uninstall grid-layout-plus` 报告审计到 19 个依赖漏洞（8 moderate、8 high、3 critical）。该命令未自动修复漏洞，需单独检查 npm audit 树和依赖来源。
- 当前没有执行面向真实触屏设备的人工验收，也没有提交变更。正式合并前建议在鼠标和触控设备验证拖动、动画、减少动态效果与窗口 resize，并审查 npm audit 结果。
- 扩展端到端断言已改为检查 CSS Grid 行列数据。FLIP 动画只在非拖动的布局变更时运行，避免拖动预览每帧触发动画。
