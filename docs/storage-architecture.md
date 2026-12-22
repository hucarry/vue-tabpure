# 存储边界与依赖方向

本文记录 TabPure 当前的数据持久化链路、模块边界和目标依赖方向。目标方案按渐进步骤落地，不代表所有边界已完成迁移。影子目录位于 `src/utils/storageCatalog.ts`；已登记键的备份分组、备份排除和扩展镜像由目录策略驱动，未知旧前缀键仍有兼容回退。开发模式会读取 `localStorage`、已存在 IndexedDB 和扩展存储区的键名，并仅在发现覆盖差异时打印诊断；不会读取或输出存储值。旧浏览器没有 `getKeys()` 时会跳过扩展存储区审计，避免为枚举键名而读取值。

## 当前数据链路

```mermaid
flowchart TD
  Boot[main.ts 启动] --> Hydrate[扩展存储补齐 localStorage]
  Hydrate --> Migrate[图标数据迁移]
  Migrate --> State[Pinia Store 与功能状态加载]
  State --> Shared[persistShared：主状态写入与跨标签页协调]
  State --> Widget[useWidgetStorage：组件状态写入、迁移与失败恢复]
  Shared --> LS[localStorage]
  Widget --> LS
  Widget --> IDB[IndexedDB]
  LS --> Mirror[chrome.storage.local 镜像]
  Backup[backupSync] --> Flush[刷新两套写入队列]
  Flush --> Snapshot[采集 localStorage 与 IndexedDB]
  Snapshot --> File[文件备份 / 本地恢复点 / WebDAV]
  Restore[备份恢复] --> LS
  Restore --> IDB
  Restore --> Mirror
```

Pinia 主状态和组件状态仍采用不同的保存算法：`persistShared` 负责共享快照合并，`useWidgetStorage` 管理组件数据的防抖、IndexedDB 和迁移。`storageRuntime` 对启动保护与备份提供统一待写状态和刷新入口，并协调两类队列排空。

## 数据边界

| 数据类别              | 当前主要位置                                   | 目标责任边界                                                  | 策略需要明确的内容                             |
| --------------------- | ---------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------- |
| 应用与桌面状态        | Pinia + localStorage                           | 对应的 store / 应用服务拥有数据模型；存储端只处理序列化和介质 | 跨标签页合并、扩展镜像、备份分组、schema 版本  |
| 功能与组件状态        | `useWidgetStorage` + localStorage 或 IndexedDB | 功能声明数据模型和迁移；应用存储服务负责调度读写              | 实例键、介质、写入策略、跨标签页行为、备份归属 |
| 大型二进制数据        | IndexedDB，例如自定义图标                      | 媒体存储服务处理键值读写；图标功能管理引用和清理              | 是否纳入备份、引用数据如何恢复                 |
| 设备或会话数据        | localStorage                                   | 拥有该数据的功能自行声明生命周期和备份政策                    | 是否镜像、是否备份、何时清除                   |
| 同步元数据与恢复标记  | localStorage + 扩展存储                        | 持久化基础设施拥有，业务代码不拼接内部键                      | 是否导出、恢复时如何重建、是否参与冲突判断     |
| WebDAV 配置与远端文件 | 本地配置 + WebDAV                              | WebDAV 功能负责连接、加密和远端协议；备份服务只提供数据包     | 配置必须排除在备份之外；远端操作仍是手动触发   |

数据是否进入备份、扩展镜像和跨标签页同步是三项独立策略。某项数据写入本地，并不自动意味着它应进入其他通道。

## 目标依赖方向

```mermaid
flowchart BT
  Platform[平台适配器：localStorage / IndexedDB / chrome.storage]
  Contracts[存储契约与数据目录]
  Application[持久化应用服务：读写协调 / 快照 / 恢复]
  Features[功能与状态：Pinia / composables / 组件定义]
  UI[页面与设置界面]
  Root[组合根：main.ts]

  Application --> Contracts
  Features --> Application
  UI --> Features
  Platform --> Contracts
  Root --> Platform
  Root --> Application
```

依赖规则：

1. 页面和功能代码通过存储应用服务读写持久数据，不直接依赖浏览器存储 API。
2. 持久化应用服务依赖稳定的存储契约，不依赖 Vue composable、Pinia、具体组件或具体小组件目录。
3. 平台适配器实现契约。适配器不依赖业务 schema；应用启动时由组合根装配适配器和服务。
4. 功能提供自己的数据 schema、迁移和验证规则，由存储目录显式登记；基础存储层只调用已登记规则。
5. 备份与恢复是应用服务，依赖数据目录和存储契约。界面只调用备份服务，不参与直接枚举和写入浏览器存储。

## Opt-in 数据登记

逐步用显式数据目录代替仅通过键名前缀推断数据归属。每个数据命名空间需要主动声明：

| 声明项                        | 含义                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------------------- |
| `id` / `keyPattern`           | 稳定的数据命名空间；支持按组件实例展开动态键                                                |
| `driver`                      | `localStorage` 或 `indexedDB`                                                               |
| `migrate`、`validate`         | 当前格式及安全迁移规则                                                                      |
| `backup`                      | 排除，或指定设置、桌面、组件数据等备份组                                                    |
| `extensionMirror`             | 是否镜像至 `chrome.storage.local`；`fallback` 表示 IndexedDB 失败后落到 localStorage 时镜像 |
| `crossTab`                    | 不同步、状态合并或仅发变更通知                                                              |
| `schemaVersion`               | 已有 schema registry 的格式版本；新格式由功能提供迁移与验证函数                             |
| `sensitivity` / `deviceScope` | 是否只留在本机、是否包含凭据等策略                                                          |

