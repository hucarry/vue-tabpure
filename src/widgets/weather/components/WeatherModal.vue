<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { WeatherCityData, WeatherCondition } from '../types'
import type { useWeatherEngine } from '../composables/useWeatherEngine'
import {
  useWeatherParticleEngine,
  type WeatherSceneType,
} from '../composables/useWeatherParticleEngine'
import WeatherAnimatedIcon from './WeatherAnimatedIcon.vue'

const props = defineProps<{
  show: boolean
  activeCity: string
  weatherData: WeatherCityData
  themeClass: string
  engine: ReturnType<typeof useWeatherEngine>
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
}>()

const isCityNotFound = computed(() => props.engine.errorMessage.value.startsWith('未找到城市'))

const drawerRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const particleEngine = useWeatherParticleEngine(drawerRef, canvasRef)

function toScene(cond: WeatherCondition, condCn?: string, isDay = true): WeatherSceneType {
  if (!isDay && cond === 'sunny') return 'clearNight'
  if (condCn?.includes('晴夜')) return 'clearNight'
  if (condCn?.includes('雷')) return 'thunderstorm'
  if (condCn?.includes('暴雨') || condCn?.includes('大雨')) return 'heavyRain'
  if (condCn?.includes('雾') || condCn?.includes('霾')) return 'fog'
  if (condCn?.includes('阴')) return 'overcast'
  if (condCn?.includes('风')) return 'windy'
  switch (cond) {
    case 'sunny':
      return 'sunny'
    case 'cloudy':
      return 'cloudy'
    case 'rainy':
      return 'lightRain'
    case 'snowy':
      return 'snow'
    default:
      return 'sunny'
  }
}

const scene = computed<WeatherSceneType>(() =>
  toScene(
    props.weatherData.condition,
    props.weatherData.conditionCn,
    props.weatherData.isDay ?? true,
  ),
)

const sceneGradient = computed(() => {
  switch (scene.value) {
    case 'sunny':
      return 'linear-gradient(155deg, #0284c7 0%, #0ea5e9 52%, #38bdf8 100%)'
    case 'cloudy':
      return 'linear-gradient(155deg, #2563eb 0%, #3b82f6 50%, #60a5fa 100%)'
    case 'overcast':
      return 'linear-gradient(155deg, #334155 0%, #475569 55%, #64748b 100%)'
    case 'lightRain':
      return 'linear-gradient(155deg, #1e3a8a 0%, #2563eb 52%, #475569 100%)'
    case 'heavyRain':
      return 'linear-gradient(155deg, #0f172a 0%, #1e3a5f 55%, #334155 100%)'
    case 'thunderstorm':
      return 'linear-gradient(155deg, #090d16 0%, #1e1b4b 52%, #312e81 100%)'
    case 'snow':
      return 'linear-gradient(155deg, #334155 0%, #526680 50%, #7c93ad 100%)'
    case 'windy':
      return 'linear-gradient(155deg, #0f766e 0%, #0d9488 52%, #14b8a6 100%)'
    case 'fog':
      return 'linear-gradient(155deg, #52525b 0%, #71717a 52%, #9ca3af 100%)'
    case 'clearNight':
      return 'linear-gradient(155deg, #020617 0%, #0f172a 52%, #1e1b4b 100%)'
  }
})

function handleDrawerMouseMove(e: MouseEvent) {
  const el = drawerRef.value
  if (!el || isCityNotFound.value) return
  const rect = el.getBoundingClientRect()
  particleEngine.setPointer(e.clientX - rect.left, e.clientY - rect.top, true)
}

function handleDrawerMouseLeave() {
  particleEngine.setPointer(0, 0, false)
}

watch(
  () => [props.show, isCityNotFound.value] as const,
  async ([visible, notFound]) => {
    if (!visible || notFound) {
      particleEngine.stop()
      return
    }
    await nextTick()
    requestAnimationFrame(() => {
      if (!props.show || isCityNotFound.value) return
      particleEngine.start(scene.value)
      particleEngine.observe()
    })
  },
)

