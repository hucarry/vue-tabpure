export interface FinanceItem {
  id: string
  name: string
  code: string
  type: 'stock' | 'fund'
  price: number
  changePercent: number
  history: number[]
}

export interface StockSuggestion {
  symbol: string
  code: string
  name: string
  type: 'stock' | 'fund'
}

export type ApiSourceType = 'simulated' | 'tencent' | 'sina'

export const defaultFinanceList: FinanceItem[] = [
  {
    id: '1',
    name: '上证指数',
    code: '000001',
    type: 'stock',
    price: 3120.45,
    changePercent: 0.85,
    history: [3080, 3095, 3110, 3105, 3120.45],
  },
  {
    id: '2',
    name: '腾讯控股',
    code: '00700',
    type: 'stock',
    price: 382.4,
    changePercent: -1.2,
    history: [390, 388, 385, 386, 382.4],
  },
  {
    id: '3',
    name: '苹果公司',
    code: 'AAPL',
    type: 'stock',
    price: 189.84,
    changePercent: 2.45,
    history: [182, 184, 186, 185, 189.84],
  },
  {
    id: '4',
    name: '沪深300ETF',
    code: '510300',
    type: 'fund',
    price: 3.652,
    changePercent: 0.45,
    history: [3.61, 3.62, 3.64, 3.63, 3.652],
  },
]