目录按命名空间登记，而不是要求每个实例单独登记。新命名空间默认不进入扩展镜像和备份，功能明确 opt in 后才加入对应通道。旧数据在迁移期仍按现有键名读取；登记目录需覆盖旧键和动态实例键，避免升级时漏备份或误删。内部标记、同步时间戳和 WebDAV 凭据继续明确排除。

目录的首要作用是声明数据归属与通道政策；它不应把所有业务操作塞进一个大注册表。具体 schema 和迁移函数仍由对应功能拥有，备份组由数据声明引用稳定的组标识。

`itab-local-profile` 仍按原有行为进入「组件及其他数据」备份组，便于跨设备备份本地昵称。`itab-web-session` 已按凭据敏感级别从新备份中排除。已有备份文件中如果包含该键，仍按原来的「组件及其他数据」分组识别，恢复时由用户选择该组。

## 当前违反目标边界的位置

- `src/utils/storageAdapter.ts` 同时负责 localStorage 包装、扩展 API、镜像时间戳、应用键筛选、备份采集和恢复镜像协调；它还包含 `itab-links-by-tab` 这种业务键特例。
- `src/utils/storageCoordinator.ts` 内含基于对象 `id` / `i` 的结构化合并规则，并直接访问 localStorage。它同时被应用状态、组件合并和备份恢复使用。
- `src/composables/useWidgetStorage.ts` 同时拥有业务存储生命周期与多个平台/恢复细节，且直接访问 localStorage。
- `src/utils/backupSync.ts` 仍负责恢复计划与扩展镜像协调；localStorage 有序写入、IndexedDB 提交和失败回滚已委托给 `storageRestoreTransaction.ts`。组件写入刷新由 `storageRuntime` 提供，备份服务不再依赖 Vue composable。
- `src/composables/useBackupSettings.ts` 的存储用量统计已委托给备份应用服务；该界面只聚合本地恢复点大小。
- schema 版本仍集中登记在 `schemaRegistry.ts`，notes、todo 的迁移和校验已由功能目录定义并注入。应用键归属判断由 `storageCatalog.ts` 提供。
- `src/utils/backupGroups.ts` 现在通过 `storageCatalog.ts` 查询备份分组；目录仍保留未登记旧键的前缀兼容规则。`storageAdapter.ts` 也通过前缀决定哪些键属于应用数据。新增键应登记到目录，待真实配置审计完成后再移除旧键回退。
- `src/main.ts` 同时知道共享写入队列、组件写入队列和恢复 generation，启动层因此了解存储内部机制。

这些是依赖与职责耦合，不代表每个直接访问都是缺陷。比如备份恢复需要精确记录旧值并回滚，IndexedDB 写入 journal 也需要在页面关闭时同步落盘；这些操作应由有事务语义的存储服务封装，而不是简单改成异步通用 setter。

## 渐进整理顺序

1. **先定义契约与目录类型。**已建立影子目录并记录既有键空间、驱动、schema、备份组、镜像和同步策略；目录现在驱动已登记键的备份分组。
2. **收敛存储写入接口。**已由独立于 Vue 的 `storageRuntime` 统一暴露待写状态和刷新入口。Pinia 与组件队列保留各自算法，但 `main.ts` 和备份服务不再分别追踪这些队列。
3. **迁移备份枚举与扩展镜像到 opt-in 目录。**已登记键按目录策略分组、排除和镜像；未知的旧前缀键仍走兼容回退。核对真实用户配置后，再移除旧键回退。
4. **将 schema 注册移回功能侧。**已完成首批 notes、todo 迁移：功能目录拥有迁移与验证定义，`schemaRegistry.ts` 只保留版本号，存储调用方显式注入 schema。后续新功能按此方式接入。
5. **封装事务型恢复与特殊原语。**已将恢复写入与回滚提取到 `storageRestoreTransaction.ts`，保持写前快照、generation、IndexedDB 原子事务和镜像对账语义；恢复计划的键枚举改由适配器提供。
6. **最后逐步限制直接 API 使用。**已盘点直接调用，并把 schema 版本、跨标签页协调、备份恢复、组件 journal、错误日志、欢迎标记和目录审计改为调用原始存储原语或策略接口。`storageAdapter.ts`、`widgetIndexedDb.ts` 分别承接 localStorage/扩展存储与 IndexedDB API；`check:storage-boundaries` 会阻止应用代码绕过平台入口。

每一步都保持现有持久化键兼容。迁移 opt-in 目录时，应先对比目录采集结果与旧前缀采集结果，再移除旧规则。

## 当前边界内的代码入口

- 浏览器存储和扩展镜像：`src/utils/storageAdapter.ts`
- 跨标签页协调与共享状态保存：`src/utils/storageCoordinator.ts`
- 组件数据生命周期：`src/composables/useWidgetStorage.ts`
- IndexedDB 访问：`src/utils/widgetIndexedDb.ts`
- schema 版本登记：`src/utils/schemaRegistry.ts`；功能 schema：`src/widgets/{todo,notes}/storageSchema.ts`
- 备份、恢复与恢复前回滚：`src/utils/backupSync.ts`
- 备份数据采集与用量统计：`src/utils/backupSync.ts`
- 恢复写入事务与 localStorage 回滚：`src/utils/storageRestoreTransaction.ts`
- 备份分组：`src/utils/backupGroups.ts`
- WebDAV 远端协议：`src/utils/webdavSync.ts`
- 影子数据目录与键空间审计：`src/utils/storageCatalog.ts`
- 存储写入排空与待写状态：`src/utils/storageRuntime.ts`
