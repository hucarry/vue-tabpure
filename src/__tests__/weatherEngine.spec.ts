import { describe, it, expect } from 'vitest'
import {
  generateDynamicWeather,
  defaultWeatherDatabase,
} from '../widgets/weather/data/mockWeather'
import { useWeatherEngine } from '../widgets/weather/composables/useWeatherEngine'

describe('Weather Engine Tests', () => {
  it('generates dynamic weather data for unlisted cities with valid structures', () => {
    const generated = generateDynamicWeather('三亚')
    expect(generated.temp).toBeGreaterThanOrEqual(18)
    expect(['sunny', 'cloudy', 'rainy', 'snowy']).toContain(generated.condition)
    expect(generated.hourly).toHaveLength(5)
    expect(generated.forecast).toHaveLength(7)
  })

  it('maps weather conditions to correct Material icons', () => {
    const engine = useWeatherEngine('test-weather-id')
    expect(engine.getWeatherIcon('sunny')).toBe('wb_sunny')
    expect(engine.getWeatherIcon('cloudy')).toBe('cloud')
    expect(engine.getWeatherIcon('rainy')).toBe('water_drop')
    expect(engine.getWeatherIcon('snowy')).toBe('ac_unit')
  })

  it('fetches existing city data and handles dynamic search fallback', () => {
    const engine = useWeatherEngine('test-weather-id')
    engine.activeCity.value = '上海'
    expect(engine.defaultWeatherData.value.temp).toBe(defaultWeatherDatabase['上海']!.temp)

    engine.searchCityInput.value = '拉萨'
    engine.searchCity()
    expect(engine.activeCity.value).toBe('拉萨')
    expect(engine.defaultWeatherData.value).toBeDefined()
    expect(engine.searchCityInput.value).toBe('')
  })
})
