export interface QuickTool {
  id: string
  name: string
  icon: string
  category?: string
  color?: string
  gradient?: string
}

export const quickToolsPage0: QuickTool[] = [
  {
    id: 'calculator',
    name: '计算器',
    icon: 'calculate',
    color: '#38bdf8',
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)',
  },
  {
    id: 'loan',
    name: '住房贷款',
    icon: 'percent',
    color: '#fbbf24',
    gradient: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)',
  },
  {
    id: 'tax',
    name: '个人所得税',
    icon: 'person',
    color: '#34d399',
    gradient: 'linear-gradient(135deg, #34d399 0%, #059669 100%)',
  },
  {
    id: 'length',
    name: '长度单位',
    icon: 'straighten',
    color: '#a78bfa',
    gradient: 'linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)',
  },
]

export const quickToolsPage1: QuickTool[] = [
  {
    id: 'exchange',
    name: '货币汇率',
    icon: 'currency_exchange',
    color: '#f472b6',
    gradient: 'linear-gradient(135deg, #f472b6 0%, #db2777 100%)',
  },
  {
    id: 'relative',
    name: '亲戚称呼',
    icon: 'family_restroom',
    color: '#fb923c',
    gradient: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
  },
  {
    id: 'uppercase',
    name: '大写金额',
    icon: 'format_size',
    color: '#2dd4bf',
    gradient: 'linear-gradient(135deg, #2dd4bf 0%, #0d9488 100%)',
  },
  {
    id: 'bmi',
    name: 'BMI健康',
    icon: 'monitor_weight',
    color: '#818cf8',
    gradient: 'linear-gradient(135deg, #818cf8 0%, #4f46e5 100%)',
  },
]

export const allToolsList: QuickTool[] = [
  { id: 'calculator', name: '计算器', icon: 'calculate', category: '常用工具' },
  { id: 'loan', name: '住房贷款', icon: 'percent', category: '金融计算' },
  { id: 'tax', name: '个人所得税', icon: 'person', category: '金融计算' },
  { id: 'length', name: '长度单位', icon: 'straighten', category: '单位转换' },
  { id: 'relative', name: '亲戚称呼', icon: 'family_restroom', category: '常用工具' },
  { id: 'exchange', name: '货币汇率', icon: 'currency_exchange', category: '金融计算' },
  { id: 'uppercase', name: '大写金额', icon: 'format_size', category: '常用工具' },
  { id: 'bmi', name: 'BMI计算', icon: 'monitor_weight', category: '常用工具' },
  { id: 'date', name: '日期计算', icon: 'calendar_month', category: '常用工具' },
  { id: 'time', name: '时间转换', icon: 'schedule', category: '单位转换' },
  { id: 'mass', name: '质量单位', icon: 'scale', category: '单位转换' },
  { id: 'angle', name: '角度转换', icon: 'join_inner', category: '单位转换' },
  { id: 'base', name: '进制转换', icon: 'tag', category: '常用工具' },
  { id: 'area', name: '面积转换', icon: 'layers', category: '单位转换' },
  { id: 'volume', name: '体积转换', icon: 'volume_up', category: '单位转换' },
  { id: 'temp', name: '温度转换', icon: 'thermostat', category: '单位转换' },
  { id: 'speed', name: '速度转换', icon: 'speed', category: '单位转换' },
  { id: 'power', name: '功率转换', icon: 'bolt', category: '单位转换' },
  { id: 'pressure', name: '压强转换', icon: 'compress', category: '单位转换' },
  { id: 'force', name: '力转换', icon: 'fitness_center', category: '单位转换' },
  { id: 'thermal', name: '热能转换', icon: 'mode_heat', category: '单位转换' },
]

