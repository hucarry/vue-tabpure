export const relativeMap: Record<string, string> = {
  我: '自己',
  我的爸爸: '爸爸',
  我的妈妈: '妈妈',
  我的哥哥: '哥哥',
  我的弟弟: '弟弟',
  我的姐姐: '姐姐',
  我的妹妹: '妹妹',
  我的老公: '老公',
  我的老婆: '老婆',
  我的儿子: '儿子',
  我的女儿: '女儿',
  我的爸爸的爸爸: '爷爷',
  我的爸爸的妈妈: '奶奶',
  我的爸爸的哥哥: '伯父',
  我的爸爸的弟弟: '叔叔',
  我的爸爸的姐姐: '姑姑',
  我的爸爸的妹妹: '姑姑',
  我的妈妈的爸爸: '外公',
  我的妈妈的妈妈: '外婆',
  我的妈妈的哥哥: '舅舅',
  我的妈妈的弟弟: '舅舅',
  我的妈妈的姐姐: '姨妈',
  我的妈妈的妹妹: '姨妈',
  我的老公的爸爸: '公公',
  我的老公的妈妈: '婆婆',
  我的老婆的爸爸: '岳父',
  我的老婆的妈妈: '岳母',
  我的儿子的儿子: '孙子',
  我的儿子的女儿: '孙女',
  我的女儿的儿子: '外孙',
  My_daughter_daughter: '外孙女',
  我的女儿的女儿: '外孙女',
  我的爸爸的爸爸的爸爸: '太爷爷',
  我的爸爸的爸爸的妈妈: '太奶奶',
  我的爸爸的爸爸的姐姐: '姑奶奶',
  我的爸爸的爸爸的妹妹: '姑奶奶',
}

export function handleRelativeStep(
  currentExpr: string,
  relation: string,
): { expression: string; result: string } {
  let expression = currentExpr
  if (relation === 'AC') {
    expression = '我'
  } else if (relation === 'DEL') {
    const parts = expression.split('的')
    if (parts.length > 1) {
      parts.pop()
      expression = parts.join('的')
    } else {
      expression = '我'
    }
  } else if (relation === '=') {
    // Keep current expression
  } else {
    if (expression === '我') {
      expression = `我的${relation}`
    } else {
      expression += `的${relation}`
    }
  }

  const result = relativeMap[expression] || '关系太遥远，理不清了'
  return { expression, result }
}
