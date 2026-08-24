export interface LoanResult {
  monthlyPay: string
  totalInterest: string
  totalRepay: string
  type: string
}

export function calculateLoan(
  type: 'principal_interest' | 'principal',
  amountInWan: number,
  termYears: number,
  annualRatePct: number,
): LoanResult {
  const principalVal = amountInWan * 10000
  const months = termYears * 12
  const monthlyRate = annualRatePct / 100 / 12

  if (principalVal <= 0 || months <= 0) {
    return { monthlyPay: '0', totalInterest: '0', totalRepay: '0', type: '' }
  }

  if (type === 'principal_interest') {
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
}
