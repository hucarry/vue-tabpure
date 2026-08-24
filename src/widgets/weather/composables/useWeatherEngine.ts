import { ref, computed } from 'vue'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import type { WeatherCityData, WeatherCondition } from '../types'
import { defaultWeatherDatabase, generateDynamicWeather } from '../data/mockWeather'

export function useWeatherEngine(widgetId?: string) {
  const activeCity = useWidgetStorage('itab-weather-city', '北京', {
    widgetId,
  })

  const database = ref<Record<string, WeatherCityData>>(
    JSON.parse(JSON.stringify(defaultWeatherDatabase)),
  )

  const searchCityInput = ref('')
  const isSearching = ref(false)

  const defaultWeatherData = computed<WeatherCityData>(() => {
    const data = database.value[activeCity.value] || database.value['北京']
    return data || defaultWeatherDatabase['北京']!
  })

  function searchCity() {
    const query = searchCityInput.value.trim()
    if (!query) return

    if (!database.value[query]) {
      database.value[query] = generateDynamicWeather(query)
    }

    activeCity.value = query
    searchCityInput.value = ''
    isSearching.value = false
  }

  const weatherThemeClass = computed(() => {
    const temp = defaultWeatherData.value.temp
    if (temp <= 10) return 'theme-freezing'
    if (temp <= 20) return 'theme-cool'
    if (temp <= 28) return 'theme-warm'
    if (temp <= 34) return 'theme-hot'
    return 'theme-scorching'
  })

  function getWeatherIcon(cond: WeatherCondition) {
    switch (cond) {
      case 'sunny':
        return 'wb_sunny'
      case 'cloudy':
        return 'cloud'
      case 'rainy':
        return 'water_drop'
      case 'snowy':
        return 'ac_unit'
      default:
        return 'wb_sunny'
    }
  }

  return {
    activeCity,
    searchCityInput,
    isSearching,
    defaultWeatherData,
    weatherThemeClass,
    searchCity,
    getWeatherIcon,
  }
}
