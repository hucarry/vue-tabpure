<script setup lang="ts">
import { ref, computed } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

// Modal and state management
const showDetailPanel = ref(false)
const activeTab = ref('calculator')
const searchQuery = ref('')
const pageIndex = ref(0) // For 2x2 layout page switching

// Quick tool definitions
interface QuickTool {
  id: string
  name: string
  icon: string
}

const quickToolsPage0: QuickTool[] = [
  { id: 'calculator', name: '计算器', icon: 'calculate' },
  { id: 'loan', name: '住房贷款', icon: 'percent' },
  { id: 'tax', name: '个人所得税', icon: 'person' },
  { id: 'length', name: '长度单位', icon: 'straighten' },
]

const quickToolsPage1: QuickTool[] = [
  { id: 'relative', name: '亲戚称呼', icon: 'family_restroom' },
  { id: 'exchange', name: '货币汇率', icon: 'currency_exchange' },
  { id: 'uppercase', name: '大写金额', icon: 'format_size' },
  { id: 'bmi', name: 'BMI计算', icon: 'monitor_weight' },
]

const allToolsList = [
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

// Filtered tools list for sidebar
const filteredTools = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return allToolsList
  return allToolsList.filter((t) => t.name.toLowerCase().includes(query))
})

// Navigation & Trigger Detail Panel
function openTool(toolId: string) {
  activeTab.value = toolId
  showDetailPanel.value = true
}

function handleDblClick() {
  showDetailPanel.value = true
}

function closeDetailPanel() {
  showDetailPanel.value = false
}

// ----------------------------------------------------
// Tool 1: 计算器 (Calculator) Logic
// ----------------------------------------------------
const calcExpression = ref('')
const calcResult = ref('0')

function handleCalcInput(char: string) {
  if (calcResult.value === '错误') {
    calcExpression.value = ''
    calcResult.value = '0'
  }

  if (char === 'AC') {
    calcExpression.value = ''
    calcResult.value = '0'
  } else if (char === 'DEL') {
    calcExpression.value = calcExpression.value.slice(0, -1)
  } else if (char === '=') {
    try {
      // Evaluate basic arithmetic expression safely
      let sanitized = calcExpression.value
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/%/g, '/100')

      if (!sanitized.trim()) return

      // Simple safe evaluation function via Function constructor
      const res = new Function(`return (${sanitized})`)()
      if (res === null || res === undefined || isNaN(res)) {
        calcResult.value = '错误'
      } else {
        calcResult.value = Number(res.toFixed(8)).toString()
      }
    } catch (e) {
      calcResult.value = '错误'
    }
  } else if (char === '大写') {
    // Convert current result to financial Chinese uppercase
    activeTab.value = 'uppercase'
    uppercaseInput.value = calcResult.value
  } else {
    // Append characters
    calcExpression.value += char
  }
}

// ----------------------------------------------------
// Tool 2: 住房贷款 (Housing Loan) Logic
// ----------------------------------------------------
const loanType = ref<'principal_interest' | 'principal'>('principal_interest') // 等额本息 vs 等额本金
const loanAmount = ref(100) // 万元
const loanTermYears = ref(30) // 年限
const loanRate = ref(4.2) // 商贷利率%

const loanResult = computed(() => {
  const principalVal = loanAmount.value * 10000
  const months = loanTermYears.value * 12
  const monthlyRate = loanRate.value / 100 / 12

  if (principalVal <= 0 || months <= 0) {
    return { monthlyPay: '0', totalInterest: '0', totalRepay: '0', detailList: [] }
  }

  if (loanType.value === 'principal_interest') {
    // 等额本息
    // 月供 = [贷款本金 × 月利率 × (1 + 月利率)^还款月数] ÷ [(1 + 月利率)^还款月数 - 1]
    const rateFactor = Math.pow(1 + monthlyRate, months)
    const monthlyPayVal = (principalVal * monthlyRate * rateFactor) / (rateFactor - 1)
    const totalRepayVal = monthlyPayVal * months
    const totalInterestVal = totalRepayVal - principalVal

    return {
      monthlyPay: monthlyPayVal.toFixed(2),
      totalInterest: totalInterestVal.toFixed(2),
      totalRepay: totalRepayVal.toFixed(2),
      type: '等额本息',
    }
  } else {
    // 等额本金
    // 每月月供 = (贷款本金 ÷ 还款月数) + (贷款本金 - 已归还本金累计额) × 月利率
    const monthlyPrincipal = principalVal / months
    let totalInterestVal = 0
    const firstMonthPay = monthlyPrincipal + principalVal * monthlyRate
    const lastMonthPay =
      monthlyPrincipal + (principalVal - (months - 1) * monthlyPrincipal) * monthlyRate

    for (let i = 0; i < months; i++) {
      const interest = (principalVal - i * monthlyPrincipal) * monthlyRate
      totalInterestVal += interest
    }
    const totalRepayVal = principalVal + totalInterestVal

    return {
      monthlyPay: `${firstMonthPay.toFixed(2)} ... ${lastMonthPay.toFixed(2)}`,
      totalInterest: totalInterestVal.toFixed(2),
      totalRepay: totalRepayVal.toFixed(2),
      type: '等额本金',
    }
  }
})

// ----------------------------------------------------
// Tool 3: 个人所得税 (Tax) Logic
// ----------------------------------------------------
const taxIncome = ref(15000) // 税前月薪
const taxThreshold = ref(5000) // 起征点
const taxInsurance = ref(2000) // 五险一金/专项扣除
const taxSpecialDeductions = ref(1500) // 专项附加扣除

const taxResult = computed(() => {
  const taxable =
    taxIncome.value - taxThreshold.value - taxInsurance.value - taxSpecialDeductions.value
  if (taxable <= 0) {
    return {
      taxPaid: '0.00',
      afterTax: (taxIncome.value - taxInsurance.value).toFixed(2),
      rate: '0%',
    }
  }

  // Monthly progressive tax rates
  let rate = 0
  let deduction = 0
  if (taxable <= 3000) {
    rate = 0.03
    deduction = 0
  } else if (taxable <= 12000) {
    rate = 0.1
    deduction = 210
  } else if (taxable <= 25000) {
    rate = 0.2
    deduction = 1410
  } else if (taxable <= 35000) {
    rate = 0.25
    deduction = 2660
  } else if (taxable <= 55000) {
    rate = 0.3
    deduction = 4410
  } else if (taxable <= 80000) {
    rate = 0.35
    deduction = 7160
  } else {
    rate = 0.45
    deduction = 15160
  }

  const taxPaidVal = taxable * rate - deduction
  const afterTaxVal = taxIncome.value - taxInsurance.value - taxPaidVal

  return {
    taxPaid: taxPaidVal.toFixed(2),
    afterTax: afterTaxVal.toFixed(2),
    rate: `${rate * 100}%`,
  }
})

// ----------------------------------------------------
// Tool 4: 亲戚称呼 (Relative) Logic
// ----------------------------------------------------
const relativeExpression = ref('我')
const relativeResult = ref('自己')

