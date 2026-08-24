export interface UnitDefinition {
  name: string
  factor: number
}

export type UnitMap = Record<string, UnitDefinition>

export const lengthUnits: UnitMap = {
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

export const massUnits: UnitMap = {
  kg: { name: '千克 (kg)', factor: 1 },
  g: { name: '克 (g)', factor: 0.001 },
  mg: { name: '毫克 (mg)', factor: 0.000001 },
  ton: { name: '吨 (t)', factor: 1000 },
  jin: { name: '斤', factor: 0.5 },
  liang: { name: '两', factor: 0.05 },
  lb: { name: '磅 (lb)', factor: 0.45359237 },
}

export const areaUnits: UnitMap = {
  sq_m: { name: '平方米 (㎡)', factor: 1 },
  sq_cm: { name: '平方厘米 (㎠)', factor: 0.0001 },
  sq_km: { name: '平方千米 (㎢)', factor: 1000000 },
  mu: { name: '亩', factor: 666.6667 },
  ha: { name: '公顷 (ha)', factor: 10000 },
  sq_ft: { name: '平方英尺 (sq ft)', factor: 0.092903 },
}

export const volumeUnits: UnitMap = {
  l: { name: '升 (L)', factor: 1 },
  ml: { name: '毫升 (mL)', factor: 0.001 },
  cube_m: { name: '立方米 (m³)', factor: 1000 },
  gal: { name: '加仑 (gal, 美)', factor: 3.7854 },
}

export const timeUnits: UnitMap = {
  s: { name: '秒 (s)', factor: 1 },
  ms: { name: '毫秒 (ms)', factor: 0.001 },
  min: { name: '分钟 (min)', factor: 60 },
  h: { name: '小时 (h)', factor: 3600 },
  d: { name: '天 (d)', factor: 86400 },
}

export const speedUnits: UnitMap = {
  m_s: { name: '米/秒 (m/s)', factor: 1 },
  km_h: { name: '公里/小时 (km/h)', factor: 0.27778 },
  mph: { name: '英里/小时 (mph)', factor: 0.44704 },
  knot: { name: '节 (knot)', factor: 0.5144 },
}

export const powerUnits: UnitMap = {
  w: { name: '瓦特 (W)', factor: 1 },
  kw: { name: '千瓦 (kW)', factor: 1000 },
  mw: { name: '兆瓦 (MW)', factor: 1000000 },
  hp: { name: '马力 (hp)', factor: 735.5 },
}

export const pressureUnits: UnitMap = {
  pa: { name: '帕斯卡 (Pa)', factor: 1 },
  kpa: { name: '千帕 (kPa)', factor: 1000 },
  bar: { name: '巴 (bar)', factor: 100000 },
  atm: { name: '标准大气压 (atm)', factor: 101325 },
}

export const forceUnits: UnitMap = {
  n: { name: '牛顿 (N)', factor: 1 },
  kn: { name: '千牛 (kN)', factor: 1000 },
  kgf: { name: '千克力 (kgf)', factor: 9.80665 },
}

export const thermalUnits: UnitMap = {
  j: { name: '焦耳 (J)', factor: 1 },
  kj: { name: '千焦 (kJ)', factor: 1000 },
  cal: { name: '卡路里 (cal)', factor: 4.184 },
  kcal: { name: '千卡 (kcal)', factor: 4184 },
  kwh: { name: '千瓦时 (kWh, 度)', factor: 3600000 },
}

export const angleUnits: UnitMap = {
  deg: { name: '度 (deg)', factor: 1 },
  rad: { name: '弧度 (rad)', factor: 57.2958 },
  grad: { name: '百分度 (grad)', factor: 0.9 },
}

export const currencyRates: Record<string, number> = {
  CNY: 1.0,
  USD: 7.24,
  EUR: 7.85,
  JPY: 0.046,
  GBP: 9.2,
  HKD: 0.93,
}

export interface ConvertedUnit {
  key: string
  name: string
  value: string
}

export function convertGeneric(
  inputVal: number,
  activeUnit: string,
  unitMap: UnitMap,
): ConvertedUnit[] {
  const selected = unitMap[activeUnit]
  if (!selected || isNaN(inputVal)) return []
  const baseVal = inputVal * selected.factor
  return Object.entries(unitMap).map(([key, val]) => ({
    key,
    name: val.name,
    value: (baseVal / val.factor).toFixed(4).replace(/\.?0+$/, ''),
  }))
}

export function calculateExchangeRate(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
): string {
  const fromRate = currencyRates[fromCurrency] || 1
  const toRate = currencyRates[toCurrency] || 1
  if (fromRate <= 0 || toRate <= 0 || isNaN(amount)) return '0.00'
  const cnyVal = amount * fromRate
  return (cnyVal / toRate).toFixed(2)
}
