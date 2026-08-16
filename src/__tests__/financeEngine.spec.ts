import { describe, it, expect } from 'vitest'
import {
  getTencentSymbol,
  getSinaSymbol,
  getSvgPath,
  useFinanceEngine,
} from '../widgets/finance/composables/useFinanceEngine'

describe('Finance Engine Tests', () => {
  it('converts stock codes to Tencent symbols correctly', () => {
    expect(getTencentSymbol('AAPL')).toBe('usAAPL')
    expect(getTencentSymbol('00700')).toBe('hk00700')
    expect(getTencentSymbol('000001')).toBe('sh000001')
    expect(getTencentSymbol('600519')).toBe('sh600519')
    expect(getTencentSymbol('000858')).toBe('sz000858')
  })

  it('converts stock codes to Sina symbols correctly', () => {
    expect(getSinaSymbol('AAPL')).toBe('gb_aapl')
    expect(getSinaSymbol('00700')).toBe('rt_hk00700')
    expect(getSinaSymbol('000001')).toBe('sh000001')
    expect(getSinaSymbol('600519')).toBe('sh600519')
    expect(getSinaSymbol('000858')).toBe('sz000858')
  })

  it('generates SVG sparkline paths from number history', () => {
    const history = [100, 105, 95, 110]
    const path = getSvgPath(history)
    expect(path).toMatch(/^M 0,\d+(\.\d+)? L \d+(\.\d+)?,\d+(\.\d+)?/)

    expect(getSvgPath([100])).toBe('')
  })

  it('allows adding and removing watchlist items', () => {
    const engine = useFinanceEngine('test-finance-widget')
    const initialCount = engine.watchlist.value.length

    engine.newItemName.value = '测试股票'
    engine.newItemCode.value = '999999'
    engine.newItemPrice.value = 88.88
    engine.addItem()

    expect(engine.watchlist.value.length).toBe(initialCount + 1)
    const added = engine.watchlist.value.find((item) => item.code === '999999')
    expect(added).toBeDefined()
    expect(added?.name).toBe('测试股票')

    if (added) {
      engine.removeItem(added.id)
      expect(engine.watchlist.value.some((item) => item.id === added.id)).toBe(false)
    }
  })
})