watch(scene, (next) => {
  if (props.show && !isCityNotFound.value) particleEngine.setWeather(next)
})

function formatHour(raw: string) {
  const m = raw.match(/(上午|下午|晚上)?\s*(\d{1,2}):(\d{2})/)
  if (!m) return raw
  let hour = Number(m[2])
  if ((m[1] === '下午' || m[1] === '晚上') && hour < 12) hour += 12
  return `${hour}时`
}

function formatUv(uv?: number) {
  const val = uv ?? 3
  if (val <= 2) return `低 (${val})`
  if (val <= 5) return `中等 (${val})`
  if (val <= 7) return `高 (${val})`
  return `很强 (${val})`
}
</script>

<template>
  <Teleport to="body">
    <Transition name="panel-fade">
      <div
        v-if="props.show"
        class="weather-detail-overlay"
        @click.self="emit('update:show', false)"
      >
        <div
          ref="drawerRef"
          class="weather-detail-drawer"
          :class="[props.themeClass, { 'is-city-not-found': isCityNotFound }]"
          :style="!isCityNotFound ? { background: sceneGradient } : undefined"
          @mousemove="handleDrawerMouseMove"
          @mouseleave="handleDrawerMouseLeave"
        >
          <canvas
            v-show="!isCityNotFound"
            ref="canvasRef"
            class="drawer-weather-canvas"
            aria-hidden="true"
          />
          <!-- Drawer header -->
          <header class="drawer-header">
            <div class="drawer-city-search">
              <span class="material-symbols-outlined search-icon">search</span>
              <input
                v-model="props.engine.searchCityInput.value"
                type="text"
                placeholder="搜索城市 (例如：上海、成都、杭州)"
                @keydown.enter="props.engine.searchCity"
              />
              <button class="search-confirm-btn" type="button" @click="props.engine.searchCity">
                切换
              </button>
            </div>
            <button
              class="header-icon-btn"
              type="button"
              aria-label="刷新天气"
              :disabled="props.engine.isLoading.value"
              @click="props.engine.refreshWeather(props.activeCity, true)"
            >
              <span
                class="material-symbols-outlined"
                :class="{ spinning: props.engine.isLoading.value }"
              >
                refresh
              </span>
            </button>
            <button
              class="header-icon-btn"
              type="button"
              aria-label="关闭详情"
              @click="emit('update:show', false)"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </header>

          <p v-if="props.engine.errorMessage.value && !isCityNotFound" class="weather-error-tip">
            {{ props.engine.errorMessage.value }}（当前展示缓存数据）
          </p>

          <!-- Content scroll area -->
          <div class="drawer-body-wrap">
            <main class="drawer-content" :class="{ 'is-blurred': isCityNotFound }">
              <div class="main-display-center animate-fade-in">
                <div class="main-city-title">{{ props.activeCity }}</div>
                <div class="main-temp-display">
                  <span class="temp-val">{{ props.weatherData.temp }}</span>
                  <span class="temp-unit">°C</span>
                </div>
                <div class="main-condition-desc">
                  <WeatherAnimatedIcon :scene="scene" class="modal-animated-icon" />
                  {{ props.weatherData.conditionCn }}
                </div>
                <div class="main-air-quality">
                  <span class="aqi-tag"
                    >AQI {{ props.weatherData.aqi }} ({{ props.weatherData.aqiText }})</span
                  >
                </div>
              </div>

              <!-- Metrics grid -->
              <section class="metrics-grid">
                <div class="metric-card">
                  <span class="material-symbols-outlined metric-card-icon">water_drop</span>
                  <div class="metric-card-label">相对湿度</div>
                  <div class="metric-card-val">{{ props.weatherData.humidity }}</div>
                </div>
                <div class="metric-card">
                  <span class="material-symbols-outlined metric-card-icon">air</span>
                  <div class="metric-card-label">风向风速</div>
                  <div class="metric-card-val">{{ props.weatherData.wind }}</div>
                </div>
                <div class="metric-card">
                  <span class="material-symbols-outlined metric-card-icon">thermostat</span>
                  <div class="metric-card-label">体感温度</div>
                  <div class="metric-card-val">
                    {{ props.weatherData.feelsLike ?? props.weatherData.temp }}°C
                  </div>
                </div>
                <div class="metric-card">
                  <span class="material-symbols-outlined metric-card-icon">wb_sunny</span>
                  <div class="metric-card-label">紫外线指数</div>
                  <div class="metric-card-val">{{ formatUv(props.weatherData.uvIndex) }}</div>
                </div>
              </section>

              <!-- 24h hourly forecast -->
              <section class="hourly-forecast-section">
                <h3 class="section-title">逐小时预报</h3>
                <div class="hourly-scroll-box">
                  <div
                    v-for="(hour, idx) in props.weatherData.hourly"
                    :key="idx"
                    class="hourly-card"
                  >
                    <span class="hour-time">{{ formatHour(hour.time) }}</span>
                    <span class="material-symbols-outlined hour-icon">
                      {{ props.engine.getWeatherIcon(hour.icon) }}
                    </span>
                    <span class="hour-temp">{{ hour.temp }}°</span>
                  </div>
                </div>
              </section>

              <!-- 7-day forecast -->
              <section class="week-forecast-section">
                <h3 class="section-title">未来 7 天天气预报</h3>
                <div class="week-forecast-list">
                  <div v-for="(day, idx) in props.weatherData.forecast" :key="idx" class="week-row">
                    <span class="week-day-name">{{ day.day }}</span>
                    <span class="week-cond-desc">
                      <span class="material-symbols-outlined week-icon">
                        {{ props.engine.getWeatherIcon(day.condition) }}
                      </span>
                      {{ day.conditionCn }}
                    </span>
                    <span class="week-temp-range">{{ day.temp }}</span>
                  </div>
                </div>
              </section>
            </main>
            <div v-if="isCityNotFound" class="city-not-found-overlay" role="status">
              <div class="city-not-found-card">
                <span class="material-symbols-outlined city-not-found-icon" aria-hidden="true">
                  location_off
                </span>
                <div class="city-not-found-title">{{ props.engine.errorMessage.value }}</div>
                <div class="city-not-found-desc">
                  请检查城市名称后重新搜索，如：上海、成都、杭州
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.weather-detail-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  justify-content: flex-end;
  z-index: 10000;
}

