import type { WidgetCategory, WidgetNetwork } from '../types/itab'
export const widgetCategoryLabels: Record<WidgetCategory, string> = {
  productivity: '效率',
  life: '生活',
  tools: '工具',
  relaxation: '放松',
}
export const widgetNetworkLabels: Record<WidgetNetwork, string> = {
  offline: '离线可用',
  optional: '部分功能需联网',
  required: '需要联网',
}