// Tiny map of common relations
const relativeMap: Record<string, string> = {
  我: '自己',
  我的爸爸: '爸爸',
  我的妈妈: '妈妈',
  我的哥哥: '哥哥',
  我的弟弟: '弟弟',
  我的姐姐: '姐姐',
  我的妹妹: '妹妹',
  我的老公: '老公',
  我的老婆: '老婆',
  我的儿子: '儿子',
  我的女儿: '女儿',
  我的爸爸的爸爸: '爷爷',
  我的爸爸的妈妈: '奶奶',
  我的爸爸的哥哥: '伯父',
  我的爸爸的弟弟: '叔叔',
  我的爸爸的姐姐: '姑姑',
  我的爸爸的妹妹: '姑姑',
  我的妈妈的爸爸: '外公',
  我的妈妈的妈妈: '外婆',
  我的妈妈的哥哥: '舅舅',
  我的妈妈的弟弟: '舅舅',
  我的妈妈的姐姐: '姨妈',
  我的妈妈的妹妹: '姨妈',
  我的老公的爸爸: '公公',
  我的老公的妈妈: '婆婆',
  我的老婆的爸爸: '岳父',
  我的老婆的妈妈: '岳母',
  我的儿子的儿子: '孙子',
  我的儿子的女儿: '孙女',
  我的女儿的儿子: '外孙',
  我的女儿的女儿: '外孙女',
  我的爸爸的爸爸的爸爸: '太爷爷',
  我的爸爸的爸爸的妈妈: '太奶奶',
  我的爸爸的爸爸的姐姐: '姑奶奶',
  我的爸爸的爸爸的妹妹: '姑奶奶',
}

function handleRelativeInput(relation: string) {
  if (relation === 'AC') {
    relativeExpression.value = '我'
    relativeResult.value = '自己'
  } else if (relation === 'DEL') {
    const parts = relativeExpression.value.split('的')
    if (parts.length > 1) {
      parts.pop()
      relativeExpression.value = parts.join('的')
    } else {
      relativeExpression.value = '我'
    }
    relativeResult.value = relativeMap[relativeExpression.value] || '关系太遥远，理不清了'
  } else if (relation === '=') {
    relativeResult.value = relativeMap[relativeExpression.value] || '关系太遥远，理不清了'
  } else {
    // Append connection
    if (relativeExpression.value === '我') {
      relativeExpression.value = `我的${relation}`
    } else {
      relativeExpression.value += `的${relation}`
    }
    relativeResult.value = relativeMap[relativeExpression.value] || '关系太遥远，理不清了'
  }
}

// ----------------------------------------------------
// Tool 5: 货币汇率 (Exchange Rate) Logic
// ----------------------------------------------------
const exchangeFrom = ref('USD')
const exchangeTo = ref('CNY')
const exchangeAmount = ref(100)

const currencyRates: Record<string, number> = {
  CNY: 1.0,
  USD: 7.24,
  EUR: 7.85,
  JPY: 0.046,
  GBP: 9.2,
  HKD: 0.93,
}

const exchangeResult = computed(() => {
  const fromRate = currencyRates[exchangeFrom.value] || 1
  const toRate = currencyRates[exchangeTo.value] || 1
  if (fromRate <= 0 || toRate <= 0) return '0.00'
  const cnyVal = exchangeAmount.value * fromRate
  return (cnyVal / toRate).toFixed(2)
})

// ----------------------------------------------------
// Tool 6: 大写金额 (Financial Uppercase) Logic
// ----------------------------------------------------
const uppercaseInput = ref('12345.67')
const uppercaseOutput = computed(() => numberToChinese(uppercaseInput.value))

