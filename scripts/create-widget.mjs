import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 获取命令行参数
const args = process.argv.slice(2)
if (args.length < 1) {
  console.log('\n❌ 缺少参数！')
  console.log('用法: node scripts/create-widget.mjs <id-name> [title] [icon]')
  console.log('示例: node scripts/create-widget.mjs myclock "我的时钟" "schedule"\n')
  process.exit(1)
}

const idName = args[0].toLowerCase()
const title = args[1] || `${idName.charAt(0).toUpperCase()}${idName.slice(1)}`
const icon = args[2] || 'widgets'

if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(idName)) {
  console.error('\n❌ 错误: widget-id 必须以小写字母开头，只能包含小写字母、数字和单个连字符。\n')
  process.exit(1)
}

function toStringLiteral(value) {
  return JSON.stringify(value)
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const titleLiteral = toStringLiteral(title)
const iconLiteral = toStringLiteral(icon)
const descriptionLiteral = toStringLiteral(`快速开发生成的 ${title} 小组件`)
const titleText = escapeHtml(title)
const iconText = escapeHtml(icon)

const pascalCase = idName
  .split('-')
  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
  .join('')
const widgetDir = path.resolve(__dirname, '../src/widgets', idName)
const componentName = `${pascalCase}Widget`

// 检查目录是否已存在
if (fs.existsSync(widgetDir)) {
  console.error(`\n❌ 错误: 目录 ${widgetDir} 已存在！\n`)
  process.exit(1)
}

// 创建标准子目录
fs.mkdirSync(widgetDir, { recursive: true })
fs.mkdirSync(path.join(widgetDir, 'composables'), { recursive: true })
fs.mkdirSync(path.join(widgetDir, 'components'), { recursive: true })

// 1. 生成 types.ts
const typesTemplate = `export interface ${pascalCase}Item {
  id: string
  title: string
  createdAt: number
}

export interface ${pascalCase}Settings {
  enabled: boolean
  themeColor: string
}
`

// 2. 生成 composables/use<Name>Engine.ts
const composableTemplate = `import { ref, computed } from 'vue'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import type { ${pascalCase}Item } from '../types'

export function use${pascalCase}Engine(widgetId?: string) {
  const items = useWidgetStorage<${pascalCase}Item[]>('itab-${idName}-items', [], {
    widgetId,
    debounce: 300,
  })

  const count = computed(() => items.value.length)

  function addItem(title: string) {
    if (!title.trim()) return
    items.value.push({
      id: String(Date.now()),
      title: title.trim(),
      createdAt: Date.now(),
    })
  }

  function removeItem(id: string) {
    items.value = items.value.filter((item) => item.id !== id)
  }

  return {
    items,
    count,
    addItem,
    removeItem,
  }
}
`

// 3. 生成 components/<Name>Modal.vue
const modalTemplate = `<script setup lang="ts">
import WidgetPanel from '../../../components/itab/WidgetPanel.vue'
import type { use${pascalCase}Engine } from '../composables/use${pascalCase}Engine'

const props = defineProps<{
  show: boolean
  engine: ReturnType<typeof use${pascalCase}Engine>
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
}>()
</script>

<template>
  <WidgetPanel
    :show="props.show"
    title="${titleText}详情管理"
    type="horizontal"
    @update:show="emit('update:show', $event)"
  >
    <div class="p-6">
      <h3 class="text-lg font-bold mb-4">${titleText}面板内容</h3>
      <p class="text-sm text-slate-500">可以在此处扩展完整的编辑表单与数据看板。</p>
    </div>
  </WidgetPanel>
</template>

<style scoped>
.p-6 {
  padding: 24px;
}
</style>
`

// 4. 生成主组件 <Name>Widget.vue
const vueTemplate = `<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { use${pascalCase}Engine } from './composables/use${pascalCase}Engine'
import ${pascalCase}Modal from './components/${pascalCase}Modal.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = ${titleLiteral}
const showDetail = ref(false)

const engine = use${pascalCase}Engine(props.widgetId)
const { items, count } = engine

function handleClick(size: LayoutSize) {
  // 可根据尺寸处理主磁贴点击事件
  if (size === '1x1') {
    // 1x1 触发轻量动作
  }
}
</script>

<template>
  <WidgetShell
    :layout-size="layoutSize"
    :title="title"
    @click="handleClick(layoutSize)"
    @dblclick="showDetail = true"
  >
    <div class="widget-content-body w-full h-full p-3 select-none flex items-center justify-center text-slate-100">
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 布局 -->
        <template #1x1>
          <div class="flex flex-col items-center justify-center h-full gap-1">
            <span class="material-symbols-outlined text-2xl">${iconText}</span>
            <span class="text-xs font-bold">{{ count }}</span>
          </div>
        </template>

        <!-- 1x2 布局 -->
        <template #1x2>
          <div class="flex items-center justify-between h-full px-4 gap-2">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined">${iconText}</span>
              <span class="text-sm font-medium">${titleText}</span>
            </div>
            <span class="text-xs opacity-75">共 {{ count }} 项</span>
          </div>
        </template>

        <!-- 2x1 布局 -->
        <template #2x1>
          <div class="flex flex-col items-center justify-around h-full py-2">
            <span class="material-symbols-outlined text-3xl">${iconText}</span>
            <span class="text-xs opacity-80">${titleText}</span>
            <span class="text-sm font-bold">{{ count }}</span>
          </div>
        </template>

        <!-- 2x2 布局 -->
        <template #2x2>
          <div class="flex flex-col h-full justify-between p-3">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-xl text-blue-400">${iconText}</span>
                <span class="font-medium">${titleText}</span>
              </div>
              <button
                class="bg-transparent border-0 text-slate-400 hover:text-white cursor-pointer"
                type="button"
                title="设置详情"
                @click.stop="showDetail = true"
              >
                <span class="material-symbols-outlined text-base">settings</span>
              </button>
            </div>
            <div class="text-xs text-slate-400">已记录 {{ count }} 项数据</div>
          </div>
        </template>

        <!-- 2x4 布局 -->
        <template #2x4>
          <div class="flex items-center justify-around h-full p-4">
            <div class="flex flex-col justify-center">
              <h3 class="text-lg font-medium text-slate-100">${titleText}</h3>
              <p class="text-sm text-slate-400 mt-1">这里展示宽幅详细看板信息，当前共有 {{ count }} 项数据</p>
            </div>
            <span class="material-symbols-outlined text-5xl text-blue-400">${iconText}</span>
          </div>
        </template>
      </WidgetLayout>
    </div>

    <!-- 弹窗详情 -->
    <${pascalCase}Modal
      v-if="showDetail"
      v-model:show="showDetail"
      :engine="engine"
    />
  </WidgetShell>
</template>

<style scoped>
.widget-content-body {
  border-radius: inherit;
  box-sizing: border-box;
}
.w-full { width: 100%; }
.h-full { height: 100%; }
.select-none { user-select: none; }
.flex { display: flex; }
.flex-col { flex-direction: column; }
.items-center { align-items: center; }
.justify-center { justify-content: center; }
.justify-between { justify-content: space-between; }
.justify-around { justify-content: space-around; }
.gap-1 { gap: 4px; }
.gap-2 { gap: 8px; }
.p-3 { padding: 12px; }
.p-4 { padding: 16px; }
.px-4 { padding-left: 16px; padding-right: 16px; }
.py-2 { padding-top: 8px; padding-bottom: 8px; }
.text-xs { font-size: 11px; }
.text-sm { font-size: 13px; }
.text-lg { font-size: 16px; }
.text-2xl { font-size: 24px; }
.text-3xl { font-size: 30px; }
.text-5xl { font-size: 48px; }
.font-medium { font-weight: 500; }
.font-bold { font-weight: 700; }
.text-slate-100 { color: #f1f5f9; }
.text-slate-400 { color: #94a3b8; }
.text-blue-400 { color: #60a5fa; }
.opacity-75 { opacity: 0.75; }
.opacity-80 { opacity: 0.8; }
</style>
`

// 5. 生成 index.ts
const indexTemplate = `import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const ${componentName} = defineAsyncComponent(() => import('./${componentName}.vue'))

export default {
  id: 'component:${idName}',
  title: ${titleLiteral},
  description: ${descriptionLiteral},
  icon: ${iconLiteral},
  defaultSize: '2x2',
  defaultTabs: [],
  // 开发中默认标记为未发布（面板仅展示状态不可添加）；开发完成后改为 'published' 并加入 src/widgets/released.ts
  status: 'unreleased',
  category: 'tools',
  network: 'required', // 按实际能力修改：offline / optional / required
  supportedSizes: ['1x1', '1x2', '2x1', '2x2', '2x4'],
  component: ${componentName},
} satisfies WidgetModule
`

// 写入全部标准规范文件
fs.writeFileSync(path.join(widgetDir, 'types.ts'), typesTemplate, 'utf-8')
fs.writeFileSync(
  path.join(widgetDir, 'composables', `use${pascalCase}Engine.ts`),
  composableTemplate,
  'utf-8',
)
fs.writeFileSync(
  path.join(widgetDir, 'components', `${pascalCase}Modal.vue`),
  modalTemplate,
  'utf-8',
)
fs.writeFileSync(path.join(widgetDir, `${componentName}.vue`), vueTemplate, 'utf-8')
fs.writeFileSync(path.join(widgetDir, 'index.ts'), indexTemplate, 'utf-8')

console.log(`\n🎉 小组件 [${title}] 标准架构已初始化完成！`)
console.log(`📁 目录结构: src/widgets/${idName}`)
console.log(`  ├── types.ts                                  (数据类型定义)`)
console.log(`  ├── composables/use${pascalCase}Engine.ts          (纯业务与状态逻辑)`)
console.log(`  ├── components/${pascalCase}Modal.vue             (弹窗抽屉)`)
console.log(`  ├── ${componentName}.vue                      (多尺寸卡片宿主)`)
console.log(`  └── index.ts                                  (组件入口与元数据)`)
console.log(`\n💡 已在开发环境自动注册。正式发布时请修改 status 并加入 src/widgets/released.ts。\n`)
