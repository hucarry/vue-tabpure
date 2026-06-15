<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
}>()

// 标题和当前选中的城市，支持本地缓存
const title = '天气预报'
const activeCity = ref(localStorage.getItem('itab-weather-city') || '北京')

// 模拟的天气数据库，保障无 key 情况下完美流畅展示
const weatherDatabase: Record<
  string,
  {
    temp: number
    condition: 'sunny' | 'cloudy' | 'rainy' | 'snowy'
    conditionCn: string
    humidity: string
    wind: string
    aqi: number
    aqiText: string
    hourly: { time: string; temp: number; icon: string }[]
    forecast: {
      day: string
      temp: string
      condition: 'sunny' | 'cloudy' | 'rainy' | 'snowy'
      conditionCn: string
    }[]
  }
> = {
  北京: {
    temp: 26,
    condition: 'sunny',
    conditionCn: '晴',
    humidity: '42%',
    wind: '东北风 2级',
    aqi: 35,
    aqiText: '优',
    hourly: [
      { time: '上午10:00', temp: 24, icon: 'sunny' },
      { time: '下午1:00', temp: 27, icon: 'sunny' },
      { time: '下午4:00', temp: 26, icon: 'sunny' },
      { time: '晚上7:00', temp: 22, icon: 'sunny' },
      { time: '晚上10:00', temp: 19, icon: 'sunny' },
    ],
    forecast: [
      { day: '周四 (今天)', temp: '16° / 27°', condition: 'sunny', conditionCn: '晴' },
      { day: '周五', temp: '17° / 29°', condition: 'sunny', conditionCn: '晴' },
      { day: '周六', temp: '18° / 28°', condition: 'cloudy', conditionCn: '多云' },
      { day: '周日', temp: '15° / 25°', condition: 'rainy', conditionCn: '小雨' },
      { day: '周一', temp: '14° / 24°', condition: 'cloudy', conditionCn: '阴' },
      { day: '周二', temp: '16° / 27°', condition: 'sunny', conditionCn: '晴' },
      { day: '周三', temp: '17° / 28°', condition: 'sunny', conditionCn: '晴' },
    ],
  },
  上海: {
    temp: 22,
    condition: 'rainy',
    conditionCn: '中雨',
    humidity: '88%',
    wind: '东南风 4级',
    aqi: 24,
    aqiText: '优',
    hourly: [
      { time: '上午10:00', temp: 21, icon: 'rainy' },
      { time: '下午1:00', temp: 22, icon: 'rainy' },
      { time: '下午4:00', temp: 22, icon: 'rainy' },
      { time: '晚上7:00', temp: 20, icon: 'rainy' },
      { time: '晚上10:00', temp: 19, icon: 'cloudy' },
    ],
    forecast: [
      { day: '周四 (今天)', temp: '19° / 23°', condition: 'rainy', conditionCn: '中雨' },
      { day: '周五', temp: '20° / 25°', condition: 'cloudy', conditionCn: '阴' },
      { day: '周六', temp: '21° / 27°', condition: 'sunny', conditionCn: '多云' },
      { day: '周日', temp: '20° / 26°', condition: 'sunny', conditionCn: '晴' },
      { day: '周一', temp: '19° / 24°', condition: 'rainy', conditionCn: '阵雨' },
      { day: '周二', temp: '18° / 25°', condition: 'cloudy', conditionCn: '多云' },
      { day: '周三', temp: '19° / 26°', condition: 'sunny', conditionCn: '晴' },
    ],
  },
  广州: {
    temp: 29,
    condition: 'cloudy',
    conditionCn: '多云',
    humidity: '75%',
    wind: '南风 3级',
    aqi: 48,
    aqiText: '优',
    hourly: [
      { time: '上午10:00', temp: 28, icon: 'cloudy' },
      { time: '下午1:00', temp: 30, icon: 'sunny' },
      { time: '下午4:00', temp: 29, icon: 'rainy' },
      { time: '晚上7:00', temp: 27, icon: 'cloudy' },
      { time: '晚上10:00', temp: 26, icon: 'cloudy' },
    ],
    forecast: [
      { day: '周四 (今天)', temp: '24° / 31°', condition: 'cloudy', conditionCn: '多云' },
      { day: '周五', temp: '25° / 32°', condition: 'rainy', conditionCn: '雷阵雨' },
      { day: '周六', temp: '24° / 30°', condition: 'rainy', conditionCn: '大雨' },
      { day: '周日', temp: '23° / 29°', condition: 'rainy', conditionCn: '中雨' },
      { day: '周一', temp: '25° / 31°', condition: 'cloudy', conditionCn: '多云' },
      { day: '周二', temp: '26° / 32°', condition: 'sunny', conditionCn: '晴' },
      { day: '周三', temp: '25° / 33°', condition: 'sunny', conditionCn: '晴' },
    ],
  },
  深圳: {
    temp: 30,
    condition: 'sunny',
    conditionCn: '晴',
    humidity: '70%',
    wind: '微风',
    aqi: 42,
    aqiText: '优',
    hourly: [
      { time: '上午10:00', temp: 29, icon: 'sunny' },
      { time: '下午1:00', temp: 31, icon: 'sunny' },
      { time: '下午4:00', temp: 30, icon: 'cloudy' },
      { time: '晚上7:00', temp: 28, icon: 'sunny' },
      { time: '晚上10:00', temp: 27, icon: 'sunny' },
    ],
    forecast: [
      { day: '周四 (今天)', temp: '25° / 32°', condition: 'sunny', conditionCn: '晴' },
      { day: '周五', temp: '26° / 33°', condition: 'sunny', conditionCn: '晴' },
      { day: '周六', temp: '25° / 31°', condition: 'cloudy', conditionCn: '多云' },
      { day: '周日', temp: '24° / 30°', condition: 'rainy', conditionCn: '阵雨' },
      { day: '周一', temp: '25° / 31°', condition: 'cloudy', conditionCn: '多云' },
      { day: '周二', temp: '26° / 32°', condition: 'sunny', conditionCn: '晴' },
      { day: '周三', temp: '26° / 32°', condition: 'sunny', conditionCn: '晴' },
    ],
  },
  杭州: {
    temp: 20,
    condition: 'rainy',
    conditionCn: '阴有小雨',
    humidity: '82%',
    wind: '东风 3级',
    aqi: 28,
    aqiText: '优',
    hourly: [
      { time: '上午10:00', temp: 19, icon: 'rainy' },
      { time: '下午1:00', temp: 21, icon: 'rainy' },
      { time: '下午4:00', temp: 20, icon: 'rainy' },
      { time: '晚上7:00', temp: 18, icon: 'cloudy' },
      { time: '晚上10:00', temp: 17, icon: 'cloudy' },
    ],
    forecast: [
      { day: '周四 (今天)', temp: '16° / 22°', condition: 'rainy', conditionCn: '小雨' },
      { day: '周五', temp: '17° / 24°', condition: 'cloudy', conditionCn: '多云' },
      { day: '周六', temp: '18° / 26°', condition: 'sunny', conditionCn: '晴' },
      { day: '周日', temp: '19° / 25°', condition: 'cloudy', conditionCn: '阴' },
      { day: '周一', temp: '16° / 22°', condition: 'rainy', conditionCn: '阵雨' },
      { day: '周二', temp: '17° / 24°', condition: 'sunny', conditionCn: '晴' },
      { day: '周三', temp: '18° / 25°', condition: 'sunny', conditionCn: '多云' },
    ],
  },
  成都: {
    temp: 21,
    condition: 'cloudy',
    conditionCn: '阴天',
    humidity: '80%',
    wind: '微风',
    aqi: 56,
    aqiText: '良',
    hourly: [
      { time: '上午10:00', temp: 20, icon: 'cloudy' },
      { time: '下午1:00', temp: 22, icon: 'cloudy' },
      { time: '下午4:00', temp: 21, icon: 'cloudy' },
      { time: '晚上7:00', temp: 19, icon: 'rainy' },
      { time: '晚上10:00', temp: 18, icon: 'rainy' },
    ],
    forecast: [
      { day: '周四 (今天)', temp: '17° / 23°', condition: 'cloudy', conditionCn: '阴' },
      { day: '周五', temp: '18° / 24°', condition: 'rainy', conditionCn: '小雨' },
      { day: '周六', temp: '16° / 22°', condition: 'rainy', conditionCn: '小雨' },
      { day: '周日', temp: '17° / 25°', condition: 'cloudy', conditionCn: '多云' },
      { day: '周一', temp: '18° / 26°', condition: 'sunny', conditionCn: '多云' },
      { day: '周二', temp: '19° / 27°', condition: 'sunny', conditionCn: '晴' },
      { day: '周三', temp: '18° / 25°', condition: 'cloudy', conditionCn: '阴' },
    ],
  },
}

