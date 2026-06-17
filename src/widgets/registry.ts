import { defineAsyncComponent, type Component } from 'vue'
import { layoutSizeMap } from '../constants/itab'
import type { TabId, WidgetDefinition, WidgetId } from '../types/itab'

// 1. 集中声明小组件轻量元数据，首帧同步可用，极大加快首屏渲染速度
export const widgetDefinitions: WidgetDefinition[] = [
  {
    id: 'component:answers',
    title: '答案之书',
    description: '解答之书与禅意建议，在3D翻牌中指引你的方向',
    icon: 'help_center',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:bookmarks',
    title: '书签管理',
    description: '集中管理您的网页书签，并支持批量导入到桌面导航',
    icon: 'bookmark',
    defaultSize: '2x2',
    defaultTabs: ['office'],
  },
  {
    id: 'component:calendar',
    title: '万年历',
    description: '提供公农历转换、节气、黄历宜忌查询以及日程代办管理',
    icon: 'calendar_month',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:clipboard',
    title: '剪贴板',
    description: '轻量高效的快捷剪贴板工具，支持一键复制与多列表自定义管理',
    icon: 'content_paste',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:converter',
    title: '换算器',
    description: '汇集计算器、房贷、个税、单位换算等多种实用工具',
    icon: 'calculate',
    defaultSize: '2x2',
    defaultTabs: ['office'],
  },
  {
    id: 'component:countdown',
    title: '倒数日',
    description: '记录纪念日与倒数日，支持多种模板与日历展示',
    icon: 'calendar_today',
    defaultSize: '2x2',
    defaultTabs: ['office'],
  },
  {
    id: 'component:finance',
    title: '股市基金',
    description: '自选股票与基金的实时看板，包含大盘指数走势与自选组管理',
    icon: 'trending_up',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:gold',
    title: '今日金价',
    description: '实时追踪国内现货黄金与国际金价行情，自带资产价值计算器',
    icon: 'payments',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:hotlist',
    title: '热搜榜单',
    description: '聚合微博、知乎、百度等平台实时热搜，支持多种卡片布局',
    icon: 'trending_up',
    defaultSize: '2x2',
    defaultTabs: ['favorite', 'search'],
  },
  {
    id: 'component:ip',
    title: 'IP地址',
    description: '显示当前公网IP、地理位置、运营商及网络延迟诊断',
    icon: 'dns',
    defaultSize: '2x2',
    defaultTabs: ['office'],
  },
  {
    id: 'component:music',
    title: '音乐播放器',
    description: '精致的音乐卡片，支持黑胶唱片旋转、播放控制与歌词同步',
    icon: 'music_note',
    defaultSize: '2x2',
    defaultTabs: ['office'],
  },
  {
    id: 'component:netspeed',
    title: '网速及网络诊断',
    description: '实时监控与诊断网络状况，包含网速测量、节点延迟和网络检测',
    icon: 'speed',
    defaultSize: '2x2',
    defaultTabs: ['office'],
  },
  {
    id: 'component:notes',
    title: '备忘录',
    description: '记录日期、提示和临时想法',
    icon: 'edit_note',
    defaultSize: '2x2',
    defaultTabs: ['office'],
  },
  {
    id: 'component:offwork',
    title: '下班倒计时',
    description: '摸鱼达人专属的下班与发薪倒计时看板，带动态工资计算器',
    icon: 'celebrate',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:poem',
    title: '今日诗词',
    description: '精选中国古诗词名句，支持查阅全诗与翻译赏析',
    icon: 'auto_stories',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:pomodoro',
    title: '番茄时钟',
    description: '经典番茄工作法时钟，支持自定义专注与休息时间，并自带白噪音控制与历史专注统计',
    icon: 'timer',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:quote',
    title: '每日一言',
    description: '中英文励志名言及文学金句，支持卡片分享导出',
    icon: 'format_quote',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:soundscape',
    title: '白噪音空间',
    description: '高品质 Web Audio 合成白噪音（雨声、海浪、篝火），支持独立音量微调、自然音效混合与睡眠定时。',
    icon: 'waves',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:todo',
    title: '待办事项',
    description: '轻量好用的待办清单，支持优先级分类与历史打卡统计',
    icon: 'fact_check',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:translator',
    title: '在线翻译',
    description: '支持多种语言互译，提供离线词库及个性化词典管理',
    icon: 'translate',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:weather',
    title: '天气预报',
    description: '实时天气预报、多尺寸磁贴及详细气象面板',
    icon: 'wb_sunny',
    defaultSize: '2x2',
    defaultTabs: ['office', 'search'],
  },
  {
    id: 'component:woodenfish',
    title: '电子木鱼',
    description: '敲电子木鱼，积赛博功德。支持音效、浮动文字与敲击统计。',
    icon: 'self_improvement',
    defaultSize: '2x2',
    defaultTabs: ['office'],
  },
]

