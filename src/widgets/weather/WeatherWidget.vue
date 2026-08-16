<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useWeatherEngine } from './composables/useWeatherEngine'
import WeatherModal from './components/WeatherModal.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '天气预报'
const showDetailPanel = ref(false)

const engine = useWeatherEngine(props.widgetId)
const {
  activeCity,
  searchCityInput,
  isSearching,
  defaultWeatherData,
  weatherThemeClass,
  searchCity,
  getWeatherIcon,
} = engine

function handleWidgetClick(event: PointerEvent) {
  const target = event.target as HTMLElement
  if (target.closest('.city-config-btn') || target.closest('input') || target.closest('button')) {
    return
  }
  showDetailPanel.value = true
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @dblclick="handleWidgetClick">
    <article
      class="weather-widget"
      :class="[`weather-widget-${layoutSize}`, weatherThemeClass]"
      :aria-label="title"
    >
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 Minimal Layout -->
        <template #1x1>
          <div class="layout-body-1x1">
            <span class="material-symbols-outlined weather-icon-main">
              {{ getWeatherIcon(defaultWeatherData.condition) }}
            </span>
            <div class="temp-display-1x1">{{ defaultWeatherData.temp }}°</div>
          </div>
        </template>

        <!-- 1x2 Horizontal Layout -->
        <template #1x2>
          <div class="layout-body-1x2">
            <div class="layout-left">
              <span class="material-symbols-outlined weather-icon-large">
                {{ getWeatherIcon(defaultWeatherData.condition) }}
              </span>
            </div>
            <div class="layout-right">
              <div class="city-name">{{ activeCity }}</div>
              <div class="status-desc">
                {{ defaultWeatherData.conditionCn }} · {{ defaultWeatherData.temp }}°C
              </div>
            </div>
          </div>
        </template>

        <!-- 2x1 Vertical Layout -->
        <template #2x1>
          <div class="layout-body-2x1">
            <div class="city-name">{{ activeCity }}</div>
            <span class="material-symbols-outlined weather-icon-large jiggle-hover">
              {{ getWeatherIcon(defaultWeatherData.condition) }}
            </span>
            <div class="temp-big">{{ defaultWeatherData.temp }}°C</div>
            <div class="status-desc">{{ defaultWeatherData.conditionCn }}</div>
          </div>
        </template>

        <!-- 2x2 Standard Layout -->
        <template #2x2>
          <div class="layout-body-2x2">
            <header class="widget-header">
              <div class="city-info">
                <span class="material-symbols-outlined location-pin">location_on</span>
                <span class="city-name">{{ activeCity }}</span>
              </div>
              <button
                class="city-config-btn"
                type="button"
                @click.stop="isSearching = !isSearching"
              >
                <span class="material-symbols-outlined">settings</span>
              </button>
            </header>

            <div v-if="isSearching" class="inline-search-bar" @click.stop>
              <input
                v-model="searchCityInput"
                type="text"
                placeholder="输入城市名 (如 上海)"
                @keydown.enter="searchCity"
              />
              <button type="button" @click="searchCity">确定</button>
            </div>

            <div v-else class="weather-main-section">
              <div class="temp-row">
                <span class="temp-num">{{ defaultWeatherData.temp }}</span>
                <span class="temp-unit">°C</span>
                <span class="material-symbols-outlined weather-main-icon">
                  {{ getWeatherIcon(defaultWeatherData.condition) }}
                </span>
              </div>
              <div class="condition-row">
                {{ defaultWeatherData.conditionCn }}
                <span class="aqi-badge" :class="`aqi-${defaultWeatherData.aqiText}`">
                  空气{{ defaultWeatherData.aqiText }}
                </span>
              </div>
            </div>

            <footer class="weather-metrics">
              <div class="metric-item">
                <span class="material-symbols-outlined metric-icon">humidity_mid</span>
                <span>{{ defaultWeatherData.humidity }}</span>
              </div>
              <div class="metric-item">
                <span class="material-symbols-outlined metric-icon">air</span>
                <span>{{ defaultWeatherData.wind }}</span>
              </div>
            </footer>
          </div>
        </template>

        <!-- 2x4 Wide Layout -->
        <template #2x4>
          <div class="layout-body-2x4">
            <div class="body-2x4-left">
              <div class="city-row-2x4">
                <span class="material-symbols-outlined">location_on</span>
                <span>{{ activeCity }}</span>
                <button
                  class="city-config-btn"
                  type="button"
                  @click.stop="isSearching = !isSearching"
                >
                  <span class="material-symbols-outlined">settings</span>
                </button>
              </div>

              <div v-if="isSearching" class="inline-search-bar inline-search-2x4" @click.stop>
                <input
                  v-model="searchCityInput"
                  type="text"
                  placeholder="输入城市"
                  @keydown.enter="searchCity"
                />
                <button type="button" @click="searchCity">确定</button>
              </div>

              <div v-else class="left-main-weather">
                <div class="temp-huge">{{ defaultWeatherData.temp }}°</div>
                <div class="weather-meta">
                  <div class="condition-text">{{ defaultWeatherData.conditionCn }}</div>
                  <div class="details-row">
                    湿度 {{ defaultWeatherData.humidity }} | {{ defaultWeatherData.wind }}
                  </div>
                </div>
              </div>
            </div>

            <div class="body-2x4-right">
              <div class="forecast-title">下周预报</div>
              <div class="forecast-list">
                <div
                  v-for="(item, idx) in defaultWeatherData.forecast.slice(1, 5)"
                  :key="idx"
                  class="forecast-item"
                >
                  <span class="forecast-day">{{ item.day }}</span>
                  <span class="material-symbols-outlined forecast-icon">
                    {{ getWeatherIcon(item.condition) }}
                  </span>
                  <span class="forecast-temp">{{ item.temp }}</span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- Detail Drawer Modal -->
    <WeatherModal
      v-if="showDetailPanel"
      v-model:show="showDetailPanel"
      :active-city="activeCity"
      :weather-data="defaultWeatherData"
      :theme-class="weatherThemeClass"
      :engine="engine"
    />
  </WidgetShell>
</template>

<style scoped>
.weather-widget {
  width: 100%;
  height: 100%;
  color: #ffffff;
  overflow: hidden;
  box-sizing: border-box;
}

.theme-freezing {
  background: linear-gradient(135deg, #38bdf8 0%, #2563eb 100%);
}
.theme-cool {
  background: linear-gradient(135deg, #14b8a6 0%, #0f766e 100%);
}
.theme-warm {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
}
.theme-hot {
  background: linear-gradient(135deg, #f97316 0%, #dc2626 100%);
}
.theme-scorching {
  background: linear-gradient(135deg, #ef4444 0%, #991b1b 100%);
}

/* 1x1 */
.layout-body-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 2px;
}
.weather-icon-main {
  font-size: 28px !important;
}
.temp-display-1x1 {
  font-size: 16px;
  font-weight: 700;
}

/* 1x2 */
.layout-body-1x2 {
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 16px;
  gap: 12px;
}
.weather-icon-large {
  font-size: 36px !important;
}
.layout-right .city-name {
  font-size: 15px;
  font-weight: 700;
}
.layout-right .status-desc {
  font-size: 12px;
  opacity: 0.85;
}

/* 2x1 */
.layout-body-2x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-around;
  height: 100%;
  padding: 16px 8px;
}
.layout-body-2x1 .city-name {
  font-size: 16px;
  font-weight: 700;
}
.layout-body-2x1 .temp-big {
  font-size: 20px;
  font-weight: 800;
}
.layout-body-2x1 .status-desc {
  font-size: 13px;
  opacity: 0.9;
}

/* 2x2 */
.layout-body-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 18px;
  justify-content: space-between;
}
.widget-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.city-info {
  display: flex;
  align-items: center;
  gap: 4px;
}
.location-pin {
  font-size: 16px !important;
}
.city-name {
  font-size: 16px;
  font-weight: 700;
}
.city-config-btn {
  background: transparent;
  border: 0;
  color: #fff;
  cursor: pointer;
  opacity: 0.6;
  transition: opacity 150ms;
}
.city-config-btn:hover {
  opacity: 1;
}
.city-config-btn .material-symbols-outlined {
  font-size: 18px !important;
}
.inline-search-bar {
  display: flex;
  gap: 4px;
  margin-top: 6px;
  background: rgba(0, 0, 0, 0.2);
  padding: 4px;
  border-radius: 8px;
}
.inline-search-bar input {
  background: transparent;
  border: 0;
  outline: 0;
  color: #fff;
  font-size: 11px;
  flex: 1;
  padding: 2px 4px;
}
.inline-search-bar button {
  background: rgba(255, 255, 255, 0.2);
  border: 0;
  color: #fff;
  border-radius: 4px;
  padding: 2px 6px;
  font-size: 10px;
  cursor: pointer;
}
.weather-main-section {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 6px;
}
.temp-row {
  display: flex;
  align-items: flex-baseline;
  gap: 2px;
}
.temp-num {
  font-size: 42px;
  font-weight: 800;
  line-height: 1;
}
.temp-unit {
  font-size: 20px;
  font-weight: 600;
}
.weather-main-icon {
  margin-left: 10px;
  font-size: 32px !important;
}
.condition-row {
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}
.aqi-badge {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.2);
}
.weather-metrics {
  display: flex;
  gap: 16px;
  font-size: 12px;
  opacity: 0.85;
}
.metric-item {
  display: flex;
  align-items: center;
  gap: 4px;
}
.metric-icon {
  font-size: 14px !important;
}

/* 2x4 */
.layout-body-2x4 {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  height: 100%;
}
.body-2x4-left {
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  padding: 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.city-row-2x4 {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
}
.inline-search-2x4 {
  margin: 10px 0;
}
.left-main-weather {
  display: flex;
  align-items: center;
  gap: 14px;
}
.temp-huge {
  font-size: 48px;
  font-weight: 800;
}
.weather-meta {
  display: flex;
  flex-direction: column;
}
.condition-text {
  font-size: 16px;
  font-weight: 700;
}
.details-row {
  font-size: 12px;
  opacity: 0.8;
  white-space: nowrap;
}
.body-2x4-right {
  padding: 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.forecast-title {
  font-size: 12px;
  font-weight: 700;
  opacity: 0.8;
}
.forecast-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.forecast-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
}
.forecast-icon {
  font-size: 16px !important;
}
.forecast-temp {
  font-weight: 600;
}
</style>
