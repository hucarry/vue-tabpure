export interface TaxResult {
  taxPaid: string
  afterTax: string
  rate: string
}

export function calculateTax(
  taxIncome: number,
  taxThreshold: number = 5000,
  taxInsurance: number = 0,
  taxSpecialDeductions: number = 0,
): TaxResult {
  const taxable = taxIncome - taxThreshold - taxInsurance - taxSpecialDeductions
  if (taxable <= 0) {
    return {
      taxPaid: '0.00',
      afterTax: (taxIncome - taxInsurance).toFixed(2),
      rate: '0%',
    }
  }

  // Monthly progressive tax rates (China 2019 standards)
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
  const afterTaxVal = taxIncome - taxInsurance - taxPaidVal

  return {
    taxPaid: Math.max(0, taxPaidVal).toFixed(2),
    afterTax: afterTaxVal.toFixed(2),
    rate: `${Math.round(rate * 100)}%`,
  }
}
