import type { CutdownCategory, IllustrationType, ThemeType } from './types'
export const PRESET_TEMPLATES: Array<{
  title: string
  category: CutdownCategory
  countMode: 'countdown' | 'countup' | 'auto'
  repeat: 'none' | 'yearly' | 'monthly' | 'weekly'
  theme: ThemeType
  illustration: IllustrationType
  notes: string
  annualAnchor?: string
  lunar?: boolean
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
    category: 'birthday',
    countMode: 'countdown',
    repeat: 'yearly',
    theme: 'amber',
    illustration: 'special-cake',
    notes: '又长大一岁，要更加快乐从容 🎂',
    dateOffsetDays: 45,
  },
  {
    title: 'TA 的生日',
    category: 'birthday',
    countMode: 'countdown',
    repeat: 'yearly',
    theme: 'rose',
    illustration: 'special-gift',
    notes: '准备好最暖心的礼物与拥抱 🎁',
    dateOffsetDays: 90,
  },
  {
    title: '新年元旦跨年',
    annualAnchor: '2000-01-01',
    category: 'holiday',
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
  {
    title: '春节',
    annualAnchor: '2000-02-05',
    lunar: true,
    category: 'holiday',
    countMode: 'countdown',
    repeat: 'yearly',
    theme: 'rose',
    illustration: 'special-star',
    notes: '新岁安康，万事顺遂。',
    dateOffsetDays: 120,
  },
  {
    title: '每周提醒',
    category: 'custom',
    countMode: 'countdown',
    repeat: 'weekly',
    theme: 'blue',
    illustration: 'custom-calendar',
    notes: '',
    dateOffsetDays: 7,
  },
]

export const illustrationOptions: {
  category: CutdownCategory
  items: { id: IllustrationType; label: string }[]
}[] = [
  {
    category: 'love',
    items: [
      { id: 'love-heart', label: '双心相印' },
      { id: 'love-couple', label: '牵手漫步' },
      { id: 'love-bouquet', label: '浪漫花束' },
      { id: 'love-ring', label: '誓言钻戒' },
    ],
  },
  {
    category: 'exam',
    items: [
      { id: 'exam-study', label: '挑灯夜读' },
      { id: 'exam-grad', label: '学士帽' },
      { id: 'exam-rocket', label: '一飞冲天' },
      { id: 'exam-target', label: '满分靶心' },
    ],
  },
  {
    category: 'special',
    items: [
      { id: 'special-cake', label: '生日蛋糕' },
      { id: 'special-gift', label: '惊喜礼盒' },
      { id: 'special-balloon', label: '欢庆气球' },
      { id: 'special-star', label: '荣耀金星' },
    ],
  },
  {
    category: 'custom',
    items: [
      { id: 'custom-hourglass', label: '流光沙漏' },
      { id: 'custom-compass', label: '人生罗盘' },
      { id: 'custom-calendar', label: '日历翻页' },
    ],
  },
]

// 主题颜色选项
export const themeOptions: { id: ThemeType; label: string; bg: string }[] = [
  { id: 'rose', label: '浪漫玫瑰粉', bg: 'linear-gradient(135deg, #ff758c 0%, #ff4b2b 100%)' },
  { id: 'sunset', label: '落日暖橘', bg: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)' },
  { id: 'blue', label: '深邃智慧蓝', bg: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)' },
  { id: 'cyan', label: '青空天蓝', bg: 'linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)' },
  { id: 'emerald', label: '青葱成长绿', bg: 'linear-gradient(135deg, #10b981 0%, #047857 100%)' },
  { id: 'purple', label: '梦幻极光紫', bg: 'linear-gradient(135deg, #a855f7 0%, #6b21a8 100%)' },
  { id: 'amber', label: '璀璨暖金', bg: 'linear-gradient(135deg, #facc15 0%, #d97706 100%)' },
  { id: 'dark', label: '极简暗夜', bg: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)' },
]
