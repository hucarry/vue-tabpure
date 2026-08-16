export function evaluateExpression(expr: string): string {
  try {
    // Evaluate basic arithmetic expression safely
    const sanitized = expr
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/%/g, '/100')

    if (!sanitized.trim()) return '0'

    // Disallow dangerous expressions
    if (/[^0-9+\-*/().%\s]/.test(sanitized)) {
      return '错误'
    }

    const res = new Function(`return (${sanitized})`)()
    if (res === null || res === undefined || isNaN(res) || !isFinite(res)) {
      return '错误'
    }
    return Number(res.toFixed(8)).toString()
  } catch (e) {
    return '错误'
  }
}
