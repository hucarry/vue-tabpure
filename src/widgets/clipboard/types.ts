export interface ClipboardItem {
  id: string
  text: string
  label?: string
  createdAt: number
}

export const defaultClipboardItems: ClipboardItem[] = [
  { id: '1', text: 'https://github.com', label: 'GitHub 官网', createdAt: Date.now() - 3600000 },
  { id: '2', text: 'developer@example.com', label: '常用邮箱', createdAt: Date.now() - 1800000 },
  { id: '3', text: 'npm run dev', label: '前端启动命令', createdAt: Date.now() - 7200000 },
  { id: '4', text: 'Vue 3 + TypeScript', label: '项目技术栈', createdAt: Date.now() },
]