// 默认兜底城市天气（如搜索一个不存在的城市，提供算法随机数模拟或指向北京）
const defaultWeatherData = computed(() => {
  const data = weatherDatabase[activeCity.value] || weatherDatabase['北京']
  return data as Exclude<typeof data, undefined>
})

// 控制详情面板显示隐藏
const showDetailPanel = ref(false)

// 切换/搜索城市
const searchCityInput = ref('')
const isSearching = ref(false)

function searchCity() {
  const query = searchCityInput.value.trim()
  if (!query) return

  if (weatherDatabase[query]) {
    activeCity.value = query
    localStorage.setItem('itab-weather-city', query)
  } else {
    // 动态生成新的城市模拟数据，增强体验
    const conditions: ('sunny' | 'cloudy' | 'rainy' | 'snowy')[] = ['sunny', 'cloudy', 'rainy']
    const conditionCns = { sunny: '晴', cloudy: '多云', rainy: '阵雨', snowy: '小雪' }
    const selectedCond: 'sunny' | 'cloudy' | 'rainy' | 'snowy' =
      conditions[Math.floor(Math.random() * conditions.length)] || 'sunny'

    weatherDatabase[query] = {
      temp: 18 + Math.floor(Math.random() * 12),
      condition: selectedCond,
      conditionCn: conditionCns[selectedCond],
      humidity: `${50 + Math.floor(Math.random() * 40)}%`,
      wind: '微风',
      aqi: 20 + Math.floor(Math.random() * 70),
      aqiText: '良',
      hourly: [
        { time: '上午10:00', temp: 18, icon: selectedCond },
        { time: '下午1:00', temp: 22, icon: selectedCond },
        { time: '下午4:00', temp: 20, icon: selectedCond },
        { time: '晚上7:00', temp: 17, icon: selectedCond },
        { time: '晚上10:00', temp: 15, icon: selectedCond },
      ],
      forecast: [
        {
          day: '周四 (今天)',
          temp: '15° / 24°',
          condition: selectedCond,
          conditionCn: conditionCns[selectedCond],
        },
        { day: '周五', temp: '16° / 25°', condition: 'sunny', conditionCn: '晴' },
        { day: '周六', temp: '17° / 26°', condition: 'cloudy', conditionCn: '多云' },
        { day: '周日', temp: '15° / 22°', condition: 'rainy', conditionCn: '小雨' },
        { day: '周一', temp: '16° / 24°', condition: 'sunny', conditionCn: '晴' },
        { day: '周二', temp: '18° / 27°', condition: 'sunny', conditionCn: '晴' },
        { day: '周三', temp: '17° / 25°', condition: 'cloudy', conditionCn: '多云' },
      ],
    }
    activeCity.value = query
    localStorage.setItem('itab-weather-city', query)
  }
  searchCityInput.value = ''
  isSearching.value = false
}

