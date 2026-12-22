import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchRealWeather } from '../widgets/weather/services/openMeteo'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

const place = { name: 'Shanghai', latitude: 31.23, longitude: 121.47 }
const forecast = {
  current: {
    temperature_2m: 21.4,
    relative_humidity_2m: 61,
    apparent_temperature: 20.1,
    is_day: 1,
    weather_code: 0,
    wind_speed_10m: 8,
    wind_direction_10m: 90,
  },
  hourly: { time: [], temperature_2m: [], weather_code: [] },
  daily: {
    time: [],
    weather_code: [],
    temperature_2m_max: [],
    temperature_2m_min: [],
  },
}

describe('Open-Meteo degradation behavior', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keeps forecast data usable when the optional air-quality request fails', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('geocoding-api.')) return jsonResponse({ results: [place] })
      if (url.includes('/air-quality')) return jsonResponse({}, 503)
      return jsonResponse(forecast)
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await fetchRealWeather('上海')

    expect(result.data.temp).toBe(21)
    expect(result.data.aqi).toBe(35)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('reports a missing city and stops before requesting forecast data', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ results: [] }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchRealWeather('不存在的城市')).rejects.toThrow('未找到城市：不存在的城市')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reports malformed required forecast data instead of returning partial output', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) =>
      String(input).includes('geocoding-api.')
        ? jsonResponse({ results: [place] })
        : jsonResponse({ current: null }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchRealWeather('上海')).rejects.toThrow('天气数据格式异常')
  })
})