.weather-detail-drawer {
  width: 100%;
  max-width: 420px;
  height: 100%;
  color: #ffffff;
  display: flex;
  flex-direction: column;
  box-shadow: -10px 0 30px rgba(0, 0, 0, 0.3);
  position: relative;
  transition: background 240ms ease;
}
.weather-detail-drawer.is-city-not-found {
  background: linear-gradient(165deg, rgba(24, 32, 46, 0.96), rgba(15, 23, 42, 0.98)) !important;
}
.drawer-weather-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}
.drawer-header,
.weather-error-tip,
.drawer-body-wrap {
  position: relative;
  z-index: 1;
}
.modal-animated-icon {
  width: 28px;
  height: 28px;
  flex: none;
}
.drawer-body-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.drawer-content.is-blurred {
  filter: blur(10px) brightness(0.45);
  opacity: 0.42;
  pointer-events: none;
  user-select: none;
}
.city-not-found-overlay {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: grid;
  place-items: center;
  padding: 24px;
}
.city-not-found-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
  padding: 24px 22px;
  max-width: 300px;
  border-radius: 20px;
  background: rgba(15, 23, 42, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.32);
}
.city-not-found-icon {
  font-size: 36px !important;
  color: rgba(255, 255, 255, 0.85);
}
.city-not-found-title {
  font-size: 16px;
  font-weight: 600;
  color: #ffffff;
}
.city-not-found-desc {
  font-size: 12px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.68);
}