// 监听小组件点击，防止拖拽过程中误触打开面板
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)
const dragClickThreshold = 6

function getPointerDistance(event: PointerEvent | MouseEvent) {
  if (!pointerStart.value) return 0
  return Math.hypot(event.clientX - pointerStart.value.x, event.clientY - pointerStart.value.y)
}

function isPrimaryPointer(event: PointerEvent | MouseEvent) {
  return event.button === 0
}

function handlePointerDown(event: PointerEvent) {
  if (!isPrimaryPointer(event)) {
    pointerStart.value = null
    hasDragged.value = false
    return
  }

  pointerStart.value = {
    x: event.clientX,
    y: event.clientY,
  }
  hasDragged.value = false
}

function handlePointerMove(event: PointerEvent) {
  if (getPointerDistance(event) > dragClickThreshold) {
    hasDragged.value = true
  }
}

function openDetailPanel(event: PointerEvent | MouseEvent) {
  if (!isPrimaryPointer(event)) {
    pointerStart.value = null
    hasDragged.value = false
    return
  }

  const isDragClick = hasDragged.value || getPointerDistance(event) > dragClickThreshold
  pointerStart.value = null
  hasDragged.value = false

  if (isDragClick) {
    event.preventDefault()
    event.stopPropagation()
    return
  }

  // 排除点击输入框和某些控制按钮
  const target = event.target as HTMLElement
  if (target.closest('.city-config-btn') || target.closest('input') || target.closest('button')) {
    return
  }

  showDetailPanel.value = true
}

