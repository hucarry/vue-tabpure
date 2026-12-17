import { nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import ExchangeWidget from '../widgets/exchange/ExchangeWidget.vue'
import {
  FALLBACK_USD_RATES,
  RATE_REFRESH_TTL_MS,
  convertCurrency,
  formatConvertedAmount,
  formatExchangeRate,
  getCurrencyByCode,
  isRatesStale,
} from '../widgets/exchange/exchangeEngine'

beforeEach(() => {
  document.body.innerHTML = ''
  localStorage.clear()
  setActivePinia(createPinia())
  vi.restoreAllMocks()
})

describe('exchangeEngine', () => {
  it('converts across currencies accurately', () => {
    expect(convertCurrency(100, 'USD', 'CNY', FALLBACK_USD_RATES)).toBeCloseTo(725.3, 2)
    expect(convertCurrency(100, 'USD', 'USD', FALLBACK_USD_RATES)).toBe(100)
    expect(convertCurrency(100, 'EUR', 'CNY', FALLBACK_USD_RATES)).toBeCloseTo(
      (100 / FALLBACK_USD_RATES.EUR!) * FALLBACK_USD_RATES.CNY!,
      4,
    )
    expect(convertCurrency(100, 'UNKNOWN', 'CNY', FALLBACK_USD_RATES)).toBe(0)
  })

  it('formats rates and currency amounts cleanly', () => {
    expect(formatExchangeRate(7.253)).toBe('7.2530')
    expect(formatExchangeRate(153.4)).toBe('153.40')
    expect(formatExchangeRate(0)).toBe('--')
    expect(formatConvertedAmount(725.3, 'CNY')).toBe('725.30')
    expect(formatConvertedAmount(15340, 'JPY')).toBe('15,340')
    expect(getCurrencyByCode('USD').name).toBe('美元')
  })

  it('detects stale rate timestamps using TTL', () => {
    const now = 1_700_000_000_000
    expect(isRatesStale(0, now)).toBe(true)
    expect(isRatesStale(now - 1000, now)).toBe(false)
    expect(isRatesStale(now - RATE_REFRESH_TTL_MS - 1, now)).toBe(true)
  })
})

describe('ExchangeWidget', () => {
  it.each(['1x1', '1x2', '2x1', '2x2', '2x4'] as const)(
    'renders %s layout cleanly',
    (layoutSize) => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
      const wrapper = mount(ExchangeWidget, {
        props: { layoutSize },
        global: {
          stubs: {
            Teleport: true,
          },
        },
      })
      expect(wrapper.find(`.exchange-size-${layoutSize}`).exists()).toBe(true)
      wrapper.unmount()
    },
  )

  it('opens converter modal, swaps currencies, and updates amount', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const wrapper = mount(ExchangeWidget, {
      props: { layoutSize: '2x2' },
    })

    await wrapper
      .find('.widget-shell')
      .trigger('pointerdown', { button: 0, clientX: 10, clientY: 10 })
    await wrapper
      .find('.widget-shell')
      .trigger('pointerup', { button: 0, clientX: 10, clientY: 10 })
    await nextTick()

    const dialog = document.body.querySelector('[role="dialog"]') as HTMLElement
    expect(dialog).toBeTruthy()
    expect(dialog.textContent).toContain('汇率换算')
    expect(dialog.textContent).toContain('1 USD = 7.2530 CNY')

    const swapBtn = dialog.querySelector('button[aria-label="互换货币"]') as HTMLButtonElement
    swapBtn.click()
    await nextTick()
    expect(dialog.textContent).toContain('1 CNY =')

    const presetBtn = dialog.querySelectorAll('.ex-preset-chip')[2] as HTMLButtonElement
    presetBtn.click()
    await nextTick()
    expect((dialog.querySelector('#ex-amount-input') as HTMLInputElement).value).toBe('1000')

    const closeBtn = dialog.querySelector('button[aria-label="关闭弹窗"]') as HTMLButtonElement
    closeBtn.click()
    await nextTick()
    expect(document.body.querySelector('[role="dialog"]')).toBeNull()
    wrapper.unmount()
  })
})