function numberToChinese(numStr: string | number): string {
  const num = parseFloat(String(numStr))
  if (isNaN(num)) return '零元整'
  if (num === 0) return '零元整'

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

// ----------------------------------------------------
// Tool 7: BMI计算 (BMI) Logic
// ----------------------------------------------------
const bmiHeight = ref(175) // cm
const bmiWeight = ref(70) // kg

const bmiResult = computed(() => {
  const h = bmiHeight.value / 100
  const w = bmiWeight.value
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
})

// ----------------------------------------------------
// Tool 8: 日期计算 (Date) Logic
// ----------------------------------------------------
const dateCalcMode = ref<'interval' | 'offset'>('interval')
const dateStart = ref(new Date().toISOString().split('T')[0] || '')
const dateEnd = ref(new Date().toISOString().split('T')[0] || '')
const dateOffsetDays = ref(100)

const dateResult = computed(() => {
  if (dateCalcMode.value === 'interval') {
    const d1 = new Date(dateStart.value)
    const d2 = new Date(dateEnd.value)
    const diffTime = Math.abs(d2.getTime() - d1.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return `相差 ${diffDays} 天`
  } else {
    const d1 = new Date(dateStart.value)
    d1.setDate(d1.getDate() + dateOffsetDays.value)
    return `结果日期: ${d1.getFullYear()}-${String(d1.getMonth() + 1).padStart(2, '0')}-${String(d1.getDate()).padStart(2, '0')}`
  }
})

// ----------------------------------------------------
// Generic Unit Conversion Engine (Length, Mass, Area, etc.)
// ----------------------------------------------------
const conversionInput = ref(1)
const activeLengthUnit = ref('m')
const activeMassUnit = ref('kg')
const activeAreaUnit = ref('sq_m')
const activeVolumeUnit = ref('l')
const activeTimeUnit = ref('s')
const activeSpeedUnit = ref('m_s')
const activePowerUnit = ref('w')
const activePressureUnit = ref('pa')
const activeForceUnit = ref('n')
const activeThermalUnit = ref('j')
const activeAngleUnit = ref('deg')

// Units definitions
const lengthUnits = {
  m: { name: '米 (m)', factor: 1 },
  cm: { name: '厘米 (cm)', factor: 0.01 },
  mm: { name: '毫米 (mm)', factor: 0.001 },
  km: { name: '千米 (km)', factor: 1000 },
  dm: { name: '分米 (dm)', factor: 0.1 },
  li: { name: '里', factor: 500 },
  chi: { name: '尺', factor: 0.3333333 },
  inch: { name: '英寸 (in)', factor: 0.0254 },
  foot: { name: '英尺 (ft)', factor: 0.3048 },
}

const massUnits = {
  kg: { name: '千克 (kg)', factor: 1 },
  g: { name: '克 (g)', factor: 0.001 },
  mg: { name: '毫克 (mg)', factor: 0.000001 },
  ton: { name: '吨 (t)', factor: 1000 },
  jin: { name: '斤', factor: 0.5 },
  liang: { name: '两', factor: 0.05 },
  lb: { name: '磅 (lb)', factor: 0.45359237 },
}

const areaUnits = {
  sq_m: { name: '平方米 (㎡)', factor: 1 },
  sq_cm: { name: '平方厘米 (㎠)', factor: 0.0001 },
  sq_km: { name: '平方千米 (㎢)', factor: 1000000 },
  mu: { name: '亩', factor: 666.6667 },
  ha: { name: '公顷 (ha)', factor: 10000 },
  sq_ft: { name: '平方英尺 (sq ft)', factor: 0.092903 },
}

const volumeUnits = {
  l: { name: '升 (L)', factor: 1 },
  ml: { name: '毫升 (mL)', factor: 0.001 },
  cube_m: { name: '立方米 (m³)', factor: 1000 },
  gal: { name: '加仑 (gal, 美)', factor: 3.7854 },
}

const timeUnits = {
  s: { name: '秒 (s)', factor: 1 },
  ms: { name: '毫秒 (ms)', factor: 0.001 },
  min: { name: '分钟 (min)', factor: 60 },
  h: { name: '小时 (h)', factor: 3600 },
  d: { name: '天 (d)', factor: 86400 },
}

const speedUnits = {
  m_s: { name: '米/秒 (m/s)', factor: 1 },
  km_h: { name: '公里/小时 (km/h)', factor: 0.27778 },
  mph: { name: '英里/小时 (mph)', factor: 0.44704 },
  knot: { name: '节 (knot)', factor: 0.5144 },
}

const powerUnits = {
  w: { name: '瓦特 (W)', factor: 1 },
  kw: { name: '千瓦 (kW)', factor: 1000 },
  mw: { name: '兆瓦 (MW)', factor: 1000000 },
  hp: { name: '马力 (hp)', factor: 735.5 },
}

const pressureUnits = {
  pa: { name: '帕斯卡 (Pa)', factor: 1 },
  kpa: { name: '千帕 (kPa)', factor: 1000 },
  bar: { name: '巴 (bar)', factor: 100000 },
  atm: { name: '标准大气压 (atm)', factor: 101325 },
}

const forceUnits = {
  n: { name: '牛顿 (N)', factor: 1 },
  kn: { name: '千牛 (kN)', factor: 1000 },
  kgf: { name: '千克力 (kgf)', factor: 9.80665 },
}

const thermalUnits = {
  j: { name: '焦耳 (J)', factor: 1 },
  kj: { name: '千焦 (kJ)', factor: 1000 },
  cal: { name: '卡路里 (cal)', factor: 4.184 },
  kcal: { name: '千卡 (kcal)', factor: 4184 },
  kwh: { name: '千瓦时 (kWh, 度)', factor: 3600000 },
}

const angleUnits = {
  deg: { name: '度 (deg)', factor: 1 },
  rad: { name: '弧度 (rad)', factor: 57.2958 },
  grad: { name: '百分度 (grad)', factor: 0.9 },
}

function convertGeneric(
  inputVal: number,
  activeUnit: string,
  unitMap: Record<string, { name: string; factor: number }>,
) {
  const selected = unitMap[activeUnit]
  if (!selected) return []
  const baseVal = inputVal * selected.factor
  return Object.entries(unitMap).map(([key, val]) => ({
    key,
    name: val.name,
    value: (baseVal / val.factor).toFixed(4).replace(/\.?0+$/, ''),
  }))
}

// Temperature conversion
const tempInput = ref(25)
const tempType = ref<'c' | 'f' | 'k'>('c')
const tempResultList = computed(() => {
  let c = tempInput.value
  if (tempType.value === 'f') c = (tempInput.value - 32) / 1.8
  if (tempType.value === 'k') c = tempInput.value - 273.15

  return [
    { name: '摄氏度 (°C)', value: c.toFixed(2) },
    { name: '华氏度 (°F)', value: (c * 1.8 + 32).toFixed(2) },
    { name: '开氏度 (K)', value: (c + 273.15).toFixed(2) },
  ]
})

// Base conversion
const baseInput = ref('10')
const baseInputType = ref<'dec' | 'bin' | 'oct' | 'hex'>('dec')
const baseResultList = computed(() => {
  let dec = 0
  try {
    if (baseInputType.value === 'bin') dec = parseInt(baseInput.value, 2)
    else if (baseInputType.value === 'oct') dec = parseInt(baseInput.value, 8)
    else if (baseInputType.value === 'hex') dec = parseInt(baseInput.value, 16)
    else dec = parseInt(baseInput.value, 10)
  } catch (e) {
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
})
</script>

<template>
  <div class="converter-widget-shell" :class="`converter-widget-shell-${layoutSize}`">
    <!-- 1x1 Minimal Layout -->
    <article
      v-if="layoutSize === '1x1'"
      class="converter-widget converter-widget-1x1"
      @dblclick.stop="handleDblClick"
    >
      <span class="material-symbols-outlined widget-icon-large">calculate</span>
      <span class="widget-name-1x1">换算器</span>
    </article>

    <!-- 1x2 Horizontal Layout -->
    <article
      v-else-if="layoutSize === '1x2'"
      class="converter-widget converter-widget-1x2"
      @dblclick.stop="handleDblClick"
    >
      <header class="widget-1x2-header">
        <span class="material-symbols-outlined small-head-icon">calculate</span>
        <span>换算器</span>
      </header>
      <div class="grid-body-1x2">
        <button class="converter-shortcut-btn" type="button" @click.stop="openTool('calculator')">
          <span class="material-symbols-outlined text-sky-400">calculate</span>
          <span>计算器</span>
        </button>
        <button class="converter-shortcut-btn" type="button" @click.stop="openTool('length')">
          <span class="material-symbols-outlined text-emerald-400">straighten</span>
          <span>长度</span>
        </button>
      </div>
    </article>

    <!-- 2x1 Vertical Layout -->
    <article
      v-else-if="layoutSize === '2x1'"
      class="converter-widget converter-widget-2x1"
      @dblclick.stop="handleDblClick"
    >
      <header class="widget-2x1-header">换算器</header>
      <div class="grid-body-2x1">
        <button class="converter-shortcut-btn" type="button" @click.stop="openTool('calculator')">
          <span class="material-symbols-outlined text-sky-400">calculate</span>
          <span>计算器</span>
        </button>
        <button class="converter-shortcut-btn" type="button" @click.stop="openTool('length')">
          <span class="material-symbols-outlined text-emerald-400">straighten</span>
          <span>长度单位</span>
        </button>
      </div>
    </article>

    <!-- 2x2 Standard Grid Layout (Default) -->
    <article
      v-else-if="layoutSize === '2x2'"
      class="converter-widget converter-widget-2x2"
      @dblclick.stop="handleDblClick"
    >
      <header class="widget-header-row">
        <button
          class="nav-arrow"
          type="button"
          aria-label="上一页"
          @click.stop="pageIndex = pageIndex === 0 ? 1 : 0"
        >
          <span class="material-symbols-outlined">chevron_left</span>
        </button>
        <h3>换算器</h3>
        <button
          class="nav-arrow"
          type="button"
          aria-label="下一页"
          @click.stop="pageIndex = pageIndex === 0 ? 1 : 0"
        >
          <span class="material-symbols-outlined">chevron_right</span>
        </button>
      </header>

      <!-- Page 1 Grid -->
      <div v-if="pageIndex === 0" class="shortcut-grid">
        <button
          v-for="tool in quickToolsPage0"
          :key="tool.id"
          class="converter-shortcut-btn"
          type="button"
          @click.stop="openTool(tool.id)"
        >
          <span class="material-symbols-outlined icon-color-sky">{{ tool.icon }}</span>
          <span>{{ tool.name }}</span>
        </button>
      </div>

      <!-- Page 2 Grid -->
      <div v-else class="shortcut-grid">
        <button
          v-for="tool in quickToolsPage1"
          :key="tool.id"
          class="converter-shortcut-btn"
          type="button"
          @click.stop="openTool(tool.id)"
        >
          <span class="material-symbols-outlined icon-color-rose">{{ tool.icon }}</span>
          <span>{{ tool.name }}</span>
        </button>
      </div>
    </article>

    <!-- 2x4 Wide Grid Layout -->
    <article v-else class="converter-widget converter-widget-2x4" @dblclick.stop="handleDblClick">
      <div class="layout-2x4-split">
        <!-- Left: Quick tools grid -->
        <div class="left-tools-grid">
          <button
            v-for="tool in [...quickToolsPage0, ...quickToolsPage1]"
            :key="tool.id"
            class="converter-shortcut-btn"
            type="button"
            @click.stop="openTool(tool.id)"
          >
            <span class="material-symbols-outlined icon-color-sky">{{ tool.icon }}</span>
            <span>{{ tool.name }}</span>
          </button>
        </div>
        <!-- Right: Mini Quick Calculator panel -->
        <div class="right-quick-calc">
          <div class="quick-calc-screen">
            <div class="quick-calc-expr">{{ calcExpression || '0' }}</div>
            <div class="quick-calc-val">{{ calcResult }}</div>
          </div>
          <div class="quick-calc-keypad">
            <button type="button" class="btn-ctrl" @click.stop="handleCalcInput('AC')">AC</button>
            <button type="button" class="btn-ctrl" @click.stop="handleCalcInput('DEL')">DEL</button>
            <button type="button" class="btn-op" @click.stop="handleCalcInput('÷')">÷</button>
            <button type="button" class="btn-op" @click.stop="handleCalcInput('×')">×</button>

            <button type="button" class="btn-num" @click.stop="handleCalcInput('7')">7</button>
            <button type="button" class="btn-num" @click.stop="handleCalcInput('8')">8</button>
            <button type="button" class="btn-num" @click.stop="handleCalcInput('9')">9</button>
            <button type="button" class="btn-op" @click.stop="handleCalcInput('-')">-</button>

            <button type="button" class="btn-num" @click.stop="handleCalcInput('4')">4</button>
            <button type="button" class="btn-num" @click.stop="handleCalcInput('5')">5</button>
            <button type="button" class="btn-num" @click.stop="handleCalcInput('6')">6</button>
            <button type="button" class="btn-op" @click.stop="handleCalcInput('+')">+</button>

            <button type="button" class="btn-num" @click.stop="handleCalcInput('1')">1</button>
            <button type="button" class="btn-num" @click.stop="handleCalcInput('2')">2</button>
            <button type="button" class="btn-num" @click.stop="handleCalcInput('3')">3</button>
            <button type="button" class="btn-eq" @click.stop="handleCalcInput('=')">=</button>
          </div>
        </div>
      </div>
    </article>

    <!-- Desktop card label -->
    <span class="converter-widget-label">换算器</span>

    <!-- Detail Tools Modal Panel (Teleport to body to prevent container clipping) -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showDetailPanel" class="converter-modal-overlay" @click.self="closeDetailPanel">
          <div class="converter-modal-container">
            <header class="modal-header">
              <h2>实用转换器工具箱</h2>
              <button class="modal-close-btn" type="button" @click="closeDetailPanel">
                <span class="material-symbols-outlined">close</span>
              </button>
            </header>

            <main class="modal-layout">
              <!-- Left Sidebar: Tools list -->
              <aside class="modal-sidebar">
                <input
                  v-model="searchQuery"
                  class="sidebar-search"
                  type="text"
                  placeholder="搜索实用工具..."
                />

                <div class="sidebar-list">
                  <button
                    v-for="tool in filteredTools"
                    :key="tool.id"
                    class="sidebar-item"
                    :class="{ active: activeTab === tool.id }"
                    type="button"
                    @click="activeTab = tool.id"
                  >
                    <span class="material-symbols-outlined sidebar-item-icon">{{ tool.icon }}</span>
                    <span>{{ tool.name }}</span>
                  </button>
                </div>
              </aside>

              <!-- Right Workspace pane -->
              <section class="modal-workspace">
                <!-- 1. Calculator Workspace -->
                <div v-if="activeTab === 'calculator'" class="pane-content pane-calc">
                  <div class="calc-screen-panel">
                    <div class="calc-expression-val">{{ calcExpression || ' ' }}</div>
                    <div class="calc-result-val">{{ calcResult }}</div>
                  </div>

                  <div class="calc-grid-buttons">
                    <button type="button" class="btn-ctrl" @click="handleCalcInput('(')">(</button>
                    <button type="button" class="btn-ctrl" @click="handleCalcInput(')')">)</button>
                    <button type="button" class="btn-ctrl" @click="handleCalcInput('%')">%</button>
                    <button type="button" class="btn-ctrl btn-clear" @click="handleCalcInput('AC')">
                      AC
                    </button>
                    <button type="button" class="btn-ctrl" @click="handleCalcInput('DEL')">
                      <span class="material-symbols-outlined">backspace</span>
                    </button>

                    <button type="button" class="btn-num" @click="handleCalcInput('7')">7</button>
                    <button type="button" class="btn-num" @click="handleCalcInput('8')">8</button>
                    <button type="button" class="btn-num" @click="handleCalcInput('9')">9</button>
                    <button type="button" class="btn-op" @click="handleCalcInput('+')">+</button>

                    <button type="button" class="btn-num" @click="handleCalcInput('4')">4</button>
                    <button type="button" class="btn-num" @click="handleCalcInput('5')">5</button>
                    <button type="button" class="btn-num" @click="handleCalcInput('6')">6</button>
                    <button type="button" class="btn-op" @click="handleCalcInput('-')">-</button>

                    <button type="button" class="btn-num" @click="handleCalcInput('1')">1</button>
                    <button type="button" class="btn-num" @click="handleCalcInput('2')">2</button>
                    <button type="button" class="btn-num" @click="handleCalcInput('3')">3</button>
                    <button type="button" class="btn-op" @click="handleCalcInput('×')">×</button>

                    <button
                      type="button"
                      class="btn-op btn-font-small"
                      @click="handleCalcInput('大写')"
                    >
                      大写
                    </button>
                    <button type="button" class="btn-num" @click="handleCalcInput('0')">0</button>
                    <button type="button" class="btn-num" @click="handleCalcInput('.')">.</button>
                    <button type="button" class="btn-op" @click="handleCalcInput('÷')">÷</button>

                    <button type="button" class="btn-equal" @click="handleCalcInput('=')">=</button>
                  </div>
                </div>

                <!-- 2. Housing Loan Workspace -->
                <div v-else-if="activeTab === 'loan'" class="pane-content pane-form">
                  <h3>住房贷款计算器</h3>
                  <div class="form-grid">
                    <div class="form-group">
                      <label>贷款方式</label>
                      <div class="btn-group-toggle">
                        <button
                          :class="{ active: loanType === 'principal_interest' }"
                          type="button"
                          @click="loanType = 'principal_interest'"
                        >
                          等额本息 (每月还款固定)
                        </button>
                        <button
                          :class="{ active: loanType === 'principal' }"
                          type="button"
                          @click="loanType = 'principal'"
                        >
                          等额本金 (首月还款最多)
                        </button>
                      </div>
                    </div>

                    <div class="form-group">
                      <label>贷款金额 (万元)</label>
                      <input
                        v-model.number="loanAmount"
                        type="number"
                        min="1"
                        max="9999"
                        class="form-input"
                      />
                    </div>

                    <div class="form-group">
                      <label>贷款年限 (年)</label>
                      <select v-model.number="loanTermYears" class="form-select">
                        <option :value="5">5年 (60期)</option>
                        <option :value="10">10年 (120期)</option>
                        <option :value="15">15年 (180期)</option>
                        <option :value="20">20年 (240期)</option>
                        <option :value="25">25年 (300期)</option>
                        <option :value="30">30年 (360期)</option>
                      </select>
                    </div>

                    <div class="form-group">
                      <label>贷款利率 (%)</label>
                      <input
                        v-model.number="loanRate"
                        type="number"
                        step="0.01"
                        class="form-input"
                      />
                    </div>
                  </div>

                  <div class="result-show-box">
                    <div class="result-item">
                      <span class="res-lbl">月供：</span>
                      <span class="res-val highlight">{{ loanResult.monthlyPay }} 元</span>
                    </div>
                    <div class="result-item">
                      <span class="res-lbl">总还款额：</span>
                      <span class="res-val">{{ loanResult.totalRepay }} 元</span>
                    </div>
                    <div class="result-item">
                      <span class="res-lbl">支付利息：</span>
                      <span class="res-val text-red-500">{{ loanResult.totalInterest }} 元</span>
                    </div>
                  </div>
                </div>

                <!-- 3. Individual Income Tax Workspace -->
                <div v-else-if="activeTab === 'tax'" class="pane-content pane-form">
                  <h3>个人所得税计算器 (2019最新税率)</h3>
                  <div class="form-grid">
                    <div class="form-group">
                      <label>税前月薪 (元)</label>
                      <input v-model.number="taxIncome" type="number" class="form-input" />
                    </div>
                    <div class="form-group">
                      <label>起征点 (元)</label>
                      <input v-model.number="taxThreshold" type="number" class="form-input" />
                    </div>
                    <div class="form-group">
                      <label>五险一金等专项扣除 (元)</label>
                      <input v-model.number="taxInsurance" type="number" class="form-input" />
                    </div>
                    <div class="form-group">
                      <label>专项附加扣除金额 (元)</label>
                      <input
                        v-model.number="taxSpecialDeductions"
                        type="number"
                        class="form-input"
                      />
                    </div>
                  </div>

                  <div class="result-show-box">
                    <div class="result-item">
                      <span class="res-lbl">税后月薪：</span>
                      <span class="res-val highlight">{{ taxResult.afterTax }} 元</span>
                    </div>
                    <div class="result-item">
                      <span class="res-lbl">应纳个人所得税：</span>
                      <span class="res-val text-red-500">{{ taxResult.taxPaid }} 元</span>
                    </div>
                    <div class="result-item">
                      <span class="res-lbl">适用税率：</span>
                      <span class="res-val">{{ taxResult.rate }}</span>
                    </div>
                  </div>
                </div>

                <!-- 4. Length Unit Workspace -->
                <div v-else-if="activeTab === 'length'" class="pane-content pane-unit">
                  <h3>长度单位换算</h3>
                  <div class="unit-input-row">
                    <input v-model.number="conversionInput" type="number" class="form-input" />
                    <select v-model="activeLengthUnit" class="form-select">
                      <option v-for="(v, k) in lengthUnits" :key="k" :value="k">
                        {{ v.name }}
                      </option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div
                      v-for="unit in convertGeneric(conversionInput, activeLengthUnit, lengthUnits)"
                      :key="unit.key"
                      class="unit-card"
                    >
                      <span class="unit-name">{{ unit.name }}</span>
                      <span class="unit-val">{{ unit.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- 5. Relative Title Workspace -->
                <div v-else-if="activeTab === 'relative'" class="pane-content pane-calc">
                  <h3>亲戚关系称呼计算器</h3>
                  <div class="calc-screen-panel">
                    <div class="calc-expression-val">{{ relativeExpression }}</div>
                    <div class="calc-result-val">{{ relativeResult }}</div>
                  </div>
                  <div class="relative-grid-buttons">
                    <button type="button" class="btn-relative" @click="handleRelativeInput('爸爸')">
                      父
                    </button>
                    <button type="button" class="btn-relative" @click="handleRelativeInput('妈妈')">
                      母
                    </button>
                    <button type="button" class="btn-relative" @click="handleRelativeInput('哥哥')">
                      兄
                    </button>
                    <button type="button" class="btn-relative" @click="handleRelativeInput('弟弟')">
                      弟
                    </button>

                    <button type="button" class="btn-relative" @click="handleRelativeInput('姐姐')">
                      姐
                    </button>
                    <button type="button" class="btn-relative" @click="handleRelativeInput('妹妹')">
                      妹
                    </button>
                    <button type="button" class="btn-relative" @click="handleRelativeInput('老公')">
                      夫
                    </button>
                    <button type="button" class="btn-relative" @click="handleRelativeInput('老婆')">
                      妻
                    </button>

                    <button type="button" class="btn-relative" @click="handleRelativeInput('儿子')">
                      子
                    </button>
                    <button type="button" class="btn-relative" @click="handleRelativeInput('女儿')">
                      女
                    </button>
                    <button type="button" class="btn-ctrl" @click="handleRelativeInput('DEL')">
                      DEL
                    </button>
                    <button
                      type="button"
                      class="btn-ctrl btn-clear"
                      @click="handleRelativeInput('AC')"
                    >
                      AC
                    </button>
                  </div>
                </div>

                <!-- 6. Exchange Rate Workspace -->
                <div v-else-if="activeTab === 'exchange'" class="pane-content pane-form">
                  <h3>实时货币汇率 (参考汇率)</h3>
                  <div class="exchange-layout-row">
                    <div class="exchange-col">
                      <label>自</label>
                      <select v-model="exchangeFrom" class="form-select">
                        <option value="USD">美元 (USD)</option>
                        <option value="CNY">人民币 (CNY)</option>
                        <option value="EUR">欧元 (EUR)</option>
                        <option value="JPY">日元 (JPY)</option>
                        <option value="GBP">英镑 (GBP)</option>
                        <option value="HKD">港币 (HKD)</option>
                      </select>
                      <input
                        v-model.number="exchangeAmount"
                        type="number"
                        class="form-input mt-4"
                      />
                    </div>

                    <span class="material-symbols-outlined swap-icon">sync_alt</span>

                    <div class="exchange-col">
                      <label>至</label>
                      <select v-model="exchangeTo" class="form-select">
                        <option value="CNY">人民币 (CNY)</option>
                        <option value="USD">美元 (USD)</option>
                        <option value="EUR">欧元 (EUR)</option>
                        <option value="JPY">日元 (JPY)</option>
                        <option value="GBP">英镑 (GBP)</option>
                        <option value="HKD">港币 (HKD)</option>
                      </select>
                      <div class="exchange-output-value mt-4">{{ exchangeResult }}</div>
                    </div>
                  </div>
                </div>

                <!-- 7. Uppercase Amount Workspace -->
                <div v-else-if="activeTab === 'uppercase'" class="pane-content pane-form">
                  <h3>财务大写金额转换器</h3>
                  <div class="form-group">
                    <label>输入数字金额</label>
                    <input
                      v-model="uppercaseInput"
                      type="text"
                      class="form-input text-lg font-bold"
                    />
                  </div>

                  <div class="result-show-box mt-6">
                    <div class="result-item flex-col items-start gap-2">
                      <span class="res-lbl text-xs">大写金额：</span>
                      <span class="res-val highlight text-xl font-bold tracking-wide">{{
                        uppercaseOutput
                      }}</span>
                    </div>
                  </div>
                </div>

                <!-- 8. BMI Calculator Workspace -->
                <div v-else-if="activeTab === 'bmi'" class="pane-content pane-form">
                  <h3>身体质量指数 (BMI) 计算器</h3>
                  <div class="form-grid">
                    <div class="form-group">
                      <label>身高 (cm)</label>
                      <input v-model.number="bmiHeight" type="number" class="form-input" />
                    </div>
                    <div class="form-group">
                      <label>体重 (kg)</label>
                      <input v-model.number="bmiWeight" type="number" class="form-input" />
                    </div>
                  </div>

                  <div class="result-show-box">
                    <div class="result-item">
                      <span class="res-lbl">BMI指数：</span>
                      <span class="res-val highlight" :style="{ color: bmiResult.color }">{{
                        bmiResult.val
                      }}</span>
                    </div>
                    <div class="result-item">
                      <span class="res-lbl">体型状态：</span>
                      <span class="res-val font-bold" :style="{ color: bmiResult.color }">{{
                        bmiResult.status
                      }}</span>
                    </div>
                  </div>
                </div>

                <!-- 9. Date Calculator Workspace -->
                <div v-else-if="activeTab === 'date'" class="pane-content pane-form">
                  <h3>日期计算器</h3>
                  <div class="form-group">
                    <label>计算模式</label>
                    <div class="btn-group-toggle">
                      <button
                        :class="{ active: dateCalcMode === 'interval' }"
                        type="button"
                        @click="dateCalcMode = 'interval'"
                      >
                        相差天数
                      </button>
                      <button
                        :class="{ active: dateCalcMode === 'offset' }"
                        type="button"
                        @click="dateCalcMode = 'offset'"
                      >
                        日期推算
                      </button>
                    </div>
                  </div>

                  <div class="form-grid mt-4">
                    <div class="form-group">
                      <label>开始日期</label>
                      <input v-model="dateStart" type="date" class="form-input" />
                    </div>
                    <div v-if="dateCalcMode === 'interval'" class="form-group">
                      <label>结束日期</label>
                      <input v-model="dateEnd" type="date" class="form-input" />
                    </div>
                    <div v-else class="form-group">
                      <label>天数偏移 (可为负数)</label>
                      <input v-model.number="dateOffsetDays" type="number" class="form-input" />
                    </div>
                  </div>

                  <div class="result-show-box">
                    <div class="result-item">
                      <span class="res-lbl">计算结果：</span>
                      <span class="res-val highlight">{{ dateResult }}</span>
                    </div>
                  </div>
                </div>

                <!-- 10. Time Converter Workspace -->
                <div v-else-if="activeTab === 'time'" class="pane-content pane-unit">
                  <h3>时间单位转换</h3>
                  <div class="unit-input-row">
                    <input v-model.number="conversionInput" type="number" class="form-input" />
                    <select v-model="activeTimeUnit" class="form-select">
                      <option v-for="(v, k) in timeUnits" :key="k" :value="k">{{ v.name }}</option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div
                      v-for="unit in convertGeneric(conversionInput, activeTimeUnit, timeUnits)"
                      :key="unit.key"
                      class="unit-card"
                    >
                      <span class="unit-name">{{ unit.name }}</span>
                      <span class="unit-val">{{ unit.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- 11. Mass Unit Workspace -->
                <div v-else-if="activeTab === 'mass'" class="pane-content pane-unit">
                  <h3>质量单位换算</h3>
                  <div class="unit-input-row">
                    <input v-model.number="conversionInput" type="number" class="form-input" />
                    <select v-model="activeMassUnit" class="form-select">
                      <option v-for="(v, k) in massUnits" :key="k" :value="k">{{ v.name }}</option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div
                      v-for="unit in convertGeneric(conversionInput, activeMassUnit, massUnits)"
                      :key="unit.key"
                      class="unit-card"
                    >
                      <span class="unit-name">{{ unit.name }}</span>
                      <span class="unit-val">{{ unit.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- 12. Angle Workspace -->
                <div v-else-if="activeTab === 'angle'" class="pane-content pane-unit">
                  <h3>角度单位换算</h3>
                  <div class="unit-input-row">
                    <input v-model.number="conversionInput" type="number" class="form-input" />
                    <select v-model="activeAngleUnit" class="form-select">
                      <option v-for="(v, k) in angleUnits" :key="k" :value="k">{{ v.name }}</option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div
                      v-for="unit in convertGeneric(conversionInput, activeAngleUnit, angleUnits)"
                      :key="unit.key"
                      class="unit-card"
                    >
                      <span class="unit-name">{{ unit.name }}</span>
                      <span class="unit-val">{{ unit.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- 13. Base Converter Workspace -->
                <div v-else-if="activeTab === 'base'" class="pane-content pane-unit">
                  <h3>进制转换器</h3>
                  <div class="unit-input-row">
                    <input v-model="baseInput" type="text" class="form-input" />
                    <select v-model="baseInputType" class="form-select">
                      <option value="dec">十进制 (Dec)</option>
                      <option value="bin">二进制 (Bin)</option>
                      <option value="oct">八进制 (Oct)</option>
                      <option value="hex">十六进制 (Hex)</option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div v-for="res in baseResultList" :key="res.name" class="unit-card">
                      <span class="unit-name">{{ res.name }}</span>
                      <span class="unit-val mono">{{ res.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- 14. Area Workspace -->
                <div v-else-if="activeTab === 'area'" class="pane-content pane-unit">
                  <h3>面积单位转换</h3>
                  <div class="unit-input-row">
                    <input v-model.number="conversionInput" type="number" class="form-input" />
                    <select v-model="activeAreaUnit" class="form-select">
                      <option v-for="(v, k) in areaUnits" :key="k" :value="k">{{ v.name }}</option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div
                      v-for="unit in convertGeneric(conversionInput, activeAreaUnit, areaUnits)"
                      :key="unit.key"
                      class="unit-card"
                    >
                      <span class="unit-name">{{ unit.name }}</span>
                      <span class="unit-val">{{ unit.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- 15. Volume Workspace -->
                <div v-else-if="activeTab === 'volume'" class="pane-content pane-unit">
                  <h3>体积单位转换</h3>
                  <div class="unit-input-row">
                    <input v-model.number="conversionInput" type="number" class="form-input" />
                    <select v-model="activeVolumeUnit" class="form-select">
                      <option v-for="(v, k) in volumeUnits" :key="k" :value="k">
                        {{ v.name }}
                      </option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div
                      v-for="unit in convertGeneric(conversionInput, activeVolumeUnit, volumeUnits)"
                      :key="unit.key"
                      class="unit-card"
                    >
                      <span class="unit-name">{{ unit.name }}</span>
                      <span class="unit-val">{{ unit.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- 16. Temperature Workspace -->
                <div v-else-if="activeTab === 'temp'" class="pane-content pane-unit">
                  <h3>温度单位换算</h3>
                  <div class="unit-input-row">
                    <input v-model.number="tempInput" type="number" class="form-input" />
                    <select v-model="tempType" class="form-select">
                      <option value="c">摄氏度 (°C)</option>
                      <option value="f">华氏度 (°F)</option>
                      <option value="k">开氏度 (K)</option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div v-for="res in tempResultList" :key="res.name" class="unit-card">
                      <span class="unit-name">{{ res.name }}</span>
                      <span class="unit-val">{{ res.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- 17. Speed Workspace -->
                <div v-else-if="activeTab === 'speed'" class="pane-content pane-unit">
                  <h3>速度单位换算</h3>
                  <div class="unit-input-row">
                    <input v-model.number="conversionInput" type="number" class="form-input" />
                    <select v-model="activeSpeedUnit" class="form-select">
                      <option v-for="(v, k) in speedUnits" :key="k" :value="k">{{ v.name }}</option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div
                      v-for="unit in convertGeneric(conversionInput, activeSpeedUnit, speedUnits)"
                      :key="unit.key"
                      class="unit-card"
                    >
                      <span class="unit-name">{{ unit.name }}</span>
                      <span class="unit-val">{{ unit.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- 18. Power Workspace -->
                <div v-else-if="activeTab === 'power'" class="pane-content pane-unit">
                  <h3>功率单位转换</h3>
                  <div class="unit-input-row">
                    <input v-model.number="conversionInput" type="number" class="form-input" />
                    <select v-model="activePowerUnit" class="form-select">
                      <option v-for="(v, k) in powerUnits" :key="k" :value="k">{{ v.name }}</option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div
                      v-for="unit in convertGeneric(conversionInput, activePowerUnit, powerUnits)"
                      :key="unit.key"
                      class="unit-card"
                    >
                      <span class="unit-name">{{ unit.name }}</span>
                      <span class="unit-val">{{ unit.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- 19. Pressure Workspace -->
                <div v-else-if="activeTab === 'pressure'" class="pane-content pane-unit">
                  <h3>压强单位换算</h3>
                  <div class="unit-input-row">
                    <input v-model.number="conversionInput" type="number" class="form-input" />
                    <select v-model="activePressureUnit" class="form-select">
                      <option v-for="(v, k) in pressureUnits" :key="k" :value="k">
                        {{ v.name }}
                      </option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div
                      v-for="unit in convertGeneric(
                        conversionInput,
                        activePressureUnit,
                        pressureUnits,
                      )"
                      :key="unit.key"
                      class="unit-card"
                    >
                      <span class="unit-name">{{ unit.name }}</span>
                      <span class="unit-val">{{ unit.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- 20. Force Workspace -->
                <div v-else-if="activeTab === 'force'" class="pane-content pane-unit">
                  <h3>力单位换算</h3>
                  <div class="unit-input-row">
                    <input v-model.number="conversionInput" type="number" class="form-input" />
                    <select v-model="activeForceUnit" class="form-select">
                      <option v-for="(v, k) in forceUnits" :key="k" :value="k">{{ v.name }}</option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div
                      v-for="unit in convertGeneric(conversionInput, activeForceUnit, forceUnits)"
                      :key="unit.key"
                      class="unit-card"
                    >
                      <span class="unit-name">{{ unit.name }}</span>
                      <span class="unit-val">{{ unit.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- 21. Thermal Energy Workspace -->
                <div v-else-if="activeTab === 'thermal'" class="pane-content pane-unit">
                  <h3>热能单位换算</h3>
                  <div class="unit-input-row">
                    <input v-model.number="conversionInput" type="number" class="form-input" />
                    <select v-model="activeThermalUnit" class="form-select">
                      <option v-for="(v, k) in thermalUnits" :key="k" :value="k">
                        {{ v.name }}
                      </option>
                    </select>
                  </div>
                  <div class="unit-grid-results">
                    <div
                      v-for="unit in convertGeneric(
                        conversionInput,
                        activeThermalUnit,
                        thermalUnits,
                      )"
                      :key="unit.key"
                      class="unit-card"
                    >
                      <span class="unit-name">{{ unit.name }}</span>
                      <span class="unit-val">{{ unit.value }}</span>
                    </div>
                  </div>
                </div>
              </section>
            </main>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.converter-widget-shell {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-4: calc(3 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));
}

.converter-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}

.converter-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.converter-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.converter-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.converter-widget {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  border: 0;
  border-radius: var(--widget-radius-2x2, 32px);
  background: rgba(30, 41, 59, 0.75);
  backdrop-filter: blur(20px);
  color: #ffffff;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 20px 48px rgba(0, 0, 0, 0.3);
  transition:
    filter 220ms ease,
    transform 220ms ease;
  transform-origin: left top;
  cursor: pointer;
  touch-action: none;
  width: 100%;
  height: 100%;
  padding: 12px;
}

.converter-widget:hover {
  filter: saturate(1.05) brightness(1.05);
  transform: scale(1.02);
}

.converter-widget-label {
  position: absolute;
  top: calc(100% + 0px);
  left: var(--label-center-x);
  display: flex;
  max-width: calc(100% + 32px);
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.72);
  font-size: 11.2px;
  font-weight: 700;
  line-height: 17.6px;
  text-overflow: ellipsis;
  transform: translateX(-50%);
  white-space: nowrap;
}

/* 1x1 size styles */
.converter-widget-1x1 {
  width: var(--icon-w) !important;
  min-width: var(--icon-w);
  height: var(--icon-w) !important;
  min-height: var(--icon-w);
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.widget-icon-large {
  font-size: 28px !important;
  color: #38bdf8;
}

.widget-name-1x1 {
  font-size: 11px;
  font-weight: 700;
  opacity: 0.8;
}

/* 1x2 size styles */
.converter-widget-1x2 {
  width: var(--widget-w-2) !important;
  height: var(--icon-w) !important;
  border-radius: var(--widget-radius-1x2, 28px) !important;
  justify-content: space-between;
}

.widget-1x2-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  opacity: 0.7;
}

.small-head-icon {
  font-size: 16px !important;
}

.grid-body-1x2 {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

/* 2x1 size styles */
.converter-widget-2x1 {
  width: var(--icon-w) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x1, 30px) !important;
  justify-content: space-between;
}

.widget-2x1-header {
  font-size: 12px;
  font-weight: 700;
  text-align: center;
  opacity: 0.7;
}

.grid-body-2x1 {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* 2x2 standard grid styles */
.converter-widget-2x2 {
  width: var(--widget-w-2) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x2, 32px) !important;
  justify-content: space-between;
}

.widget-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding-bottom: 6px;
  margin-bottom: 6px;
}

.widget-header-row h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.nav-arrow {
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-arrow:hover {
  color: #ffffff;
}

.shortcut-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-template-rows: repeat(2, 1fr);
  gap: 8px;
  flex: 1;
}

.converter-shortcut-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  padding: 8px 4px;
}

.converter-shortcut-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.1);
  transform: translateY(-1px);
}

.converter-shortcut-btn .material-symbols-outlined {
  font-size: 24px;
}

.icon-color-sky {
  color: #38bdf8;
}
.icon-color-rose {
  color: #fb7185;
}

/* 2x4 styles */
.converter-widget-2x4 {
  width: var(--widget-w-4) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

.layout-2x4-split {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  height: 100%;
  gap: 12px;
}

.left-tools-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: repeat(2, 1fr);
  gap: 6px;
}

.right-quick-calc {
  background: rgba(15, 23, 42, 0.45);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.04);
  padding: 8px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.quick-calc-screen {
  background: rgba(0, 0, 0, 0.25);
  border-radius: 10px;
  padding: 4px 8px;
  text-align: right;
}

.quick-calc-expr {
  font-size: 11px;
  opacity: 0.6;
  height: 14px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.quick-calc-val {
  font-size: 18px;
  font-weight: 700;
  color: #38bdf8;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.quick-calc-keypad {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
}

.quick-calc-keypad button {
  height: 28px;
  border-radius: 6px;
  border: 0;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: opacity 0.15s;
}

.quick-calc-keypad button:hover {
  opacity: 0.85;
}

.btn-ctrl {
  background: #475569;
  color: #fff;
}
.btn-op {
  background: #38bdf8;
  color: #fff;
}
.btn-num {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}
.btn-eq {
  background: #2563eb;
  color: #fff;
  grid-row: span 2;
  height: 100% !important;
}

/* ----------------------------------------------------
   Modal & Detail Panel Styling
   ---------------------------------------------------- */
.converter-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(12px);
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: fadeIn 250ms ease-out;
}

.converter-modal-container {
  width: 900px;
  max-width: 95vw;
  height: 620px;
  background: #f8fafc;
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.35);
  overflow: hidden;
  color: #1e293b;
}

.modal-header {
  padding: 16px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e2e8f0;
  background: #ffffff;
}

.modal-header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
}

.modal-close-btn {
  border: 0;
  background: #f1f5f9;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  color: #64748b;
}

.modal-close-btn:hover {
  background: #e2e8f0;
  color: #0f172a;
}

.modal-layout {
  flex: 1;
  display: grid;
  grid-template-columns: 240px 1fr;
  overflow: hidden;
}

/* Sidebar styling */
.modal-sidebar {
  background: #f1f5f9;
  border-right: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  padding: 16px;
  gap: 12px;
  overflow: hidden;
}

.sidebar-search {
  height: 36px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 0 12px;
  font-size: 13px;
  outline: none;
  background: #ffffff;
  transition: all 0.2s;
}

.sidebar-search:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.sidebar-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-right: 4px;
}

/* Custom sleek scrollbar for sidebar */
.sidebar-list::-webkit-scrollbar {
  width: 4px;
}

.sidebar-list::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.15);
  border-radius: 99px;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 38px;
  border: 0;
  background: transparent;
  border-radius: 8px;
  padding: 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s;
}

.sidebar-item:hover {
  background: rgba(0, 0, 0, 0.04);
  color: #0f172a;
}

.sidebar-item.active {
  background: #2563eb;
  color: #ffffff;
}

.sidebar-item-icon {
  font-size: 18px !important;
}

/* Workspace pane styling */
.modal-workspace {
  background: #ffffff;
  overflow-y: auto;
  padding: 24px;
}

.pane-content {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.pane-content h3 {
  margin: 0 0 20px 0;
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
}

/* Calculator specific styles */
.pane-calc {
  max-width: 460px;
  margin: 0 auto;
  width: 100%;
  gap: 16px;
}

.calc-screen-panel {
  background: #f1f5f9;
  border-radius: 16px;
  padding: 16px;
  text-align: right;
  border: 1px solid #e2e8f0;
}

.calc-expression-val {
  font-size: 14px;
  opacity: 0.65;
  height: 20px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calc-result-val {
  font-size: 32px;
  font-weight: 800;
  color: #0f172a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calc-grid-buttons {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.calc-grid-buttons button {
  height: 52px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
}

.calc-grid-buttons .btn-num {
  background: #ffffff;
  color: #334155;
}

.calc-grid-buttons .btn-num:hover {
  background: #f8fafc;
  border-color: #cbd5e1;
}

.calc-grid-buttons .btn-op {
  background: #eff6ff;
  border-color: #dbeafe;
  color: #2563eb;
}

.calc-grid-buttons .btn-op:hover {
  background: #dbeafe;
}

.calc-grid-buttons .btn-ctrl {
  background: #f1f5f9;
  color: #475569;
}

.calc-grid-buttons .btn-ctrl:hover {
  background: #e2e8f0;
}

.calc-grid-buttons .btn-clear {
  color: #ef4444;
}

.calc-grid-buttons .btn-equal {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
  grid-column: span 4;
  height: 56px;
}

.calc-grid-buttons .btn-equal:hover {
  background: #1d4ed8;
}

.btn-font-small {
  font-size: 14px !important;
}

/* Forms styling */
.pane-form {
  gap: 16px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 13px;
  font-weight: 700;
  color: #475569;
}

.form-input,
.form-select {
  height: 40px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 0 12px;
  font-size: 14px;
  outline: none;
  background: #f8fafc;
  transition: all 0.2s;
  color: #0f172a;
}

.form-input:focus,
.form-select:focus {
  border-color: #2563eb;
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.btn-group-toggle {
  display: flex;
  background: #e2e8f0;
  padding: 3px;
  border-radius: 8px;
}

.btn-group-toggle button {
  flex: 1;
  border: 0;
  background: transparent;
  padding: 6px 0;
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-group-toggle button.active {
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}

.result-show-box {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 16px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 20px;
}

.result-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.res-lbl {
  font-size: 14px;
  font-weight: 600;
  color: #374151;
}

.res-val {
  font-size: 16px;
  font-weight: 700;
  color: #1f2937;
}

.res-val.highlight {
  font-size: 20px;
  color: #10b981;
}

/* Unit converters specific styles */
.pane-unit {
  gap: 16px;
}

.unit-input-row {
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  gap: 16px;
  max-width: 500px;
}

.unit-grid-results {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
  margin-top: 10px;
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
}

/* Custom sleek scrollbar for unit results */
.unit-grid-results::-webkit-scrollbar {
  width: 4px;
}
.unit-grid-results::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.15);
  border-radius: 99px;
}

.unit-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: all 0.2s;
}

.unit-card:hover {
  background: #f1f5f9;
  border-color: #cbd5e1;
}

.unit-name {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
}

.unit-val {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
}

.mono {
  font-family: 'Consolas', monospace;
}

/* Relative Title Buttons styles */
.relative-grid-buttons {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.relative-grid-buttons button {
  height: 52px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
}

.btn-relative {
  background: #f0fdf4;
  border-color: #bbf7d0 !important;
  color: #166534;
}

.btn-relative:hover {
  background: #dcfce7;
}

/* Currency exchange specifics */
.exchange-layout-row {
  display: flex;
  align-items: center;
  gap: 24px;
  max-width: 600px;
  margin: 20px 0;
}

.exchange-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.exchange-col label {
  font-size: 12px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
}

.swap-icon {
  font-size: 32px !important;
  color: #cbd5e1;
  margin-top: 24px;
}

.exchange-output-value {
  height: 40px;
  display: flex;
  align-items: center;
  padding: 0 12px;
  font-size: 18px;
  font-weight: 800;
  color: #10b981;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 10px;
}

.mt-4 {
  margin-top: 16px;
}
.mt-6 {
  margin-top: 24px;
}
.text-lg {
  font-size: 18px;
}
.text-xl {
  font-size: 20px;
}
.text-red-500 {
  color: #ef4444;
}
.font-bold {
  font-weight: 700;
}
.tracking-wide {
  letter-spacing: 0.5px;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
