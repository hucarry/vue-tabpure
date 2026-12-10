import { ref, computed } from 'vue'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import type {
  CutdownItem,
  CutdownSettings,
  CutdownCalculated,
  MilestoneItem,
  CutdownCategory,
  IllustrationType,
  ThemeType,
} from '../types'

// 默认预设初始项
export const DEFAULT_CUTDOWN_ITEMS: CutdownItem[] = [
  {
    id: 'seed-love-1',
    title: '相恋纪念日',
    category: 'love',
    targetDate: '2024-05-20',
    countMode: 'countup',
    repeat: 'yearly',
    theme: 'rose',
    illustration: 'love-heart',
    notes: '遇见你，是所有美好故事的开端 🌸',
    isPinned: true,
    createdAt: 1716163200000,
  },
  {
    id: 'seed-exam-1',
    title: '全国考研冲刺',
    category: 'exam',
    targetDate: '2026-12-26',
    countMode: 'countdown',
    repeat: 'none',
    theme: 'blue',
    illustration: 'exam-study',
    notes: '星光不问赶路人，一战成硕岸上见 📚',
    isPinned: false,
    createdAt: 1716163200000,
  },
  {
    id: 'seed-special-1',
    title: '专属生日快乐',
    category: 'special',
    targetDate: '2026-10-18',
    countMode: 'countdown',
    repeat: 'yearly',
    theme: 'amber',
    illustration: 'special-cake',
    notes: '岁岁常欢愉，万事皆胜意 🎂',
    isPinned: false,
    createdAt: 1716163200000,
  },
]

export const PRESET_TEMPLATES: Array<{
  title: string
  category: CutdownCategory
  countMode: 'countdown' | 'countup' | 'auto'
  repeat: 'none' | 'yearly' | 'monthly'
  theme: ThemeType
  illustration: IllustrationType
  notes: string
  dateOffsetDays: number // 相对于今天偏移天数（正数未来，负数过去）
}> = [
  // 恋爱类
  {
    title: '恋爱纪念日',
    category: 'love',
    countMode: 'countup',
    repeat: 'yearly',
    theme: 'rose',
    illustration: 'love-heart',
    notes: '我们在一起的每一天都闪闪发光 ✨',
    dateOffsetDays: -365,
  },
  {
    title: '第一次牵手',
    category: 'love',
    countMode: 'countup',
    repeat: 'none',
    theme: 'sunset',
    illustration: 'love-couple',
    notes: '掌心的温度，记忆里最温柔的微风',
    dateOffsetDays: -200,
  },
  {
    title: '结婚纪念日',
    category: 'love',
    countMode: 'countup',
    repeat: 'yearly',
    theme: 'purple',
    illustration: 'love-ring',
    notes: '执子之手，与子偕老 💍',
    dateOffsetDays: -730,
  },
  // 考试类
  {
    title: '全国高考',
    category: 'exam',
    countMode: 'countdown',
    repeat: 'none',
    theme: 'blue',
    illustration: 'exam-grad',
    notes: '十年磨一剑，今朝试锋芒 🎓',
    dateOffsetDays: 120,
  },
  {
    title: '考研初试',
    category: 'exam',
    countMode: 'countdown',
    repeat: 'none',
    theme: 'cyan',
    illustration: 'exam-study',
    notes: '星光不负赶路人，顶峰相见！',
    dateOffsetDays: 180,
  },
  {
    title: '英语四六级考试',
    category: 'exam',
    countMode: 'countdown',
    repeat: 'none',
    theme: 'emerald',
    illustration: 'exam-target',
    notes: '词汇过关，听力无忧，稳过 600+！',
    dateOffsetDays: 60,
  },
  {
    title: '期末冲刺一飞冲天',
    category: 'exam',
    countMode: 'countdown',
    repeat: 'none',
    theme: 'sunset',
    illustration: 'exam-rocket',
    notes: '高分不挂科，假期尽情嗨 🚀',
    dateOffsetDays: 30,
  },
  // 纪念日与生活
  {
    title: '我的生日',
    category: 'special',
    countMode: 'countdown',
    repeat: 'yearly',
    theme: 'amber',
    illustration: 'special-cake',
    notes: '又长大一岁，要更加快乐从容 🎂',
    dateOffsetDays: 45,
  },
  {
    title: 'TA 的生日',
    category: 'special',
    countMode: 'countdown',
    repeat: 'yearly',
    theme: 'rose',
    illustration: 'special-gift',
    notes: '准备好最暖心的礼物与拥抱 🎁',
    dateOffsetDays: 90,
  },
  {
    title: '新年元旦跨年',
    category: 'special',
    countMode: 'countdown',
    repeat: 'yearly',
    theme: 'amber',
    illustration: 'special-star',
    notes: '旧岁千般皆如意，新年万事定称心 🎆',
    dateOffsetDays: 130,
  },
  {
    title: '毛孩子领养日',
    category: 'special',
    countMode: 'countup',
    repeat: 'yearly',
    theme: 'emerald',
    illustration: 'special-balloon',
    notes: '治愈生活的小天使，谢谢你来身边 🐾',
    dateOffsetDays: -300,
  },
]

