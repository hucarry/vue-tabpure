import type { CountdownSettings, PresetTemplate, BgImageOption, FontFamilyOption } from '../types'

export const defaultSettings: CountdownSettings = {
  title: '纪念日',
  eventName: '你在世界已经',
  targetDate: '1997-10-01',
  repeat: 'none',
  fontColor: '#000000',
  backgroundType: 'color',
  backgroundColor: '#f2ebd9',
  backgroundImage: '',
  fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
  themeType: 'memorial',
}

export const templates: PresetTemplate[] = [
  {
    name: '纪念日',
    label: '纪念日',
    settings: {
      title: '纪念日',
      eventName: '你在世界已经',
      targetDate: '1997-10-01',
      repeat: 'none',
      fontColor: '#51675f',
      backgroundType: 'color',
      backgroundColor: '#f2ebd9',
      backgroundImage: '',
      fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
      themeType: 'memorial',
    },
  },
  {
    name: '倒数日',
    label: '倒数日',
    settings: {
      title: '倒数日',
      eventName: '发工资还有',
      targetDate: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-25`,
      repeat: 'monthly',
      fontColor: '#1d4ed8',
      backgroundType: 'color',
      backgroundColor: '#ffffff',
      backgroundImage: '',
      fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
      themeType: 'countdown',
    },
  },
  {
    name: '恋爱日期',
    label: '恋爱日期',
    settings: {
      title: '恋爱日期',
      eventName: '和她❤️恋爱已经',
      targetDate: '2021-02-28',
      repeat: 'none',
      fontColor: '#ef4444',
      backgroundType: 'color',
      backgroundColor: '#fff5f5',
      backgroundImage: '',
      fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
      themeType: 'love',
    },
  },
  {
    name: '考试备考',
    label: '考试备考',
    settings: {
      title: '考试备考',
      eventName: '距离研究生考试还有',
      targetDate: `${new Date().getFullYear()}-12-21`,
      repeat: 'none',
      fontColor: '#ffffff',
      backgroundType: 'image',
      backgroundColor: '#ffffff',
      backgroundImage: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
      themeType: 'countdown',
    },
  },
  {
    name: '下一个假期',
    label: '下一个假期',
    settings: {
      title: '下一个假期',
      eventName: '距离国庆节放假还有',
      targetDate: `${new Date().getFullYear()}-10-01`,
      repeat: 'none',
      fontColor: '#065f46',
      backgroundType: 'color',
      backgroundColor: '#e6f4ea',
      backgroundImage: '',
      fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
      themeType: 'countdown',
    },
  },
  {
    name: '新年倒计时',
    label: '新年倒计时',
    settings: {
      title: '新年倒计时',
      eventName: '距离元旦跨年还有',
      targetDate: `${new Date().getFullYear() + 1}-01-01`,
      repeat: 'none',
      fontColor: '#fef08a',
      backgroundType: 'image',
      backgroundColor: '#ffffff',
      backgroundImage: 'linear-gradient(135deg, #b91c1c 0%, #7f1d1d 100%)',
      fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
      themeType: 'countdown',
    },
  },
]

export const fontColors = [
  '#ffffff',
  '#000000',
  '#3b82f6',
  '#f43f5e',
  '#06b6d4',
  '#a78bfa',
  '#ec4899',
  '#fef08a',
  '#d97706',
  '#22c55e',
]

export const bgColors = [
  '#ffffff',
  '#facc15',
  '#ef4444',
  '#451a03',
  '#22c55e',
  '#1d4ed8',
  '#f2ebd9',
  '#f3f4f6',
  '#111827',
  '#b91c1c',
  '#0284c7',
  '#0d9488',
  '#14b8a6',
]

export const bgImages: BgImageOption[] = [
  { name: '晨曦', value: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)' },
  { name: '幽蓝', value: 'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)' },
  { name: '麦田', value: 'linear-gradient(120deg, #fdfbf7 0%, #e1dec9 100%)' },
  { name: '夕阳', value: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)' },
  { name: '幻境', value: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)' },
  { name: '极光', value: 'linear-gradient(to top, #9890e3 0%, #b1f2ff 100%)' },
]

export const fontFamilies: FontFamilyOption[] = [
  { name: '鸿蒙字体', value: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif" },
  { name: '系统默认', value: 'system-ui, sans-serif' },
  { name: '优雅仿宋', value: 'FangSong, STFangsong, serif' },
  { name: '硬朗黑体', value: '"SimHei", "STHeiti", sans-serif' },
  { name: '古雅宋体', value: '"SimSun", "STSong", serif' },
  { name: '华文行楷', value: '"STXingkai", cursive' },
]

export const commonEvents = [
  '生日',
  '放假',
  '发工资',
  '新年',
  '结婚纪念日',
  '相识纪念日',
  '高考',
  '立冬',
  '中秋节',
]
