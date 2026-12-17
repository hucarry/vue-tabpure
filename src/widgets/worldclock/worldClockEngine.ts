export interface WorldCityOption {
  id: string
  name: string
  timeZone: string
  flag: string
}

export interface WorldClockState {
  cities: string[]
  hour24: boolean
}

export interface FormattedCityTime {
  id: string
  name: string
  flag: string
  timeText: string
  dateText: string
  isDaytime: boolean
}

export const WORLD_CITIES: WorldCityOption[] = [
  { id: 'shanghai', name: '上海', timeZone: 'Asia/Shanghai', flag: '🇨🇳' },
  { id: 'tokyo', name: '东京', timeZone: 'Asia/Tokyo', flag: '🇯🇵' },
  { id: 'london', name: '伦敦', timeZone: 'Europe/London', flag: '🇬🇧' },
  { id: 'newyork', name: '纽约', timeZone: 'America/New_York', flag: '🇺🇸' },
  { id: 'paris', name: '巴黎', timeZone: 'Europe/Paris', flag: '🇫🇷' },
  { id: 'sydney', name: '悉尼', timeZone: 'Australia/Sydney', flag: '🇦🇺' },
  { id: 'singapore', name: '新加坡', timeZone: 'Asia/Singapore', flag: '🇸🇬' },
  { id: 'losangeles', name: '洛杉矶', timeZone: 'America/Los_Angeles', flag: '🇺🇸' },
]

export function getCityOption(id: string): WorldCityOption {
  return WORLD_CITIES.find((c) => c.id === id) ?? WORLD_CITIES[0]!
}

export function formatCityTime(
  city: WorldCityOption,
  now: Date = new Date(),
  hour24 = true,
): FormattedCityTime {
  const timeText = new Intl.DateTimeFormat('zh-CN', {
    timeZone: city.timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: !hour24,
  }).format(now)

  const dateText = new Intl.DateTimeFormat('zh-CN', {
    timeZone: city.timeZone,
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  }).format(now)

  const hourNum = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: city.timeZone,
      hour: '2-digit',
      hour12: false,
    }).format(now),
  )

  return {
    id: city.id,
    name: city.name,
    flag: city.flag,
    timeText,
    dateText,
    isDaytime: hourNum >= 6 && hourNum < 19,
  }
}
