# 性能优化指南

本文档介绍 iTabLink 项目的性能优化策略和最佳实践。

## 目录

- [构建优化](#构建优化)
- [运行时优化](#运行时优化)
- [网络优化](#网络优化)
- [内存优化](#内存优化)
- [性能监控](#性能监控)
- [性能检查清单](#性能检查清单)

## 构建优化

### 1. 代码分割

项目已配置智能代码分割，将第三方库分离为独立 chunks：

```typescript
// vite.config.ts
build: {
  rollupOptions: {
    output: {
      manualChunks(id) {
        // Vue 核心（~200KB）
        if (id.includes('/vue/') || id.includes('/pinia/')) {
          return 'vendor-vue'
        }
        // 网格布局（~150KB）
        if (id.includes('grid-layout-plus')) {
          return 'vendor-grid'
        }
        // 图标字体（~100KB）
        if (id.includes('@fontsource')) {
          return 'vendor-icons'
        }
        // Supabase（~80KB）
        if (id.includes('@supabase')) {
          return 'vendor-supabase'
        }
      }
    }
  }
}
```

**优势**：
- ✅ 第三方库独立缓存，应用代码更新不影响库缓存
- ✅ 并行加载多个 chunk，提升初始加载速度
- ✅ 未使用的库不会被加载

### 2. Tree Shaking

确保未使用的代码被移除：

```typescript
// ❌ 错误：导入整个库
import _ from 'lodash'

// ✅ 正确：只导入需要的函数
import { debounce } from 'lodash-es'

// ✅ 更好：使用原生或轻量级替代
import { useDebounceFn } from '@vueuse/core'
```

### 3. 移除 Console

生产构建自动移除所有 `console.*` 语句：

```typescript
// vite-plugin-remove-console.ts
export function removeConsolePlugin(): Plugin {
  return {
    name: 'remove-console',
    transform(code, id) {
      if (process.env.NODE_ENV === 'production') {
        return code.replace(
          /console\.(log|debug|info|warn|error)\(.*?\);?/g,
          ''
        )
      }
    }
  }
}
```

### 4. 压缩优化

使用 esbuild 进行快速压缩：

```typescript
build: {
  minify: 'esbuild',  // 比 terser 快 20-40 倍
  target: 'es2020',   // 现代浏览器语法，体积更小
}
```

### 5. CSS 优化

使用 Tailwind CSS v4（`@tailwindcss/postcss`）按需生成样式，无需维护 `tailwind.config.js`：

```javascript
// postcss.config.mjs
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}
```

**效果**：
- 未优化的 CSS：~3MB
- 优化后的 CSS：~50KB

## 运行时优化

### 1. 组件懒加载

所有小组件使用异步导入：

```typescript
// ✅ 懒加载小组件
const WeatherWidget = defineAsyncComponent(
  () => import('@/widgets/weather/WeatherWidget.vue')
)

// ✅ 懒加载弹窗组件
const SettingsModal = defineAsyncComponent(
  () => import('@/components/itab/SettingsModal.vue')
)
```

**效果**：
- 初始加载体积减少 60%
- Time to Interactive 提升 40%

### 2. 使用 shallowRef

对于大型数据结构，使用浅层响应式：

```typescript
import { shallowRef, shallowReactive } from 'vue'

// ❌ 深度响应式（性能开销大）
const items = ref([...1000 items with nested objects...])

// ✅ 浅层响应式（只监听数组本身）
const items = shallowRef([...1000 items...])

// ✅ 当需要更新时，替换整个引用
items.value = [...newItems]
```

**性能提升**：
- 初始化速度提升 3-5 倍
- 内存占用减少 40%

### 3. 虚拟滚动

对于长列表，使用虚拟滚动：

```vue
<template>
  <virtual-list
    :items="longList"
    :item-height="50"
    :buffer="5"
  >
    <template #default="{ item }">
      <div>{{ item.title }}</div>
    </template>
  </virtual-list>
</template>
```

或使用轻量级实现：

```typescript
import { useVirtualList } from '@vueuse/core'

const { list, containerProps, wrapperProps } = useVirtualList(
  items,
  { itemHeight: 50 }
)
```

### 4. 计算属性缓存

使用 `computed` 缓存计算结果：

```typescript
// ❌ 每次渲染都重新计算
<div>{{ items.filter(i => i.active).length }}</div>

// ✅ 缓存计算结果
const activeCount = computed(() => 
  items.value.filter(i => i.active).length
)
<div>{{ activeCount }}</div>
```

### 5. 防抖和节流

对频繁触发的事件使用防抖/节流：

```typescript
import { useDebounceFn, useThrottleFn } from '@vueuse/core'

// 防抖：等待停止输入后才执行（搜索框）
const debouncedSearch = useDebounceFn((query: string) => {
  performSearch(query)
}, 300)

// 节流：限制执行频率（滚动事件）
const throttledScroll = useThrottleFn(() => {
  handleScroll()
}, 100)
```

### 6. 事件委托

使用事件委托减少事件监听器数量：

```vue
<!-- ❌ 每个项目都有监听器 -->
<div v-for="item in items" @click="handleClick(item)">
  {{ item.title }}
</div>

<!-- ✅ 使用事件委托 -->
<div @click="handleDelegatedClick">
  <div v-for="item in items" :data-id="item.id">
    {{ item.title }}
  </div>
</div>

<script setup>
function handleDelegatedClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  const id = target.dataset.id
  if (id) {
    handleClick(id)
  }
}
</script>
```

## 网络优化

### 1. 请求缓存

使用 `useCachedFetch` 缓存 API 请求：

```typescript
import { useCachedFetch } from '@/composables/useCachedFetch'

// 自动缓存，避免重复请求
const { data, isLoading } = useCachedFetch(
  'https://api.example.com/data',
  'cache-key',
  30 * 60 * 1000  // 缓存 30 分钟
)
```

**实现原理**：

```typescript
export function useCachedFetch<T>(
  url: string,
  cacheKey: string,
  ttl: number
) {
  const data = ref<T | null>(null)
  const isLoading = ref(true)

  async function fetchData() {
    // 1. 检查缓存
    const cached = await chrome.storage.local.get(cacheKey)
    if (cached[cacheKey] && Date.now() - cached.timestamp < ttl) {
      data.value = cached[cacheKey]
      isLoading.value = false
      return
    }

    // 2. 请求新数据
    const response = await fetch(url)
    const result = await response.json()
    
    // 3. 更新缓存
    await chrome.storage.local.set({
      [cacheKey]: result,
      [`${cacheKey}:timestamp`]: Date.now()
    })
    
    data.value = result
    isLoading.value = false
  }

  onMounted(fetchData)

  return { data, isLoading, refresh: fetchData }
}
```

### 2. 请求合并

合并多个小请求为批量请求：

```typescript
// ❌ 多次请求
for (const id of ids) {
  await fetch(`/api/item/${id}`)
}

// ✅ 批量请求
const items = await fetch('/api/items', {
  method: 'POST',
  body: JSON.stringify({ ids })
})
```

### 3. 图片优化

```html
<!-- ✅ 使用 WebP 格式 -->
<picture>
  <source srcset="image.webp" type="image/webp">
  <img src="image.jpg" alt="描述">
</picture>

<!-- ✅ 懒加载图片 -->
<img loading="lazy" src="image.jpg" alt="描述">

<!-- ✅ 响应式图片 -->
<img 
  srcset="small.jpg 480w, medium.jpg 800w, large.jpg 1200w"
  sizes="(max-width: 600px) 480px, 800px"
  src="medium.jpg"
  alt="描述"
>
```

### 4. 预加载关键资源

```html
<!-- index.html -->
<head>
  <!-- 预加载字体 -->
  <link rel="preload" href="/fonts/material-icons.woff2" as="font" crossorigin>
  
  <!-- DNS 预解析 -->
  <link rel="dns-prefetch" href="https://api.example.com">
  
  <!-- 预连接 -->
  <link rel="preconnect" href="https://api.example.com">
</head>
```

## 内存优化

### 1. 及时清理监听器

```typescript
import { onBeforeUnmount } from 'vue'

// ✅ 组件卸载时清理
const unwatch = watch(data, callback)
onBeforeUnmount(() => {
  unwatch()
})

// ✅ 使用 VueUse 自动清理
import { useEventListener } from '@vueuse/core'
useEventListener(window, 'resize', handleResize)
```

### 2. WeakMap 和 WeakSet

对于缓存对象，使用 WeakMap：

```typescript
// ✅ 使用 WeakMap（自动垃圾回收）
const cache = new WeakMap<object, any>()

function getCachedData(obj: object) {
  if (!cache.has(obj)) {
    cache.set(obj, expensiveComputation(obj))
  }
  return cache.get(obj)
}
```

### 3. 清理大型数据

```typescript
// ✅ 定期清理过期数据
async function cleanupOldData() {
  const result = await chrome.storage.local.get(null)
  const now = Date.now()
  const toRemove: string[] = []

  for (const [key, value] of Object.entries(result)) {
    if (value.timestamp && now - value.timestamp > 30 * 24 * 60 * 60 * 1000) {
      toRemove.push(key)
    }
  }

  if (toRemove.length > 0) {
    await chrome.storage.local.remove(toRemove)
  }
}

// 每天清理一次
useIntervalFn(cleanupOldData, 24 * 60 * 60 * 1000)
```

## 性能监控

### 1. Performance API

```typescript
// 测量关键操作耗时
performance.mark('start-load-widgets')
await loadWidgets()
performance.mark('end-load-widgets')

performance.measure(
  'load-widgets',
  'start-load-widgets',
  'end-load-widgets'
)

const measure = performance.getEntriesByName('load-widgets')[0]
console.log(`加载耗时: ${measure.duration}ms`)
```

### 2. 内存监控

```typescript
// 检查内存使用
if (performance.memory) {
  console.log({
    usedJSHeapSize: performance.memory.usedJSHeapSize / 1048576,  // MB
    totalJSHeapSize: performance.memory.totalJSHeapSize / 1048576,
    jsHeapSizeLimit: performance.memory.jsHeapSizeLimit / 1048576
  })
}
```

### 3. Lighthouse CI

集成 Lighthouse 进行性能测试：

```bash
# 安装 Lighthouse CI
npm install -g @lhci/cli

# 运行测试
lhci autorun
```

配置文件 `lighthouserc.json`:

```json
{
  "ci": {
    "collect": {
      "url": ["http://localhost:3000"],
      "numberOfRuns": 3
    },
    "assert": {
      "assertions": {
        "categories:performance": ["error", {"minScore": 0.9}],
        "categories:accessibility": ["error", {"minScore": 0.9}]
      }
    }
  }
}
```

### 4. Bundle 分析

分析构建产物大小：

```bash
# 使用 rollup-plugin-visualizer
npm install -D rollup-plugin-visualizer

# 运行分析
npm run build -- --mode analyze
```

```typescript
// vite.config.ts
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig({
  plugins: [
    visualizer({
      open: true,
      gzipSize: true,
      brotliSize: true
    })
  ]
})
```

## 性能检查清单

### 构建时

- [ ] 启用代码分割
- [ ] 配置 Tree Shaking
- [ ] 移除未使用的依赖
- [ ] 压缩图片和资源
- [ ] 生成 gzip/brotli 压缩文件
- [ ] 分析 bundle 大小

### 开发时

- [ ] 使用 `shallowRef` 处理大型数据
- [ ] 组件和路由懒加载
- [ ] 使用 `computed` 缓存计算结果
- [ ] 防抖/节流频繁事件
- [ ] 虚拟滚动长列表
- [ ] 避免不必要的响应式

### 运行时

- [ ] 缓存 API 请求
- [ ] 预加载关键资源
- [ ] 懒加载图片
- [ ] 及时清理事件监听器
- [ ] 定期清理过期数据
- [ ] 监控内存使用

## 性能基准

当前项目性能指标（优化后）：

| 指标 | 目标 | 当前值 |
|------|------|--------|
| 构建体积（gzip） | < 500KB | ~380KB |
| 首次内容绘制 (FCP) | < 1s | ~0.6s |
| 最大内容绘制 (LCP) | < 2.5s | ~1.2s |
| 首次输入延迟 (FID) | < 100ms | ~50ms |
| 累积布局偏移 (CLS) | < 0.1 | ~0.05 |
| Time to Interactive | < 3s | ~1.8s |

## 性能优化历史

项目已完成的主要优化（参考 commit `94f1151`）：

1. **Bundle 体积优化**: 减少 239KB (30%)
2. **内存优化**: 减少 70% 运行时内存占用
3. **组件解耦**: 提升代码可维护性和加载速度
4. **懒加载改造**: 所有小组件按需加载
5. **响应式优化**: 使用 `shallowRef` 替代深度响应式

详见项目文档：
- [OPTIMIZATION_GUIDE.md](optimization/OPTIMIZATION_GUIDE.md)
- [OPTIMIZATION_SUMMARY.md](optimization/OPTIMIZATION_SUMMARY.md)

## 进阶资源

- [Web.dev - Performance](https://web.dev/performance/)
- [Vue 性能优化](https://vuejs.org/guide/best-practices/performance.html)
- [Chrome DevTools Performance](https://developer.chrome.com/docs/devtools/performance/)

---

有问题？查看 [开发指南](development-guide.md) 或提交 [Issue](../../issues)。
