<script setup lang="ts">
import type { WeatherCityData } from '../types'
import type { useWeatherEngine } from '../composables/useWeatherEngine'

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
        <div class="weather-detail-drawer" :class="props.themeClass">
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

          <p v-if="props.engine.errorMessage.value" class="weather-error-tip">
            {{ props.engine.errorMessage.value }}（当前展示缓存数据）
          </p>

          <!-- Content scroll area -->
          <main class="drawer-content">
            <div class="main-display-center animate-fade-in">
              <div class="main-city-title">{{ props.activeCity }}</div>
              <div class="main-temp-display">
                <span class="temp-val">{{ props.weatherData.temp }}</span>
                <span class="temp-unit">°C</span>
              </div>
              <div class="main-condition-desc">
                <span class="material-symbols-outlined inline-condition-icon">
                  {{ props.engine.getWeatherIcon(props.weatherData.condition) }}
                </span>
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
                <div v-for="(hour, idx) in props.weatherData.hourly" :key="idx" class="hourly-card">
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
.drawer-city-search input {
  background: transparent;
  border: 0;
  outline: 0;
  color: #fff;
  font-size: 13px;
  flex: 1;
  padding: 6px;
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
