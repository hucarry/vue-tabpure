import { describe, expect, it } from 'vitest'
import {
  applyGoldPriceUpdates,
  cloneGoldData,
  defaultGoldData,
  parseSinaGoldPrices,
  sanitizeApiSource,
  sanitizeGoldData,
  sanitizePositiveNumber,
  simulateGoldFluctuations,
} from '../widgets/gold/goldData'

describe('goldData', () => {
  it('sanitizes broken saved market data back into render-safe items', () => {
    const sanitized = sanitizeGoldData([
      {
        id: 'AU9999',
        name: '',
        code: '',
        price: 'not-number',
        changePercent: null,
        history: ['bad', 551],
        unit: '',
      },
      {
        id: 'unknown',
        price: 1,
      },
    ])

    const au9999 = sanitized[0]!
    const autd = sanitized[1]!
    const defaultAu9999 = defaultGoldData[0]!

    expect(sanitized).toHaveLength(defaultGoldData.length)
    expect(au9999).toMatchObject({
      id: 'AU9999',
      name: defaultAu9999.name,
      code: defaultAu9999.code,
      price: defaultAu9999.price,
      changePercent: defaultAu9999.changePercent,
      unit: defaultAu9999.unit,
    })
    expect(au9999.history).toEqual([551])
    expect(autd.id).toBe('AUTD')
  })

  it('normalizes settings primitives', () => {
    expect(sanitizeApiSource('simulated')).toBe('simulated')
    expect(sanitizeApiSource('bad')).toBe('sina')
    expect(sanitizePositiveNumber('12.5', 0)).toBe(12.5)
    expect(sanitizePositiveNumber(-1, 8)).toBe(8)
    expect(sanitizePositiveNumber(Number.NaN, 8)).toBe(8)
  })

  it('parses valid Sina gold quotes and skips malformed values', () => {
    const updates = parseSinaGoldPrices(
      [
        'var hq_str_gds_AU9999="550.80,foo,0.35%";',
        'var hq_str_gds_AUTD="bad,foo,0.28%";',
        'var hq_str_hf_XAU="2328.45,a,b,c,d,e,2330.00";',
      ].join('\n'),
    )

    expect(updates.AU9999).toEqual({ price: 550.8, changePercent: 0.35 })
    expect(updates.AUTD).toBeUndefined()
    expect(updates.XAU).toEqual({ price: 2328.45, changePercent: -0.07 })
  })

  it('applies parsed updates without corrupting other items', () => {
    const updated = applyGoldPriceUpdates(cloneGoldData(), {
      AU9999: { price: 560, changePercent: 1.2 },
    })

    const au9999 = updated[0]!
    const autd = updated[1]!
    expect(au9999.price).toBe(560)
    expect(au9999.changePercent).toBe(1.2)
    expect(au9999.history[au9999.history.length - 1]).toBe(560)
    expect(autd.price).toBe(defaultGoldData[1]!.price)
  })

  it('simulates fluctuations from sanitized data', () => {
    const simulated = simulateGoldFluctuations(
      [
        {
          ...defaultGoldData[0]!,
          history: [defaultGoldData[0]!.price],
        },
      ],
      () => 0.5,
    )

    const au9999 = simulated[0]!
    expect(simulated).toHaveLength(defaultGoldData.length)
    expect(au9999.price).toBeGreaterThan(defaultGoldData[0]!.price)
    expect(au9999.history[au9999.history.length - 1]).toBe(au9999.price)
  })
})
