export interface HabitItem {
  id: string
  title: string
  icon: string
  completedDates: string[]
}

export interface HabitsState {
  items: HabitItem[]
}

export function getDateKey(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function getDefaultHabits(): HabitItem[] {
  return [
    { id: 'water', title: '喝水 8 杯', icon: '💧', completedDates: [] },
    { id: 'read', title: '阅读 20 分钟', icon: '📖', completedDates: [] },
    { id: 'exercise', title: '运动拉伸', icon: '🏃', completedDates: [] },
  ]
}

export function isHabitDoneOnDate(habit: HabitItem, dateKey: string): boolean {
  return habit.completedDates.includes(dateKey)
}

export function toggleHabitDate(habit: HabitItem, dateKey: string): HabitItem {
  const exists = habit.completedDates.includes(dateKey)
  return {
    ...habit,
    completedDates: exists
      ? habit.completedDates.filter((d) => d !== dateKey)
      : [...habit.completedDates, dateKey],
  }
}

export function computeHabitStreak(habit: HabitItem, today: Date = new Date()): number {
  const set = new Set(habit.completedDates)
  let streak = 0
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (!set.has(getDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
  }
  while (set.has(getDateKey(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}
