import { describe, it, expect } from 'vitest'
import { evaluateExpression } from '../widgets/converter/converters/calculator'
import { calculateLoan } from '../widgets/converter/converters/loan'
import { calculateTax } from '../widgets/converter/converters/tax'
import { handleRelativeStep } from '../widgets/converter/converters/relatives'
import {
  lengthUnits,
  massUnits,
  convertGeneric,
  calculateExchangeRate,
} from '../widgets/converter/converters/unitRates'
import {
  numberToChinese,
  calculateBmi,
  calculateDateResult,
  convertTemperature,
  convertBase,
} from '../widgets/converter/converters/tools'

describe('Converter Calculation Modules', () => {
  describe('Calculator Engine', () => {
    it('evaluates basic arithmetic expressions', () => {
      expect(evaluateExpression('1+2')).toBe('3')
      expect(evaluateExpression('10-4')).toBe('6')
      expect(evaluateExpression('3×4')).toBe('12')
      expect(evaluateExpression('20÷4')).toBe('5')
      expect(evaluateExpression('100%')).toBe('1')
      expect(evaluateExpression('50%')).toBe('0.5')
      expect(evaluateExpression('(2+3)×4')).toBe('20')
      expect(evaluateExpression('2+3*4')).toBe('14')
      expect(evaluateExpression('-5+8')).toBe('3')
      expect(evaluateExpression('3.5*2')).toBe('7')
      expect(evaluateExpression('100*20%')).toBe('20')
    })

    it('handles invalid or malicious expressions gracefully', () => {
      expect(evaluateExpression('1/0')).toBe('错误')
      expect(evaluateExpression('alert(1)')).toBe('错误')
      expect(evaluateExpression('abc+123')).toBe('错误')
      expect(evaluateExpression('(1+2')).toBe('错误')
      expect(evaluateExpression('1.2.3+4')).toBe('错误')
      expect(evaluateExpression('1+*2')).toBe('错误')
      expect(evaluateExpression('')).toBe('0')
    })
  })

  describe('Loan Calculator', () => {
    it('calculates equal principal and interest (等额本息)', () => {
      const res = calculateLoan('principal_interest', 100, 30, 4.2)
      expect(res.type).toBe('等额本息')
      expect(parseFloat(res.monthlyPay)).toBeGreaterThan(0)
      expect(parseFloat(res.totalRepay)).toBeGreaterThan(1000000)
    })

    it('calculates equal principal (等额本金)', () => {
      const res = calculateLoan('principal', 100, 30, 4.2)
      expect(res.type).toBe('等额本金')
      expect(res.monthlyPay).toContain('...')
    })
  })

  describe('Tax Calculator', () => {
    it('returns 0 tax for income below threshold', () => {
      const res = calculateTax(4000, 5000, 0, 0)
      expect(res.taxPaid).toBe('0.00')
      expect(res.afterTax).toBe('4000.00')
      expect(res.rate).toBe('0%')
    })

    it('calculates progressive tax for income above threshold', () => {
      const res = calculateTax(15000, 5000, 2000, 1000)
      // Taxable = 15000 - 5000 - 2000 - 1000 = 7000 (rate 10%, deduction 210)
      // Tax = 7000 * 0.1 - 210 = 490
      expect(res.taxPaid).toBe('490.00')
      expect(res.rate).toBe('10%')
    })
  })

  describe('Relative Relationship Calculator', () => {
    it('steps through relative titles correctly', () => {
      let step = handleRelativeStep('我', '爸爸')
      expect(step.expression).toBe('我的爸爸')
      expect(step.result).toBe('爸爸')

      step = handleRelativeStep(step.expression, '爸爸')
      expect(step.expression).toBe('我的爸爸的爸爸')
      expect(step.result).toBe('爷爷')

      step = handleRelativeStep(step.expression, 'DEL')
      expect(step.expression).toBe('我的爸爸')
      expect(step.result).toBe('爸爸')

      step = handleRelativeStep(step.expression, 'AC')
      expect(step.expression).toBe('我')
      expect(step.result).toBe('自己')
    })
  })

  describe('Unit Rates & Currency Conversion', () => {
    it('converts generic units (length)', () => {
      const res = convertGeneric(1, 'm', lengthUnits)
      const cm = res.find((u) => u.key === 'cm')
      const km = res.find((u) => u.key === 'km')
      expect(cm?.value).toBe('100')
      expect(km?.value).toBe('0.001')
    })

    it('converts generic units (mass)', () => {
      const res = convertGeneric(1, 'kg', massUnits)
      const g = res.find((u) => u.key === 'g')
      const jin = res.find((u) => u.key === 'jin')
      expect(g?.value).toBe('1000')
      expect(jin?.value).toBe('2')
    })

    it('calculates currency exchange rates', () => {
      const res = calculateExchangeRate(100, 'USD', 'CNY')
      expect(parseFloat(res)).toBe(724)
    })
  })

  describe('Tools Utilities', () => {
    it('converts numbers to financial uppercase Chinese', () => {
      expect(numberToChinese(0)).toBe('零元整')
      expect(numberToChinese(100)).toBe('壹佰元整')
      expect(numberToChinese(123.45)).toBe('壹佰贰拾叁元肆角伍分')
    })

    it('calculates BMI and status', () => {
      const normal = calculateBmi(175, 65)
      expect(normal.status).toBe('正常')

      const thin = calculateBmi(180, 50)
      expect(thin.status).toBe('偏瘦')

      const overweight = calculateBmi(170, 80)
      expect(overweight.status).toBe('超重')
    })

    it('calculates date intervals and offsets', () => {
      const interval = calculateDateResult('interval', '2025-01-01', '2025-01-11', 0)
      expect(interval).toBe('相差 10 天')

      const offset = calculateDateResult('offset', '2025-01-01', '', 10)
      expect(offset).toBe('结果日期: 2025-01-11')
    })

    it('converts temperature', () => {
      const res = convertTemperature(0, 'c')
      expect(res[0]?.value).toBe('0.00')
      expect(res[1]?.value).toBe('32.00')
      expect(res[2]?.value).toBe('273.15')
    })

    it('converts numerical bases', () => {
      const res = convertBase('15', 'dec')
      expect(res[0]?.value).toBe('1111')
      expect(res[1]?.value).toBe('17')
      expect(res[2]?.value).toBe('15')
      expect(res[3]?.value).toBe('F')
    })
  })
})
