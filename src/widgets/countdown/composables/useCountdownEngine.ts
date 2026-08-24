import type { CountdownSettings } from '../types'

export function calculateDays(targetDateStr: string, repeat: string) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let target = new Date(targetDateStr)
  target.setHours(0, 0, 0, 0)

  if (repeat !== 'none') {
    if (repeat === 'yearly') {
      const next = new Date(target)
      next.setFullYear(today.getFullYear())
      if (next.getTime() < today.getTime()) {
        next.setFullYear(today.getFullYear() + 1)
      }
      target = next
    } else if (repeat === 'monthly') {
      const next = new Date(target)
      next.setFullYear(today.getFullYear())
      next.setMonth(today.getMonth())
      if (next.getTime() < today.getTime()) {
        next.setMonth(today.getMonth() + 1)
      }
      target = next
    } else if (repeat === 'weekly') {
      const next = new Date(today)
      const currentDay = today.getDay()
      const targetDay = target.getDay()
      let diffDays = targetDay - currentDay
      if (diffDays <= 0) {
        diffDays += 7
      }
      next.setDate(today.getDate() + diffDays)
      target = next
    }
  }

  const timeDiff = target.getTime() - today.getTime()
  const daysDiff = Math.round(timeDiff / (24 * 3600 * 1000))

  if (daysDiff === 0) {
    return { value: 0, label: '今天', type: 'today' }
  } else if (daysDiff < 0) {
    return { value: Math.abs(daysDiff), label: '天', type: 'memorial' }
  } else {
    return { value: daysDiff, label: '天', type: 'countdown' }
  }
}

export function getBackgroundStyle(s: CountdownSettings) {
  if (s.backgroundType === 'image') {
    return {
      background: s.backgroundImage || 'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
    }
  }
  return {
    backgroundColor: s.backgroundColor || '#ffffff',
  }
}

export function getThemeIcon(s: CountdownSettings) {
  const name = s.eventName || ''
  if (
    s.themeType === 'love' ||
    name.includes('爱') ||
    name.includes('婚') ||
    name.includes('相识')
  ) {
    return 'favorite'
  }
  if (name.includes('工资') || name.includes('钱') || name.includes('税') || name.includes('薪')) {
    return 'payments'
  }
  if (name.includes('考') || name.includes('学') || name.includes('课') || name.includes('读')) {
    return 'school'
  }
  if (name.includes('假') || name.includes('玩') || name.includes('旅') || name.includes('休')) {
    return 'beach_access'
  }
  if (name.includes('年') || name.includes('节') || name.includes('诞') || name.includes('春')) {
    return 'celebration'
  }
  if (name.includes('生') || name.includes('日')) {
    return 'cake'
  }
  return 'calendar_today'
}

export function getCalendarData() {
  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth()

  const firstDay = new Date(year, month, 1)
  const startDayOfWeek = firstDay.getDay()
  const totalDays = new Date(year, month + 1, 0).getDate()

  const days = []
  const prevMonthDays = new Date(year, month, 0).getDate()
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    days.push({
      day: prevMonthDays - i,
      isCurrentMonth: false,
      isToday: false,
    })
  }

  for (let d = 1; d <= totalDays; d++) {
    days.push({
      day: d,
      isCurrentMonth: true,
      isToday: d === today.getDate(),
    })
  }

  const remaining = 42 - days.length
  for (let i = 1; i <= remaining; i++) {
    days.push({
      day: i,
      isCurrentMonth: false,
      isToday: false,
    })
  }

  return {
    year,
    month: month + 1,
    days,
  }
}
