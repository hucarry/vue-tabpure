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
  hourly: WeatherHourlyItem[]
  forecast: WeatherForecastItem[]
}