function handlePointerCancel() {
  pointerStart.value = null
  hasDragged.value = false
}

// 天气主题背景色彩映射
const weatherThemeClass = computed(() => {
  const temp = defaultWeatherData.value.temp
  if (temp <= 10) return 'theme-freezing'
  if (temp <= 20) return 'theme-cool'
  if (temp <= 28) return 'theme-warm'
  if (temp <= 34) return 'theme-hot'
  return 'theme-scorching'
})
</script>

<template>
  <div class="weather-widget-shell" :class="`weather-widget-shell-${layoutSize}`">
    <!-- 主卡片视图 -->
    <article
      class="weather-widget"
      :class="[`weather-widget-${layoutSize}`, weatherThemeClass]"
      :aria-label="title"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointercancel="handlePointerCancel"
      @dblclick.stop="openDetailPanel"
    >
      <!-- 1x1 极小布局：展示大温度和天气图标 -->
      <div v-if="layoutSize === '1x1'" class="layout-body-1x1">
        <span class="material-symbols-outlined weather-icon-main">
          {{
            defaultWeatherData.condition === 'sunny'
              ? 'wb_sunny'
              : defaultWeatherData.condition === 'cloudy'
                ? 'cloud'
                : defaultWeatherData.condition === 'rainy'
                  ? 'water_drop'
                  : 'ac_unit'
          }}
        </span>
        <div class="temp-display-1x1">{{ defaultWeatherData.temp }}°</div>
      </div>

      <!-- 1x2 扁长布局：水平陈列城市、天气和温度 -->
      <div v-else-if="layoutSize === '1x2'" class="layout-body-1x2">
        <div class="layout-left">
          <span class="material-symbols-outlined weather-icon-large">
            {{
              defaultWeatherData.condition === 'sunny'
                ? 'wb_sunny'
                : defaultWeatherData.condition === 'cloudy'
                  ? 'cloud'
                  : defaultWeatherData.condition === 'rainy'
                    ? 'water_drop'
                    : 'ac_unit'
            }}
          </span>
        </div>
        <div class="layout-right">
          <div class="city-name">{{ activeCity }}</div>
          <div class="status-desc">
            {{ defaultWeatherData.conditionCn }} · {{ defaultWeatherData.temp }}°C
          </div>
        </div>
      </div>

      <!-- 2x1 窄高布局：竖向排列，带有极简信息 -->
      <div v-else-if="layoutSize === '2x1'" class="layout-body-2x1">
        <div class="city-name">{{ activeCity }}</div>
        <span class="material-symbols-outlined weather-icon-large jiggle-hover">
          {{
            defaultWeatherData.condition === 'sunny'
              ? 'wb_sunny'
              : defaultWeatherData.condition === 'cloudy'
                ? 'cloud'
                : defaultWeatherData.condition === 'rainy'
                  ? 'water_drop'
                  : 'ac_unit'
          }}
        </span>
        <div class="temp-big">{{ defaultWeatherData.temp }}°C</div>
        <div class="status-desc">{{ defaultWeatherData.conditionCn }}</div>
      </div>

      <!-- 2x2 标准布局：城市、温度、天气描述、湿度和风力，带设置按钮 -->
      <div v-else-if="layoutSize === '2x2'" class="layout-body-2x2">
        <header class="widget-header">
          <div class="city-info">
            <span class="material-symbols-outlined location-pin">location_on</span>
            <span class="city-name">{{ activeCity }}</span>
          </div>
          <!-- 快捷设置按钮，允许直接在磁贴上调出搜索 -->
          <button class="city-config-btn" type="button" @click.stop="isSearching = !isSearching">
            <span class="material-symbols-outlined">settings</span>
          </button>
        </header>

        <!-- 极简内嵌搜索框 -->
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
              {{
                defaultWeatherData.condition === 'sunny'
                  ? 'wb_sunny'
                  : defaultWeatherData.condition === 'cloudy'
                    ? 'cloud'
                    : defaultWeatherData.condition === 'rainy'
                      ? 'water_drop'
                      : 'ac_unit'
              }}
            </span>
          </div>
          <div class="condition-row">
            {{ defaultWeatherData.conditionCn }}
            <span class="aqi-badge" :class="`aqi-${defaultWeatherData.aqiText}`"
              >空气{{ defaultWeatherData.aqiText }}</span
            >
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

      <!-- 2x4 宽大布局：左边今日实时天气，右边未来 4 天天气趋势 -->
      <div v-else-if="layoutSize === '2x4'" class="layout-body-2x4">
        <!-- 左侧面板 -->
        <div class="body-2x4-left">
          <div class="city-row-2x4">
            <span class="material-symbols-outlined">location_on</span>
            <span>{{ activeCity }}</span>
            <button class="city-config-btn" type="button" @click.stop="isSearching = !isSearching">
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

        <!-- 右侧面板：未来天气预报 -->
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
                {{
                  item.condition === 'sunny'
                    ? 'wb_sunny'
                    : item.condition === 'cloudy'
                      ? 'cloud'
                      : item.condition === 'rainy'
                        ? 'water_drop'
                        : 'ac_unit'
                }}
              </span>
              <span class="forecast-temp">{{ item.temp }}</span>
            </div>
          </div>
        </div>
      </div>
    </article>

    <!-- 磁贴下方在桌面上显示的组件名称标签 -->
    <span class="note-widget-label">{{ title }}</span>

    <!-- 详情弹出面板 (使用 Teleport 渲染到 body 级以防止容器裁剪) -->
    <Teleport to="body">
      <Transition name="panel-fade">
        <div
          v-if="showDetailPanel"
          class="weather-detail-overlay"
          @click.self="showDetailPanel = false"
        >
          <div class="weather-detail-drawer" :class="weatherThemeClass">
            <!-- 关闭按钮 -->
            <button class="close-drawer-btn" type="button" @click="showDetailPanel = false">
              <span class="material-symbols-outlined">close</span>
            </button>

            <!-- 面板头部 -->
            <header class="drawer-header">
              <div class="drawer-city-search">
                <span class="material-symbols-outlined search-icon">search</span>
                <input
                  v-model="searchCityInput"
                  type="text"
                  placeholder="搜索城市 (例如：上海、成都、杭州)"
                  @keydown.enter="searchCity"
                />
                <button class="search-confirm-btn" type="button" @click="searchCity">切换</button>
              </div>
            </header>

            <!-- 详细天气展示滚动区 -->
            <main class="drawer-content">
              <div class="main-display-center animate-fade-in">
                <div class="main-city-title">{{ activeCity }}</div>
                <div class="main-temp-display">
                  <span class="temp-val">{{ defaultWeatherData.temp }}</span>
                  <span class="temp-unit">°C</span>
                </div>
                <div class="main-condition-desc">
                  <span class="material-symbols-outlined inline-condition-icon">
                    {{
                      defaultWeatherData.condition === 'sunny'
                        ? 'wb_sunny'
                        : defaultWeatherData.condition === 'cloudy'
                          ? 'cloud'
                          : defaultWeatherData.condition === 'rainy'
                            ? 'water_drop'
                            : 'ac_unit'
                    }}
                  </span>
                  {{ defaultWeatherData.conditionCn }}
                </div>
                <div class="main-air-quality">
                  <span class="aqi-tag"
                    >AQI {{ defaultWeatherData.aqi }} ({{ defaultWeatherData.aqiText }})</span
                  >
                </div>
              </div>

              <!-- 核心指标网格 -->
              <section class="metrics-grid">
                <div class="metric-card">
                  <span class="material-symbols-outlined metric-card-icon">humidity_mid</span>
                  <div class="metric-card-label">相对湿度</div>
                  <div class="metric-card-val">{{ defaultWeatherData.humidity }}</div>
                </div>
                <div class="metric-card">
                  <span class="material-symbols-outlined metric-card-icon">air</span>
                  <div class="metric-card-label">风向风速</div>
                  <div class="metric-card-val">{{ defaultWeatherData.wind }}</div>
                </div>
                <div class="metric-card">
                  <span class="material-symbols-outlined metric-card-icon">thermostat</span>
                  <div class="metric-card-label">体感温度</div>
                  <div class="metric-card-val">{{ defaultWeatherData.temp + 1 }}°C</div>
                </div>
                <div class="metric-card">
                  <span class="material-symbols-outlined metric-card-icon">wb_twilight</span>
                  <div class="metric-card-label">紫外线指数</div>
                  <div class="metric-card-val">中等 (3)</div>
                </div>
              </section>

              <!-- 24小时逐小时预报 -->
              <section class="hourly-forecast-section">
                <h3 class="section-title">逐小时预报</h3>
                <div class="hourly-scroll-box">
                  <div
                    v-for="(hour, idx) in defaultWeatherData.hourly"
                    :key="idx"
                    class="hourly-card"
                  >
                    <span class="hour-time">{{ hour.time }}</span>
                    <span class="material-symbols-outlined hour-icon">
                      {{
                        hour.icon === 'sunny'
                          ? 'wb_sunny'
                          : hour.icon === 'cloudy'
                            ? 'cloud'
                            : hour.icon === 'rainy'
                              ? 'water_drop'
                              : 'ac_unit'
                      }}
                    </span>
                    <span class="hour-temp">{{ hour.temp }}°</span>
                  </div>
                </div>
              </section>

              <!-- 7天详细预报 -->
              <section class="week-forecast-section">
                <h3 class="section-title">未来 7 天天气预报</h3>
                <div class="week-forecast-list">
                  <div
                    v-for="(day, idx) in defaultWeatherData.forecast"
                    :key="idx"
                    class="week-row"
                  >
                    <span class="week-day-name">{{ day.day }}</span>
                    <span class="week-cond-desc">
                      <span class="material-symbols-outlined week-icon">
                        {{
                          day.condition === 'sunny'
                            ? 'wb_sunny'
                            : day.condition === 'cloudy'
                              ? 'cloud'
                              : day.condition === 'rainy'
                                ? 'water_drop'
                                : 'ac_unit'
                        }}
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
  </div>