export function numberToChinese(numStr: string | number): string {
  const num = parseFloat(String(numStr))
  if (isNaN(num) || num === 0) return '零元整'

  const fraction = ['角', '分'] as const
  const digit = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'] as const
  const unit = [
    ['元', '万', '亿'],
    ['', '拾', '佰', '仟'],
  ] as const

  const head = num < 0 ? '欠' : ''
  let absoluteVal = Math.abs(num)

  let s = ''
  const fractionDigits = Math.round((absoluteVal - Math.floor(absoluteVal)) * 100)
  const jiao = Math.floor(fractionDigits / 10)
  const fen = fractionDigits % 10
  if (jiao > 0 || fen > 0) {
    if (jiao > 0) s += (digit[jiao] ?? '') + (fraction[0] ?? '')
    if (fen > 0) s += (digit[fen] ?? '') + (fraction[1] ?? '')
  }

  absoluteVal = Math.floor(absoluteVal)
  for (let i = 0; i < unit[0].length && absoluteVal > 0; i++) {
    let p = ''
    for (let j = 0; j < unit[1].length && absoluteVal > 0; j++) {
      p = (digit[absoluteVal % 10] ?? '') + (unit[1][j] ?? '') + p
      absoluteVal = Math.floor(absoluteVal / 10)
    }
    s = p.replace(/(零.)*零$/, '').replace(/^$/, '零') + (unit[0][i] ?? '') + s
  }

  return (
    head +
    s
      .replace(/(零.)*零元/, '元')
      .replace(/(零.)+/g, '零')
      .replace(/^整$/, '零元整') +
    (fractionDigits === 0 ? '整' : '')
  )
}

export interface BmiResult {
  val: string
  status: string
  color: string
}

export function calculateBmi(heightCm: number, weightKg: number): BmiResult {
  const h = heightCm / 100
  const w = weightKg
  if (h <= 0 || w <= 0) return { val: '--', status: '--', color: '' }

  const bmiVal = w / (h * h)
  let status = '正常'
  let color = '#10b981'
  if (bmiVal < 18.5) {
    status = '偏瘦'
    color = '#38bdf8'
  } else if (bmiVal < 24) {
    status = '正常'
    color = '#10b981'
  } else if (bmiVal < 28) {
    status = '超重'
    color = '#f59e0b'
  } else {
    status = '肥胖'
    color = '#ef4444'
  }

  return {
    val: bmiVal.toFixed(1),
    status,
    color,
  }
}

export function calculateDateResult(
  mode: 'interval' | 'offset',
  start: string,
  end: string,
  offsetDays: number,
): string {
  if (!start) return ''
  if (mode === 'interval') {
    if (!end) return ''
    const d1 = new Date(start)
    const d2 = new Date(end)
    const diffTime = Math.abs(d2.getTime() - d1.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return `相差 ${diffDays} 天`
  } else {
    const d1 = new Date(start)
    d1.setDate(d1.getDate() + (offsetDays || 0))
    return `结果日期: ${d1.getFullYear()}-${String(d1.getMonth() + 1).padStart(2, '0')}-${String(d1.getDate()).padStart(2, '0')}`
  }
}

export function convertTemperature(tempInput: number, tempType: 'c' | 'f' | 'k') {
  let c = tempInput
  if (tempType === 'f') c = (tempInput - 32) / 1.8
  if (tempType === 'k') c = tempInput - 273.15

  return [
    { name: '摄氏度 (°C)', value: c.toFixed(2) },
    { name: '华氏度 (°F)', value: (c * 1.8 + 32).toFixed(2) },
    { name: '开氏度 (K)', value: (c + 273.15).toFixed(2) },
  ]
}

export function convertBase(baseInput: string, baseInputType: 'dec' | 'bin' | 'oct' | 'hex') {
  let dec = 0
  try {
    if (baseInputType === 'bin') dec = parseInt(baseInput, 2)
    else if (baseInputType === 'oct') dec = parseInt(baseInput, 8)
    else if (baseInputType === 'hex') dec = parseInt(baseInput, 16)
    else dec = parseInt(baseInput, 10)
  } catch {
    dec = NaN
  }

  if (isNaN(dec)) {
    return [
      { name: '二进制 (Bin)', value: '无效输入' },
      { name: '八进制 (Oct)', value: '无效输入' },
      { name: '十进制 (Dec)', value: '无效输入' },
      { name: '十六进制 (Hex)', value: '无效输入' },
    ]
  }

  return [
    { name: '二进制 (Bin)', value: dec.toString(2) },
    { name: '八进制 (Oct)', value: dec.toString(8) },
    { name: '十进制 (Dec)', value: dec.toString(10) },
    { name: '十六进制 (Hex)', value: dec.toString(16).toUpperCase() },
  ]
}