// 格式化日期为 YYYY-MM-DD
export function formatDateYMD(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// 格式化友好中文日期，如 "2024年05月20日"
export function formatFriendlyDate(dateStr: string): string {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-')
  return `${y}年${m}月${d}日`
}

// 核心计算工具函数：计算倒数天数、累计天数、里程碑等
export function calculateCutdownStats(
  item: CutdownItem,
  now: Date = new Date(),
): CutdownCalculated {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const todayTime = today.getTime()

  // 解析目标日期
  const [targetY, targetM, targetD] = (item.targetDate || '2026-01-01')
    .split('-')
    .map(Number)
  const originDate = new Date(targetY || 2026, (targetM || 1) - 1, targetD || 1)
  const originTime = originDate.getTime()

  let actualTargetDate = new Date(originDate)
  let diffDays = 0
  let isPassed = false
  let isToday = false

  // 处理重复周期
  if (item.repeat === 'yearly') {
    // 年度重复：寻找当前年或下一个周期的日期
    const currentYearDate = new Date(
      today.getFullYear(),
      originDate.getMonth(),
      originDate.getDate(),
    )
    if (currentYearDate.getTime() === todayTime) {
      actualTargetDate = currentYearDate
      diffDays = 0
      isToday = true
    } else if (currentYearDate.getTime() > todayTime) {
      actualTargetDate = currentYearDate
      diffDays = Math.ceil(
        (currentYearDate.getTime() - todayTime) / (1000 * 60 * 60 * 24),
      )
      isPassed = false
    } else {
      // 已经过了今年的纪念日，算明年的倒数天数
      const nextYearDate = new Date(
        today.getFullYear() + 1,
        originDate.getMonth(),
        originDate.getDate(),
      )
      actualTargetDate = nextYearDate
      diffDays = Math.ceil(
        (nextYearDate.getTime() - todayTime) / (1000 * 60 * 60 * 24),
      )
      isPassed = false
    }
  } else if (item.repeat === 'monthly') {
    // 月度重复
    const currentMonthDate = new Date(
      today.getFullYear(),
      today.getMonth(),
      originDate.getDate(),
    )
    if (currentMonthDate.getTime() >= todayTime) {
      actualTargetDate = currentMonthDate
      diffDays = Math.ceil(
        (currentMonthDate.getTime() - todayTime) / (1000 * 60 * 60 * 24),
      )
    } else {
      const nextMonthDate = new Date(
        today.getFullYear(),
        today.getMonth() + 1,
        originDate.getDate(),
      )
      actualTargetDate = nextMonthDate
      diffDays = Math.ceil(
        (nextMonthDate.getTime() - todayTime) / (1000 * 60 * 60 * 24),
      )
    }
  } else {
    // 单次事件
    if (originTime === todayTime) {
      diffDays = 0
      isToday = true
      isPassed = false
    } else if (originTime > todayTime) {
      diffDays = Math.ceil((originTime - todayTime) / (1000 * 60 * 60 * 24))
      isPassed = false
    } else {
      diffDays = Math.ceil((todayTime - originTime) / (1000 * 60 * 60 * 24))
      isPassed = true
    }
  }

  // 针对 countup（正数日/恋爱天数）模式：计算从原起始日至今的天数
  const daysSinceOrigin = Math.max(
    0,
    Math.floor((todayTime - originTime) / (1000 * 60 * 60 * 24)),
  )

  let finalDays = diffDays
  let prefix = ''
  if (item.countMode === 'countup') {
    finalDays = daysSinceOrigin
    prefix = item.category === 'love' ? '已相爱' : '已记录'
  } else if (item.countMode === 'countdown') {
    prefix = isToday ? '就是今天' : isPassed ? '已过去' : '还有'
  } else {
    // auto
    if (item.category === 'love') {
      finalDays = daysSinceOrigin
      prefix = '已相伴'
    } else {
      prefix = isToday ? '就是今天' : isPassed ? '已过去' : '还有'
    }
  }

  // 里程碑推算 (尤其是恋爱与重要纪念日)
  const nextMilestones: MilestoneItem[] = []
  if (item.category === 'love' || item.countMode === 'countup') {
    const targets = [100, 200, 365, 520, 1000, 1314, 2000, 3650]
    targets.forEach((tgt) => {
      const milestoneDate = new Date(originTime + tgt * 24 * 60 * 60 * 1000)
      const daysDiff = Math.ceil(
        (milestoneDate.getTime() - todayTime) / (1000 * 60 * 60 * 24),
      )
      let label = `${tgt} 天`
      if (tgt === 365) label = '1 周年'
      if (tgt === 520) label = '520 告白日'
      if (tgt === 1314) label = '1314 一生一世'
      if (tgt === 3650) label = '10 周年锡婚'

      nextMilestones.push({
        label,
        daysTarget: tgt,
        targetDateStr: formatDateYMD(milestoneDate),
        daysDiff,
        isAchieved: daysDiff <= 0,
      })
    })
  }

  // 计算备考或周期进度百分比 (0-100)
  let progressPercent = 0
  if (item.category === 'exam' || item.countMode === 'countdown') {
    // 假定备考周期为 100 天或计算 100 - remaining
    if (diffDays > 0) {
      progressPercent = Math.min(
        100,
        Math.max(0, Math.round(((100 - Math.min(diffDays, 100)) / 100) * 100)),
      )
    } else {
      progressPercent = 100
    }
  } else {
    // 恋爱模式按周年的进度 (1年 365 天进度)
    const yearProgress = (daysSinceOrigin % 365) / 365
    progressPercent = Math.round(yearProgress * 100)
  }

  const categoryLabels: Record<CutdownCategory, string> = {
    love: '恋爱天数',
    exam: '考试倒计时',
    special: '特殊纪念日',
    custom: '自定义',
  }

  return {
    diffDays: finalDays,
    isPassed,
    isToday,
    prefix,
    unit: '天',
    formattedTargetDate: formatFriendlyDate(item.targetDate),
    actualTargetDateStr: formatDateYMD(actualTargetDate),
    progressPercent,
    nextMilestones,
    categoryLabel: categoryLabels[item.category] || '纪念日',
  }
}

export function useCutdownEngine(widgetId?: string) {
  // 持久化存储事件列表与设置
  const items = useWidgetStorage<CutdownItem[]>(
    'itab-cutdown-items',
    DEFAULT_CUTDOWN_ITEMS,
    {
      widgetId,
      debounce: 300,
    },
  )

  const settings = useWidgetStorage<CutdownSettings>(
    'itab-cutdown-settings',
    {
      activeId: 'seed-love-1',
      cardStyle: 'glass',
    },
    {
      widgetId,
      debounce: 300,
    },
  )

  // 确保 items 不为空
  if (!items.value || items.value.length === 0) {
    items.value = [...DEFAULT_CUTDOWN_ITEMS]
  }

  // 当前主卡片展示的项
  const activeItem = computed<CutdownItem>(() => {
    if (settings.value.activeId) {
      const found = items.value.find((i) => i.id === settings.value.activeId)
      if (found) return found
    }
    const pinned = items.value.find((i) => i.isPinned)
    if (pinned) return pinned
    return items.value[0] || DEFAULT_CUTDOWN_ITEMS[0]!
  })

  // 计算当前活动项的数据
  const activeStats = computed<CutdownCalculated>(() => {
    return calculateCutdownStats(activeItem.value)
  })

  // 添加新项
  function addItem(itemData: Omit<CutdownItem, 'id' | 'createdAt'>) {
    const newItem: CutdownItem = {
      ...itemData,
      id: `cutdown_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    }
    items.value.unshift(newItem)
    // 自动切换为当前展示
    settings.value.activeId = newItem.id
    return newItem
  }

  // 更新项
  function updateItem(id: string, partial: Partial<CutdownItem>) {
    const idx = items.value.findIndex((item) => item.id === id)
    if (idx !== -1) {
      items.value[idx] = { ...items.value[idx]!, ...partial }
    }
  }

  // 删除项
  function removeItem(id: string) {
    items.value = items.value.filter((item) => item.id !== id)
    if (settings.value.activeId === id) {
      settings.value.activeId = items.value[0]?.id || ''
    }
  }

  // 设为当前展示项
  function setActiveItem(id: string) {
    if (items.value.some((i) => i.id === id)) {
      settings.value.activeId = id
    }
  }

  // 切换下一个项 (可在磁贴快速轮播)
  function switchNextItem() {
    if (items.value.length <= 1) return
    const currentIndex = items.value.findIndex(
      (i) => i.id === activeItem.value.id,
    )
    const nextIndex = (currentIndex + 1) % items.value.length
    settings.value.activeId = items.value[nextIndex]!.id
  }

  // 切换上一个项
  function switchPrevItem() {
    if (items.value.length <= 1) return
    const currentIndex = items.value.findIndex(
      (i) => i.id === activeItem.value.id,
    )
    const prevIndex =
      (currentIndex - 1 + items.value.length) % items.value.length
    settings.value.activeId = items.value[prevIndex]!.id
  }

  // 重置回初始预设数据
  function resetToDefaults() {
    items.value = JSON.parse(JSON.stringify(DEFAULT_CUTDOWN_ITEMS))
    settings.value.activeId = DEFAULT_CUTDOWN_ITEMS[0]!.id
  }

  return {
    items,
    settings,
    activeItem,
    activeStats,
    count: computed(() => items.value.length),
    addItem,
    updateItem,
    removeItem,
    setActiveItem,
    switchNextItem,
    switchPrevItem,
    resetToDefaults,
    calculateCutdownStats,
  }
}