</template>

<style scoped>
.weather-widget-shell {
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-4: calc(3 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
}

.weather-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}

.weather-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.weather-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.weather-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.weather-widget {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  border: 0;
  border-radius: var(--widget-radius-2x2, 32px);
  color: #ffffff;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.25),
    0 20px 48px rgba(0, 0, 0, 0.15);
  transition:
    filter 220ms ease,
    transform 220ms ease;
  transform-origin: left top;
  cursor: pointer;
  touch-action: none;
}

/* 温度主题背景颜色渐变 */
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

.weather-widget:hover {
  filter: saturate(1.05) brightness(1.05);
  transform: scale(1.02);
}

.note-widget-label {
  position: absolute;
  top: calc(100% + 0px);
  left: var(--label-center-x);
  display: flex;
  max-width: calc(100% + 32px);
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.72);
  font-size: 11.2px;
  font-weight: 700;
  line-height: 17.6px;
  text-overflow: ellipsis;
  transform: translateX(-50%);
  white-space: nowrap;
}

/* 1x1 样式 */
.weather-widget-1x1 {
  width: var(--icon-w) !important;
  min-width: var(--icon-w);
  height: var(--icon-w) !important;
  min-height: var(--icon-w);
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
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

/* 1x2 样式 */
.weather-widget-1x2 {
  width: var(--widget-w-2) !important;
  height: var(--icon-w) !important;
  border-radius: var(--widget-radius-1x2, 28px);
}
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

/* 2x1 样式 */
.weather-widget-2x1 {
  width: var(--icon-w) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x1, 30px);
}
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

