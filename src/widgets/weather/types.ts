export type WeatherCondition = 'sunny' | 'cloudy' | 'rainy' | 'snowy'

export interface WeatherHourlyItem {
  time: string
  temp: number
  icon: WeatherCondition
}

export interface WeatherForecastItem {
  day: string
  temp: string
  condition: WeatherCondition
  conditionCn: string
}

export interface WeatherCityData {
  temp: number
  condition: WeatherCondition
  conditionCn: string
  humidity: string
  wind: string
  aqi: number
  aqiText: string
  feelsLike?: number
  uvIndex?: number
  isDay?: boolean
  updatedAt?: number
  hourly: WeatherHourlyItem[]
  forecast: WeatherForecastItem[]
}
