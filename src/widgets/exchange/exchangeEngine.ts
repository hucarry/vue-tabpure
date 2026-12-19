import { fetchWithRetry } from '../../utils/fetchWithRetry'

export interface CurrencyInfo {
  code: string
  name: string
  symbol: string
  flag: string
}

export type ExchangeRateMap = Record<string, number>

export interface ExchangeCacheState {
  baseCode: string
  targetCode: string
  amount: number
  rates: ExchangeRateMap
  updatedAt: number
  isLive: boolean
}

export const CURRENCIES: CurrencyInfo[] = [
  { code: 'CNY', name: '人民币', symbol: '¥', flag: '🇨🇳' },
  { code: 'USD', name: '美元', symbol: '$', flag: '🇺🇸' },
  { code: 'EUR', name: '欧元', symbol: '€', flag: '🇪🇺' },
  { code: 'JPY', name: '日元', symbol: '¥', flag: '🇯🇵' },
  { code: 'HKD', name: '港元', symbol: 'HK$', flag: '🇭🇰' },
  { code: 'GBP', name: '英镑', symbol: '£', flag: '🇬🇧' },
  { code: 'AUD', name: '澳元', symbol: 'A$', flag: '🇦🇺' },
  { code: 'CAD', name: '加元', symbol: 'C$', flag: '🇨🇦' },
  { code: 'SGD', name: '新加坡元', symbol: 'S$', flag: '🇸🇬' },
  { code: 'KRW', name: '韩元', symbol: '₩', flag: '🇰🇷' },
  { code: 'TWD', name: '新台币', symbol: 'NT$', flag: '🇨🇳' },
  { code: 'CHF', name: '瑞士法郎', symbol: 'CHF', flag: '🇨🇭' },
  { code: 'THB', name: '泰铢', symbol: '฿', flag: '🇹🇭' },
  { code: 'MYR', name: '马来西亚林吉特', symbol: 'RM', flag: '🇲🇾' },
]

// Built-in fallback rates relative to 1 USD so the widget works completely offline.
export const FALLBACK_USD_RATES: ExchangeRateMap = {
  USD: 1,
  CNY: 7.253,
  EUR: 0.921,
  JPY: 153.4,
  HKD: 7.782,
  GBP: 0.786,
  AUD: 1.535,
  CAD: 1.398,
  SGD: 1.341,
  KRW: 1396.5,
  TWD: 32.45,
  CHF: 0.882,
  THB: 34.62,
  MYR: 4.465,
}

export const RATE_REFRESH_TTL_MS = 6 * 60 * 60 * 1000

export function getCurrencyByCode(code: string): CurrencyInfo {
  return (
    CURRENCIES.find((c) => c.code === code) ?? {
      code,
      name: code,
      symbol: code,
      flag: '💱',
    }
  )
}

export function convertCurrency(
  amount: number,
  fromCode: string,
  toCode: string,
  rates: ExchangeRateMap,
): number {
  if (!Number.isFinite(amount)) return 0
  if (fromCode === toCode) return amount
  const fromRate = rates[fromCode]
  const toRate = rates[toCode]
  if (!fromRate || !toRate || fromRate <= 0 || toRate <= 0) return 0
  return (amount / fromRate) * toRate
}

export function formatExchangeRate(rate: number): string {
  if (!Number.isFinite(rate) || rate <= 0) return '--'
  if (rate >= 100) return rate.toFixed(2)
  if (rate >= 1) return rate.toFixed(4)
  return rate.toFixed(4)
}

export function formatConvertedAmount(amount: number, code: string): string {
  if (!Number.isFinite(amount)) return '0.00'
  const zeroDecimal = code === 'JPY' || code === 'KRW'
  return amount.toLocaleString('zh-CN', {
    minimumFractionDigits: zeroDecimal ? 0 : 2,
    maximumFractionDigits: zeroDecimal ? 0 : 2,
  })
}

export function isRatesStale(updatedAt: number, now: number = Date.now()): boolean {
  if (!updatedAt || updatedAt <= 0) return true
  return now - updatedAt > RATE_REFRESH_TTL_MS
}

export async function fetchLatestUsdRates(signal?: AbortSignal): Promise<ExchangeRateMap> {
  const payload = await fetchWithRetry<{
    result?: string
    rates?: Record<string, unknown>
  }>(
    'https://open.er-api.com/v6/latest/USD',
    { signal },
    {
      timeout: 6000,
      retries: 1,
    },
  )
  if (payload.result !== 'success' || !payload.rates || typeof payload.rates !== 'object') {
    throw new Error('Invalid exchange rate response')
  }

  const nextRates: ExchangeRateMap = { ...FALLBACK_USD_RATES }
  for (const currency of CURRENCIES) {
    const raw = payload.rates[currency.code]
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
      nextRates[currency.code] = raw
    }
  }
  nextRates.USD = 1
  return nextRates
}