// 2. 异步组件注册表映射：彻底解除主包与组件渲染代码的强编译耦合
export const widgetComponentRegistry: Record<WidgetId, Component> = {
  'component:answers': defineAsyncComponent(() => import('./answers/AnswersWidget.vue')),
  'component:bookmarks': defineAsyncComponent(() => import('./bookmarks/BookmarksWidget.vue')),
  'component:calendar': defineAsyncComponent(() => import('./calendar/CalendarWidget.vue')),
  'component:clipboard': defineAsyncComponent(() => import('./clipboard/ClipboardWidget.vue')),
  'component:converter': defineAsyncComponent(() => import('./converter/ConverterWidget.vue')),
  'component:countdown': defineAsyncComponent(() => import('./countdown/CountdownWidget.vue')),
  'component:finance': defineAsyncComponent(() => import('./finance/FinanceWidget.vue')),
  'component:hotlist': defineAsyncComponent(() => import('./hotlist/HotlistWidget.vue')),
  'component:ip': defineAsyncComponent(() => import('./ip/IpWidget.vue')),
  'component:music': defineAsyncComponent(() => import('./music/MusicWidget.vue')),
  'component:netspeed': defineAsyncComponent(() => import('./netspeed/NetSpeedWidget.vue')),
  'component:notes': defineAsyncComponent(() => import('./notes/NotesWidget.vue')),
  'component:offwork': defineAsyncComponent(() => import('./offwork/OffworkWidget.vue')),
  'component:poem': defineAsyncComponent(() => import('./poem/PoemWidget.vue')),
  'component:pomodoro': defineAsyncComponent(() => import('./pomodoro/PomodoroWidget.vue')),
  'component:quote': defineAsyncComponent(() => import('./quote/QuoteWidget.vue')),
  'component:soundscape': defineAsyncComponent(() => import('./soundscape/SoundscapeWidget.vue')),
  'component:todo': defineAsyncComponent(() => import('./todo/TodoWidget.vue')),
  'component:translator': defineAsyncComponent(() => import('./translator/TranslatorWidget.vue')),
  'component:weather': defineAsyncComponent(() => import('./weather/WeatherWidget.vue')),
  'component:woodenfish': defineAsyncComponent(() => import('./woodenfish/WoodenFishWidget.vue')),
  'component:gold': defineAsyncComponent(() => import('./gold/GoldWidget.vue')),
}

export const widgetDefinitionsById = Object.fromEntries(
  widgetDefinitions.map((widget) => [widget.id, widget]),
) as Record<WidgetId, WidgetDefinition>

// Generate precise union type for all registered widget IDs
export type RegisteredWidgetId = (typeof widgetDefinitions)[number]['id']

export function getWidgetDefinitionId(widgetInstanceId: string) {
  return widgetInstanceId.split('#')[0] as WidgetId
}

export function getDefaultWidgetsByTab() {
  const widgetsByTab = {
    office: [],
    search: [],
    favorite: [],
    games: [],
    shopping: [],
    code: [],
    cloud: [],
    school: [],
  } as Record<TabId, WidgetId[]>

  widgetDefinitions.forEach((widget) => {
    widget.defaultTabs?.forEach((tabId) => {
      widgetsByTab[tabId] ??= []
      widgetsByTab[tabId].push(widget.id)
    })
  })

  return widgetsByTab
}

export function getWidgetLayoutDefinition(widgetId: WidgetId) {
  const widget = widgetDefinitionsById[getWidgetDefinitionId(widgetId)]
  if (!widget) {
    return null
  }

  return {
    id: widget.id,
    instanceId: widgetId,
    ...layoutSizeMap[widget.defaultSize],
  }
}
