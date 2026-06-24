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

const pascalCase = idName.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('')
const widgetDir = path.resolve(__dirname, '../src/widgets', idName)
const componentName = `${pascalCase}Widget`

// 检查目录是否已存在
if (fs.existsSync(widgetDir)) {
  console.error(`\n❌ 错误: 目录 ${widgetDir} 已存在！\n`)
  process.exit(1)
}

// 创建目录
fs.mkdirSync(widgetDir, { recursive: true })

// 编写 Vue 组件模板
const vueTemplate = `<script setup lang="ts">
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()
</script>

<template>
  <WidgetShell :layout-size="layoutSize" title="${title}">
    <div class="w-full h-full p-3 select-none flex items-center justify-center text-slate-100">
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 布局 -->
        <template #1x1>
          <div class="flex items-center justify-center h-full">
            <span class="material-icons text-2xl">${icon}</span>
          </div>
        </template>

        <!-- 1x2 布局 -->
        <template #1x2>
          <div class="flex items-center justify-center h-full gap-2">
            <span class="material-icons">${icon}</span>
            <span class="text-sm font-medium">${title}</span>
          </div>
        </template>

        <!-- 2x1 布局 -->
        <template #2x1>
          <div class="flex flex-col items-center justify-center h-full gap-1">
            <span class="material-icons text-2xl">${icon}</span>
            <span class="text-xs text-slate-400">${title}</span>
          </div>
        </template>

        <!-- 2x2 布局 -->
        <template #2x2>
          <div class="flex flex-col h-full justify-between p-2">
            <div class="flex items-center gap-2">
              <span class="material-icons text-xl text-blue-400">${icon}</span>
              <span class="font-medium">${title}</span>
            </div>
            <div class="text-xs text-slate-400">自定义开发内容...</div>
          </div>
        </template>

        <!-- 2x4 布局 -->
        <template #2x4>
          <div class="flex items-center justify-around h-full p-4">
            <div class="flex flex-col justify-center">
              <h3 class="text-lg font-medium text-slate-100">${title}</h3>
              <p class="text-sm text-slate-400 mt-1">这里可以展示宽幅详细看板信息</p>
            </div>
            <span class="material-icons text-5xl text-blue-400">${icon}</span>
          </div>
        </template>
      </WidgetLayout>
    </div>
  </WidgetShell>
</template>
`

// 编写 index.ts 入口模板
const indexTemplate = `import { defineAsyncComponent } from 'vue'
import type { WidgetModule } from '../types'

const ${componentName} = defineAsyncComponent(() => import('./${componentName}.vue'))

export default {
  id: 'component:${idName}',
  title: '${title}',
  description: '快速开发生成的 ${title} 小组件',
  icon: '${icon}',
  defaultSize: '2x2',
  defaultTabs: ['office'],
  component: ${componentName},
} satisfies WidgetModule
`

// 写入文件
fs.writeFileSync(path.join(widgetDir, `${componentName}.vue`), vueTemplate, 'utf-8')
fs.writeFileSync(path.join(widgetDir, 'index.ts'), indexTemplate, 'utf-8')

console.log(`\n🎉 小组件 [${title}] 初始化成功！`)
console.log(`📁 目录路径: src/widgets/${idName}`)
console.log(`📝 组件实现: src/widgets/${idName}/${componentName}.vue`)
console.log(`📝 模块入口: src/widgets/${idName}/index.ts`)
console.log(`\n💡 已开启 import.meta.glob 自动注册，无需手动修改 registry.ts，你可以直接在浏览器新标签页刷新调试它了！\n`)