.drawer-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 18px 18px 10px;
}

.drawer-city-search {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  background: rgba(0, 0, 0, 0.16);
  border-radius: 12px;
  padding: 4px 8px;
}

.header-icon-btn {
  flex: none;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.16);
  color: #fff;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background 0.2s;
}
.header-icon-btn:hover {
  background: rgba(0, 0, 0, 0.3);
}
.header-icon-btn:disabled {
  opacity: 0.6;
  cursor: default;
}
.header-icon-btn .material-symbols-outlined {
  font-size: 18px;
}
.spinning {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.weather-error-tip {
  margin: 0 20px 6px;
  padding: 6px 10px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.22);
  font-size: 12px;
  opacity: 0.92;
}
.search-icon {
  font-size: 18px !important;
  opacity: 0.7;
}
.drawer-city-search:focus-within {
  background: rgba(0, 0, 0, 0.24);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.35);
}
.drawer-city-search input {
  background: transparent;
  border: 0;
  outline: 0;
  color: #fff;
  font-size: 13px;
  flex: 1;
  padding: 6px;
}
.drawer-city-search input:focus-visible {
  outline: none !important;
}
.drawer-city-search input::placeholder {
  color: rgba(255, 255, 255, 0.6);
}
.search-confirm-btn {
  background: rgba(255, 255, 255, 0.2);
  border: 0;
  color: #fff;
  padding: 4px 10px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.drawer-content {
  flex: 1;
  overflow-y: auto;
  padding: 10px 20px 30px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.main-display-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.main-city-title {
  font-size: 24px;
  font-weight: 700;
}
.main-temp-display {
  display: flex;
  align-items: flex-start;
}
.temp-val {
  font-size: 72px;
  font-weight: 800;
  line-height: 1;
}
.temp-unit {
  font-size: 24px;
  font-weight: 600;
  margin-top: 8px;
}
.main-condition-desc {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 18px;
  font-weight: 600;
}
.inline-condition-icon {
  font-size: 22px !important;
}
.aqi-tag {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.2);
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.metric-card {
  background: rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 13px 14px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.metric-card-icon {
  font-size: 20px !important;
  opacity: 0.85;
}
.metric-card-label {
  font-size: 11px;
  opacity: 0.72;
}
.metric-card-val {
  font-size: 16px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.section-title {
  margin: 0 0 10px 0;
  font-size: 14px;
  font-weight: 700;
  opacity: 0.9;
}

.hourly-scroll-box {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}
.hourly-card {
  background: rgba(255, 255, 255, 0.12);
  padding: 11px 6px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.hour-time {
  font-size: 11px;
  opacity: 0.82;
  white-space: nowrap;
}
.hour-temp {
  font-size: 14px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.week-forecast-list {
  background: rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.week-row {
  display: grid;
  grid-template-columns: 1fr 84px 86px;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.week-cond-desc {
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.week-icon {
  font-size: 17px !important;
}
.week-temp-range {
  font-weight: 700;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.theme-freezing {
  background: linear-gradient(180deg, #0284c7 0%, #0369a1 100%);
}
.theme-cool {
  background: linear-gradient(180deg, #0f766e 0%, #115e59 100%);
}
.theme-warm {
  background: linear-gradient(180deg, #d97706 0%, #b45309 100%);
}
.theme-hot {
  background: linear-gradient(180deg, #ea580c 0%, #c2410c 100%);
}
.theme-scorching {
  background: linear-gradient(180deg, #dc2626 0%, #991b1b 100%);
}

.panel-fade-enter-active,
.panel-fade-leave-active {
  transition:
    opacity 0.25s,
    transform 0.25s;
}
.panel-fade-enter-from,
.panel-fade-leave-to {
  opacity: 0;
  transform: translateX(30px);
}
</style>
