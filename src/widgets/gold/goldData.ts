export interface GoldItem {
  id: 'AU9999' | 'AUTD' | 'XAU'
  name: string
  code: string
  price: number
  changePercent: number
  history: number[]
  unit: string
}

export type GoldApiSource = 'simulated' | 'sina'

export const defaultGoldData: GoldItem[] = [
  {
    id: 'AU9999',
    name: '国内现货(Au9999)',
    code: 'gds_AU9999',
    price: 550.8,
    changePercent: 0.35,
    history: [548.5, 549.2, 549.8, 549.0, 550.8],
    unit: '元/克',
  },
  {
    id: 'AUTD',
    name: '黄金延期(Au T+D)',
    code: 'gds_AUTD',
    price: 549.5,
    changePercent: 0.28,
    history: [547.8, 548.4, 548.9, 548.1, 549.5],
    unit: '元/克',
  },
  {
    id: 'XAU',
    name: '国际伦敦金(XAU)',
    code: 'hf_XAU',
    price: 2328.45,
    changePercent: -0.15,
    history: [2335.0, 2332.2, 2331.0, 2329.5, 2328.45],
    unit: '美元/盎司',
  },
]

export function cloneGoldData(items: GoldItem[] = defaultGoldData) {
  return items.map((item) => ({
    ...item,
    history: [...item.history],
  }))
}

export function sanitizePositiveNumber(value: unknown, fallback: number) {
  const numericValue =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value)
        : Number.NaN
  return Number.isFinite(numericValue) && numericValue >= 0 ? numericValue : fallback
}

export function sanitizeApiSource(value: unknown): GoldApiSource {
  return value === 'simulated' || value === 'sina' ? value : 'sina'
}

function sanitizeFiniteNumber(value: unknown, fallback: number) {
  const numericValue =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value)
        : Number.NaN
  return Number.isFinite(numericValue) ? numericValue : fallback
}

function sanitizeHistory(value: unknown, fallbackPrice: number) {
  const values = Array.isArray(value)
    ? value
        .map((entry) => sanitizeFiniteNumber(entry, Number.NaN))
        .filter((entry) => Number.isFinite(entry))
    : []

  const history = values.length > 0 ? values : [fallbackPrice]
  return history.slice(-5)
}

export function sanitizeGoldData(value: unknown): GoldItem[] {
  if (!Array.isArray(value)) {
    return cloneGoldData()
  }

  return defaultGoldData.map((fallback) => {
    const saved = value.find(
      (item): item is Partial<Record<keyof GoldItem, unknown>> & { id: string } =>
        Boolean(item) &&
        typeof item === 'object' &&
        'id' in item &&
        (item as { id?: unknown }).id === fallback.id,
    )
    if (!saved) {
      return { ...fallback, history: [...fallback.history] }
    }

    const price = sanitizeFiniteNumber(saved.price, fallback.price)
    return {
      id: fallback.id,
      name: typeof saved.name === 'string' && saved.name.trim() ? saved.name : fallback.name,
      code: typeof saved.code === 'string' && saved.code.trim() ? saved.code : fallback.code,
      price,
      changePercent: sanitizeFiniteNumber(saved.changePercent, fallback.changePercent),
      history: sanitizeHistory(saved.history, price),
      unit: typeof saved.unit === 'string' && saved.unit.trim() ? saved.unit : fallback.unit,
    }
  })
}

export function parseSinaGoldPrices(text: string) {
  const updates: Partial<Record<GoldItem['id'], { price: number; changePercent: number }>> = {}

  function readSymbol(symbol: string) {
    const match = text.match(new RegExp(`hq_str_${symbol}="([^"]+)"`))
    return match?.[1]?.split(',') ?? null
  }

  const spotSymbols = [
    ['AU9999', 'gds_AU9999'],
    ['AUTD', 'gds_AUTD'],
  ] as const

  spotSymbols.forEach(([id, symbol]) => {
    const parts = readSymbol(symbol)
    const price = sanitizeFiniteNumber(parts?.[0], Number.NaN)
    const changePercent = sanitizeFiniteNumber(parts?.[2]?.replace('%', ''), Number.NaN)
    if (Number.isFinite(price) && Number.isFinite(changePercent)) {
      updates[id as 'AU9999' | 'AUTD'] = { price, changePercent }
    }
  })

  const xauParts = readSymbol('hf_XAU')
  const xauPrice = sanitizeFiniteNumber(xauParts?.[0], Number.NaN)
  const yesterdayClose = sanitizeFiniteNumber(xauParts?.[6], Number.NaN)
  if (Number.isFinite(xauPrice) && Number.isFinite(yesterdayClose) && yesterdayClose > 0) {
    updates.XAU = {
      price: xauPrice,
      changePercent: Number((((xauPrice - yesterdayClose) / yesterdayClose) * 100).toFixed(2)),
    }
  }

  return updates
}

export function applyGoldPriceUpdates(
  items: GoldItem[],
  updates: Partial<Record<GoldItem['id'], { price: number; changePercent: number }>>,
) {
  const sanitizedItems = sanitizeGoldData(items)

  return sanitizedItems.map((item) => {
    const update = updates[item.id]
    if (!update || !Number.isFinite(update.price) || !Number.isFinite(update.changePercent)) {
      return item
    }

    return {
      ...item,
      price: update.price,
      changePercent: update.changePercent,
      history: [...sanitizeHistory(item.history, item.price).slice(-4), update.price],
    }
  })
}

export function simulateGoldFluctuations(items: GoldItem[], random = Math.random) {
  return sanitizeGoldData(items).map((item) => {
    const changePercent = (random() - 0.49) * 0.2
    const newPrice = Number((item.price * (1 + changePercent / 100)).toFixed(2))
    const prevPrice = item.history[item.history.length - 1] || item.price
    const pct = prevPrice ? Number((((newPrice - prevPrice) / prevPrice) * 100).toFixed(2)) : 0

    return {
      ...item,
      price: newPrice,
      changePercent: pct,
      history: [...item.history.slice(-4), newPrice],
    }
  })
}

export function getGoldPricePerGram(item: GoldItem) {
  return item.id === 'XAU' ? (item.price * 7.2) / 31.1035 : item.price
}
