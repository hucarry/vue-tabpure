/**
 * Manifest V3 CSP Compliant Arithmetic Expression Evaluator
 * Replaces eval/new Function with a pure Recursive Descent Parser.
 */

export function evaluateExpression(expr: string): string {
  try {
    if (!expr || !expr.trim()) return '0'

    // Replace display operators
    const cleaned = expr.replace(/×/g, '*').replace(/÷/g, '/')

    // Disallow invalid characters
    if (/[^0-9+\-*/().%\s]/.test(cleaned)) {
      return '错误'
    }

    // Tokenize
    const tokens: string[] = []
    let i = 0
    while (i < cleaned.length) {
      const ch = cleaned.charAt(i)
      if (/\s/.test(ch)) {
        i++
        continue
      }
      if (/[0-9.]/.test(ch)) {
        let numStr = ''
        let hasDot = false
        while (i < cleaned.length && /[0-9.]/.test(cleaned.charAt(i))) {
          const nextCh = cleaned.charAt(i)
          if (nextCh === '.') {
            if (hasDot) return '错误'
            hasDot = true
          }
          numStr += nextCh
          i++
        }
        tokens.push(numStr)
      } else if ('+-*/()%'.includes(ch)) {
        tokens.push(ch)
        i++
      } else {
        return '错误'
      }
    }

    if (tokens.length === 0) return '0'

    let pos = 0
    function peek(): string | undefined {
      return tokens[pos]
    }
    function consume(): string {
      return tokens[pos++] ?? ''
    }

    function parseExpression(): number {
      let value = parseTerm()
      while (peek() === '+' || peek() === '-') {
        const op = consume()
        const nextTerm = parseTerm()
        if (op === '+') value += nextTerm
        else value -= nextTerm
      }
      return value
    }

    function parseTerm(): number {
      let value = parseFactor()
      while (peek() === '*' || peek() === '/') {
        const op = consume()
        const nextFactor = parseFactor()
        if (op === '*') {
          value *= nextFactor
        } else {
          if (nextFactor === 0) throw new Error('Division by zero')
          value /= nextFactor
        }
      }
      return value
    }

    function parseFactor(): number {
      // Unary +/-
      if (peek() === '+') {
        consume()
        return parseFactor()
      }
      if (peek() === '-') {
        consume()
        return -parseFactor()
      }

      let value = parsePrimary()
      // Postfix percentage: e.g. 50% = 0.5
      while (peek() === '%') {
        consume()
        value /= 100
      }
      return value
    }

    function parsePrimary(): number {
      const t = peek()
      if (!t) throw new Error('Unexpected end of expression')
      if (t === '(') {
        consume() // consume '('
        const val = parseExpression()
        if (consume() !== ')') throw new Error('Mismatched parentheses')
        return val
      }
      if (/^[0-9]/.test(t) || t.startsWith('.')) {
        const num = parseFloat(consume())
        if (isNaN(num)) throw new Error('Invalid number')
        return num
      }
      throw new Error(`Unexpected token: ${t}`)
    }

    const result = parseExpression()
    if (pos !== tokens.length) {
      return '错误'
    }
    if (isNaN(result) || !isFinite(result)) {
      return '错误'
    }

    // Format precision cleanly without trailing zeroes
    const rounded = Number(result.toFixed(8))
    return rounded.toString()
  } catch {
    return '错误'
  }
}
