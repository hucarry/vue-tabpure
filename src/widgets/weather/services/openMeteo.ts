import { fetchWithRetry } from '../../../utils/fetchWithRetry'
import type {
  WeatherCityData,
  WeatherCondition,
  WeatherForecastItem,
  WeatherHourlyItem,
} from '../types'

interface GeoResponse {
  results?: Array<{
    name: string
    latitude: number
    longitude: number
  }>
}

interface ForecastResponse {
  current?: {
    temperature_2m: number
    relative_humidity_2m: number
    apparent_temperature: number
    is_day: number
    weather_code: number
    wind_speed_10m: number
    wind_direction_10m: number
  }
  hourly?: {
    time: string[]
    temperature_2m: number[]
    weather_code: number[]
  }
  daily?: {
    time: string[]
    weather_code: number[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    uv_index_max?: number[]
  }
}

interface AirQualityResponse {
  current?: {
    us_aqi?: number
  }
}

function mapWmoCode(code: number, isDay = true): { condition: WeatherCondition; cn: string } {
  if (code === 0) return { condition: 'sunny', cn: isDay ? '晴' : '晴夜' }
  if (code === 1 || code === 2) return { condition: 'cloudy', cn: '多云' }
  if (code === 3) return { condition: 'cloudy', cn: '阴' }
  if (code === 45 || code === 48) return { condition: 'cloudy', cn: '大雾' }
  if ([51, 53, 55, 61, 80].includes(code)) return { condition: 'rainy', cn: '小雨' }
  if (code === 63 || code === 81) return { condition: 'rainy', cn: '中雨' }
  if (code === 65 || code === 82) return { condition: 'rainy', cn: '暴雨' }
  if ([95, 96, 99].includes(code)) return { condition: 'rainy', cn: '雷暴' }
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { condition: 'snowy', cn: '降雪' }
  return { condition: 'cloudy', cn: '多云' }
}

function formatWind(speedKmh: number, deg: number): string {
  const dirs = ['北风', '东北风', '东风', '东南风', '南风', '西南风', '西风', '西北风']
  const dir = dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8] ?? '微风'
  if (speedKmh < 2) return '微风'
  const limits = [5, 11, 19, 28, 38, 49, 61, 74, 88, 102, 117]
  let level = 1
  while (level <= limits.length && speedKmh > limits[level - 1]!) level++
  return `${dir} ${level}级`
}

function formatAqiText(aqi: number): string {
  if (aqi <= 50) return '优'
  if (aqi <= 100) return '良'
  if (aqi <= 150) return '轻度'
  if (aqi <= 200) return '中度'
  return '重度'
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export async function fetchRealWeather(
  city: string,
  signal?: AbortSignal,
): Promise<{
  resolvedName: string
  data: WeatherCityData
}> {
  const geo = await fetchWithRetry<GeoResponse>(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=zh&format=json`,
    { signal },
    { timeout: 6000, retries: 1 },
  )

  const place = geo.results?.[0]
  if (!place) throw new Error(`未找到城市：${city}`)

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m` +
    `&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max&timezone=auto&forecast_days=7`

  const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${place.latitude}&longitude=${place.longitude}&current=us_aqi`

  const [forecast, air] = await Promise.all([
    fetchWithRetry<ForecastResponse>(forecastUrl, { signal }, { timeout: 8000, retries: 1 }),
    fetchWithRetry<AirQualityResponse>(aqiUrl, { signal }, { timeout: 6000, retries: 0 }).catch(
      () => ({ current: { us_aqi: 35 } }),
    ),
  ])

  const cur = forecast.current
  if (!cur) throw new Error('天气数据格式异常')

  const isDay = cur.is_day === 1
  const currentCond = mapWmoCode(cur.weather_code, isDay)
  const aqi = Math.round(air.current?.us_aqi ?? 35)

  // Pick next 5 3-hour intervals starting from current hour
  const nowHour = new Date().getHours()
  const hourly: WeatherHourlyItem[] = []
  const hTimes = forecast.hourly?.time ?? []
  const hTemps = forecast.hourly?.temperature_2m ?? []
  const hCodes = forecast.hourly?.weather_code ?? []
  const startIdx = Math.max(
    0,
    hTimes.findIndex((t) => Number(t.slice(11, 13)) >= nowHour),
  )
  for (let offset = 1; offset <= 13 && hourly.length < 5; offset += 3) {
    const idx = startIdx + offset
    if (idx >= hTimes.length) break
    const hr = Number(hTimes[idx]!.slice(11, 13))
    const mapped = mapWmoCode(hCodes[idx] ?? 0, hr >= 6 && hr < 19)
    hourly.push({
      time: `${hr}时`,
      temp: Math.round(hTemps[idx] ?? cur.temperature_2m),
      icon: mapped.condition,
    })
  }

  // 7-day forecast
  const dailyForecast: WeatherForecastItem[] = []
  const dTimes = forecast.daily?.time ?? []
  const dCodes = forecast.daily?.weather_code ?? []
  const dMax = forecast.daily?.temperature_2m_max ?? []
  const dMin = forecast.daily?.temperature_2m_min ?? []
  for (let i = 0; i < Math.min(7, dTimes.length); i++) {
    const d = new Date(`${dTimes[i]}T12:00:00`)
    const dayName = i === 0 ? `${WEEKDAYS[d.getDay()]} (今天)` : (WEEKDAYS[d.getDay()] ?? '')
    const mapped = mapWmoCode(dCodes[i] ?? 0, true)
    dailyForecast.push({
      day: dayName,
      temp: `${Math.round(dMin[i] ?? 0)}° / ${Math.round(dMax[i] ?? 0)}°`,
      condition: mapped.condition,
      conditionCn: mapped.cn,
    })
  }

  return {
    resolvedName: place.name || city,
    data: {
      temp: Math.round(cur.temperature_2m),
      condition: currentCond.condition,
      conditionCn: currentCond.cn,
      humidity: `${Math.round(cur.relative_humidity_2m)}%`,
      wind: formatWind(cur.wind_speed_10m, cur.wind_direction_10m),
      aqi,
      aqiText: formatAqiText(aqi),
      feelsLike: Math.round(cur.apparent_temperature),
      uvIndex: Math.round(forecast.daily?.uv_index_max?.[0] ?? 3),
      isDay,
      updatedAt: Date.now(),
      hourly,
      forecast: dailyForecast,
    },
  }
}
