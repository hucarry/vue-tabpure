# 贡献指南

感谢你考虑为 iTabLink 做出贡献！本文档提供贡献流程和规范。

## 📋 目录

- [行为准则](#行为准则)
- [如何贡献](#如何贡献)
- [开发流程](#开发流程)
- [代码规范](#代码规范)
- [提交规范](#提交规范)
- [Pull Request 流程](#pull-request-流程)
- [问题反馈](#问题反馈)

## 行为准则

参与本项目即表示你同意遵守我们的行为准则：

- 尊重所有贡献者
- 接受建设性批评
- 关注对社区最有利的事情
- 对其他社区成员表现出同理心

## 如何贡献

### 贡献方式

你可以通过以下方式贡献：

1. **报告 Bug** - 发现问题？请提交 Issue
2. **建议功能** - 有好点子？我们很乐意听取
3. **改进文档** - 文档可以更清晰？欢迎修改
4. **编写代码** - 修复 Bug 或实现新功能
5. **代码审查** - 帮助审查其他人的 PR

## 开发流程

### 1. Fork 仓库

点击 GitHub 页面右上角的 "Fork" 按钮。

### 2. 克隆到本地

```bash
git clone https://github.com/your-username/vue-itablink.git
cd vue-itablink
```

### 3. 添加上游仓库

```bash
git remote add upstream https://github.com/original-owner/vue-itablink.git
```

### 4. 创建分支

```bash
# 更新主分支
git checkout main
git pull upstream main

# 创建功能分支
git checkout -b feature/your-feature-name
```

分支命名规范：
- `feature/xxx` - 新功能
- `fix/xxx` - Bug 修复
- `docs/xxx` - 文档更新
- `refactor/xxx` - 重构
- `perf/xxx` - 性能优化

### 5. 开发和测试

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 运行测试
npm run test:unit

# 类型检查
npm run type-check
```

### 6. 提交更改

```bash
git add .
git commit -m "feat: add new feature"
```

遵循[提交规范](#提交规范)。

### 7. 推送到 Fork

```bash
git push origin feature/your-feature-name
```

### 8. 创建 Pull Request

在 GitHub 上打开 Pull Request，填写详细描述。

## 代码规范

### TypeScript

```typescript
// ✅ 使用严格类型
interface User {
  id: string
  name: string
  email: string
}

// ✅ 避免使用 any
function processData(data: unknown) {
  if (isValidData(data)) {
    // 类型守卫后使用
  }
}

// ❌ 不使用 any
function badFunction(data: any) {
  // 不推荐
}
```

### Vue 组件

```vue
<script setup lang="ts">
// ✅ 使用 <script setup>
import { ref, computed } from 'vue'

interface Props {
  title: string
  count?: number
}

const props = withDefaults(defineProps<Props>(), {
  count: 0
})

const emit = defineEmits<{
  update: [value: number]
}>()
</script>

<template>
  <!-- ✅ 语义化 HTML -->
  <article class="component">
    <h2>{{ title }}</h2>
    <button @click="emit('update', count + 1)">
      增加
    </button>
  </article>
</template>

<style scoped>
/* ✅ 优先使用 Tailwind */
/* 必要时使用 scoped 样式 */
</style>
```

### 命名规范

```typescript
// 文件命名：kebab-case
// use-feature.ts
// my-component.vue

// 组件命名：PascalCase
// MyComponent.vue
const MyComponent = defineComponent({})

// 函数/变量：camelCase
const myFunction = () => {}
const myVariable = 'value'

// 常量：UPPER_SNAKE_CASE
const API_URL = 'https://api.example.com'
const MAX_RETRY = 3

// 类型/接口：PascalCase
interface MyInterface {}
type MyType = string
```

### 代码格式化

项目使用 Prettier 自动格式化：

```bash
npm run format
```

配置：
```json
{
  "semi": false,
  "singleQuote": true,
  "trailingComma": "es5",
  "printWidth": 100
}
```

## 提交规范

遵循 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

### 格式

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type 类型

| Type | 说明 | 示例 |
|------|------|------|
| `feat` | 新功能 | `feat(weather): add weather alert feature` |
| `fix` | Bug 修复 | `fix(calendar): fix lunar date display` |
| `docs` | 文档更新 | `docs: update installation guide` |
| `style` | 代码格式（不影响功能） | `style: format code with prettier` |
| `refactor` | 重构 | `refactor(store): simplify state management` |
| `perf` | 性能优化 | `perf: optimize widget loading` |
| `test` | 测试相关 | `test: add unit tests for utils` |
| `chore` | 构建/工具链 | `chore: update dependencies` |
| `ci` | CI/CD 相关 | `ci: add GitHub Actions workflow` |
| `revert` | 回滚 | `revert: revert commit abc123` |

### Scope（可选）

指明影响范围：
- `weather` - 天气小组件
- `calendar` - 日历小组件
- `store` - 状态管理
- `ui` - UI 组件
- `build` - 构建配置

### 示例

```bash
# 简单提交
git commit -m "feat: add dark mode support"

# 带 scope
git commit -m "fix(weather): correct temperature unit conversion"

# 详细描述
git commit -m "feat(todo): add drag and drop support

- Implement drag handle for todo items
- Add visual feedback during dragging
- Persist order after dropping

Closes #123"
```

## Pull Request 流程

### 1. PR 标题

使用与提交信息相同的格式：

```
feat(weather): add weather alert feature
```

### 2. PR 描述模板

```markdown
## 概述
简要描述这个 PR 做了什么。

## 改动类型
- [ ] Bug 修复
- [ ] 新功能
- [ ] 重构
- [ ] 文档更新
- [ ] 性能优化

## 相关 Issue
Closes #123

## 改动内容
- 添加了 XXX 功能
- 修复了 XXX 问题
- 重构了 XXX 模块

## 测试
- [ ] 已运行 `npm run verify`
- [ ] 已手动测试功能
- [ ] 已添加/更新单元测试

## 截图（如适用）
[添加截图展示改动]

## 检查清单
- [ ] 代码遵循项目规范
- [ ] 已更新相关文档
- [ ] 提交信息符合规范
- [ ] 已解决所有 TypeScript 错误
- [ ] 已测试在不同浏览器中正常工作
```

### 3. Code Review

PR 提交后：

1. 自动运行 CI 检查
2. 维护者进行代码审查
3. 根据反馈修改代码
4. 获得批准后合并

### 4. 合并后

```bash
# 更新本地主分支
git checkout main
git pull upstream main

# 删除功能分支
git branch -d feature/your-feature-name
```

## 问题反馈

### 报告 Bug

提交 Bug 时请包含：

1. **标题**：简洁描述问题
2. **环境信息**：
   - 浏览器版本
   - 操作系统
   - 扩展版本
3. **重现步骤**：
   1. 进入 XXX 页面
   2. 点击 XXX 按钮
   3. 看到错误 XXX
4. **期望行为**：应该发生什么
5. **实际行为**：实际发生了什么
6. **截图**：如果适用
7. **错误日志**：浏览器控制台的错误信息

### Bug Issue 模板

```markdown
## 问题描述
简要描述 Bug。

## 环境信息
- 浏览器：Edge 120.0.0.0
- 操作系统：Windows 11
- 扩展版本：0.1.0

## 重现步骤
1. 打开新标签页
2. 点击天气小组件
3. 看到错误提示

## 期望行为
应该显示当前天气信息。

## 实际行为
显示"加载失败"错误。

## 截图
[添加截图]

## 控制台错误
```
Error: Failed to fetch weather data
    at fetchWeather (weather.ts:42)
```

## 功能建议

提交功能建议时请包含：

1. **问题背景**：为什么需要这个功能
2. **解决方案**：你建议如何实现
3. **替代方案**：其他可能的实现方式
4. **额外信息**：任何有助于理解的信息

### 功能 Issue 模板

```markdown
## 功能描述
简要描述建议的功能。

## 问题背景
现在的痛点是什么？

## 建议的解决方案
如何实现这个功能？

## 替代方案
还有其他实现方式吗？

## 额外信息
[添加 mockup、示例等]
```

## 开发技巧

### 调试技巧

```typescript
// 开发环境日志
if (import.meta.env.DEV) {
  console.log('Debug info:', data)
}

// 使用 debugger
function complexFunction() {
  debugger  // 浏览器会在此处暂停
  // ...
}
```

### 测试技巧

```typescript
// 编写测试
describe('MyComponent', () => {
  it('renders correctly', () => {
    const wrapper = mount(MyComponent)
    expect(wrapper.exists()).toBe(true)
  })

  it('handles user interaction', async () => {
    const wrapper = mount(MyComponent)
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('update')).toBeTruthy()
  })
})
```

### 性能优化

```typescript
// 使用 shallowRef
const data = shallowRef(largeObject)

// 懒加载组件
const HeavyComponent = defineAsyncComponent(
  () => import('./HeavyComponent.vue')
)

// 使用 computed 缓存
const filtered = computed(() => 
  items.value.filter(i => i.active)
)
```

## 常见问题

**Q: 我可以同时处理多个 Issue 吗？**

A: 可以，但建议先完成一个再开始下一个，避免 PR 冲突。

**Q: PR 被拒绝后怎么办？**

A: 查看拒绝原因，修改后重新提交。维护者会提供详细反馈。

**Q: 如何选择要解决的 Issue？**

A: 查找标有 `good first issue` 或 `help wanted` 的 Issue。

**Q: 需要签署 CLA 吗？**

A: 目前不需要。提交 PR 即表示同意以项目许可证（MIT）贡献代码。

**Q: 可以提交不完整的功能吗？**

A: 不建议。请确保功能完整、测试通过后再提交。可以创建 Draft PR 讨论方向。

## 获取帮助

- 💬 在 PR 中 @ 维护者
- 📧 联系项目维护者
- 📖 查看[开发指南](development-guide.md)
- 🐛 在 [Issue](../../issues) 中提问

## 致谢

感谢所有贡献者！你们的贡献让这个项目变得更好。

查看[贡献者列表](../../graphs/contributors)。

---

再次感谢你的贡献！🎉
