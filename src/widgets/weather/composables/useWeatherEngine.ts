import { ref, computed, getCurrentScope, onScopeDispose, watch } from 'vue'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import { useWidgetContext } from '../../../composables/useWidgetRuntime'
import type { WeatherCityData, WeatherCondition } from '../types'
import { defaultWeatherDatabase, generateDynamicWeather } from '../data/mockWeather'
import { fetchRealWeather } from '../services/openMeteo'

const CACHE_TTL_MS = 20 * 60 * 1000

export function useWeatherEngine(widgetId?: string) {
  const isPreview = useWidgetContext()?.preview ?? false
  const activeCity = useWidgetStorage('itab-weather-city', '北京', {
    widgetId,
  })
  const liveCache = useWidgetStorage<Record<string, WeatherCityData>>(
    'itab-weather-live-cache',
    {},
    { widgetId },
  )

  const database = ref<Record<string, WeatherCityData>>(
    JSON.parse(JSON.stringify(defaultWeatherDatabase)),
  )

  const searchCityInput = ref('')
  const isSearching = ref(false)
  const isLoading = ref(false)
  const errorMessage = ref('')
  let requestController: AbortController | undefined

  const defaultWeatherData = computed<WeatherCityData>(() => {
    const city = activeCity.value
    const live = liveCache.value[city]
    if (live) return live
    const data = database.value[city] || database.value['北京']
    return data || defaultWeatherDatabase['北京']!
  })

  async function refreshWeather(city = activeCity.value, force = false) {
    if (isPreview) return
    const target = city.trim()
    if (!target) return
    const cached = liveCache.value[target]
    if (!force && cached?.updatedAt && Date.now() - cached.updatedAt < CACHE_TTL_MS) {
      return
    }
    isLoading.value = true
    errorMessage.value = ''
    requestController?.abort()
    const controller = new AbortController()
    requestController = controller
    try {
      const { resolvedName, data } = await fetchRealWeather(target, controller.signal)
      const next = { ...liveCache.value, [target]: data }
      if (resolvedName && resolvedName !== target) {
        next[resolvedName] = data
      }
      liveCache.value = next
    } catch (err) {
      if (!controller.signal.aborted) {
        errorMessage.value = err instanceof Error ? err.message : '天气获取失败'
      }
    } finally {
      if (requestController === controller) {
        requestController = undefined
        isLoading.value = false
      }
    }
  }

  function searchCity() {
    const query = searchCityInput.value.trim()
    if (!query) return

    if (!database.value[query] && !liveCache.value[query]) {
      database.value[query] = generateDynamicWeather(query)
    }

    activeCity.value = query
    searchCityInput.value = ''
    isSearching.value = false
    void refreshWeather(query, true)
  }

  if (getCurrentScope()) {
    watch(
      activeCity,
      (city) => {
        void refreshWeather(city, false)
      },
      { immediate: true },
    )
    onScopeDispose(() => requestController?.abort())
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
    isLoading,
    errorMessage,
    defaultWeatherData,
    weatherThemeClass,
    searchCity,
    refreshWeather,
    getWeatherIcon,
  }
}