/* 2x2 样式 */
.weather-widget-2x2 {
  width: var(--widget-w-2) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x2, 32px);
}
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

/* 2x4 样式 */
.weather-widget-2x4 {
  width: var(--widget-w-4) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x4, 32px);
}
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
  opacity: 0.7;
  text-transform: uppercase;
}
.forecast-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.forecast-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
}
.forecast-day {
  width: 60px;
}
.forecast-icon {
  font-size: 16px !important;
}
.forecast-temp {
  text-align: right;
  opacity: 0.9;
}

/* 内嵌搜索栏样式 */
.inline-search-bar {
  display: flex;
  gap: 6px;
  background: rgba(255, 255, 255, 0.15);
  padding: 4px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.2);
}
.inline-search-bar input {
  flex: 1;
  border: 0;
  background: transparent;
  outline: none;
  color: #fff;
  font-size: 12px;
  padding: 4px 6px;
}
.inline-search-bar input::placeholder {
  color: rgba(255, 255, 255, 0.7);
}
.inline-search-bar button {
  border: 0;
  background: #fff;
  color: #333;
  font-size: 11px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 8px;
  cursor: pointer;
}
.inline-search-2x4 {
  margin-top: 16px;
}

/* ================= 详情面板样式 ================= */
.weather-detail-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(8px);
  z-index: 10000;
  display: flex;
  justify-content: flex-end;
  animation: fadeIn 250ms ease-out;
}

.weather-detail-drawer {
  width: 460px;
  max-width: 90vw;
  height: 100%;
  display: flex;
  flex-direction: column;
  box-shadow: -10px 0 30px rgba(0, 0, 0, 0.3);
  animation: slideIn 300ms cubic-bezier(0.16, 1, 0.3, 1);
  color: #fff;
  position: relative;
  overflow: hidden;
}

.close-drawer-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 0;
  background: rgba(0, 0, 0, 0.25);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 10;
  transition: background 150ms;
}
.close-drawer-btn:hover {
  background: rgba(0, 0, 0, 0.4);
}

.drawer-header {
  padding: 24px 20px 12px;
}
.drawer-city-search {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 99px;
  padding: 6px 12px;
  gap: 8px;
}
.drawer-city-search input {
  flex: 1;
  border: 0;
  background: transparent;
  outline: none;
  color: #fff;
  font-size: 14px;
}
.drawer-city-search input::placeholder {
  color: rgba(255, 255, 255, 0.6);
}
.search-icon {
  opacity: 0.6;
}
.search-confirm-btn {
  border: 0;
  background: transparent;
  color: #fff;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
}

.drawer-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px 20px 40px;
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.drawer-content::-webkit-scrollbar {
  width: 4px;
}
.drawer-content::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.25);
  border-radius: 99px;
}

/* 中部实时大屏 */
.main-display-center {
  text-align: center;
  padding: 16px 0;
}
.main-city-title {
  font-size: 32px;
  font-weight: 800;
}
.main-temp-display {
  display: flex;
  align-items: flex-baseline;
  justify-content: center;
  margin: 8px 0;
}
.main-temp-display .temp-val {
  font-size: 72px;
  font-weight: 900;
  line-height: 1;
}
.main-temp-display .temp-unit {
  font-size: 28px;
  font-weight: 600;
}
.main-condition-desc {
  font-size: 20px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.inline-condition-icon {
  font-size: 24px !important;
}
.main-air-quality {
  margin-top: 8px;
}
.aqi-tag {
  background: rgba(255, 255, 255, 0.2);
  padding: 3px 10px;
  border-radius: 99px;
  font-size: 12px;
  font-weight: 600;
}

/* 指标网格 */
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}
.metric-card {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.05);
  padding: 14px;
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.metric-card-icon {
  font-size: 20px !important;
  opacity: 0.8;
}
.metric-card-label {
  font-size: 11px;
  opacity: 0.65;
}
.metric-card-val {
  font-size: 16px;
  font-weight: 700;
}

/* 滚动小时预报 */
.hourly-forecast-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.section-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  opacity: 0.85;
}
.hourly-scroll-box {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 8px;
}
.hourly-scroll-box::-webkit-scrollbar {
  height: 3px;
}
.hourly-scroll-box::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 99px;
}
.hourly-card {
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.07);
  padding: 12px;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 82px;
}
.hour-time {
  font-size: 11px;
  opacity: 0.8;
}
.hour-icon {
  font-size: 20px !important;
}
.hour-temp {
  font-size: 13px;
  font-weight: 700;
}

/* 7天预报列表 */
.week-forecast-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.week-forecast-list {
  background: rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 8px 16px;
}
.week-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}
.week-row:last-child {
  border-bottom: 0;
}
.week-day-name {
  font-size: 13px;
  width: 90px;
}
.week-cond-desc {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
.week-icon {
  font-size: 18px !important;
}
.week-temp-range {
  font-size: 13px;
  font-weight: 600;
  opacity: 0.95;
}

/* 动画效果 */
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slideIn {
  from {
    transform: translateX(100%);
  }
  to {
    transform: translateX(0);
  }
}

.panel-fade-enter-active,
.panel-fade-leave-active {
  transition: opacity 250ms;
}
.panel-fade-enter-active .weather-detail-drawer,
.panel-fade-leave-active .weather-detail-drawer {
  transition: transform 300ms cubic-bezier(0.16, 1, 0.3, 1);
}

.panel-fade-enter-from,
.panel-fade-leave-to {
  opacity: 0;
}
.panel-fade-enter-from .weather-detail-drawer {
  transform: translateX(100%);
}
.panel-fade-leave-to .weather-detail-drawer {
  transform: translateX(100%);
}

.animate-fade-in {
  animation: fadeIn 350ms ease-out;
}
</style>
