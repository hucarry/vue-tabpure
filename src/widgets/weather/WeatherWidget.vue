<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import { useWidgetContext } from '../../composables/useWidgetRuntime'
import { useWeatherEngine } from './composables/useWeatherEngine'
import {
  useWeatherParticleEngine,
  type WeatherSceneType,
} from './composables/useWeatherParticleEngine'
import WeatherAnimatedIcon from './components/WeatherAnimatedIcon.vue'
import WeatherModal from './components/WeatherModal.vue'
import type { WeatherCondition } from './types'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '天气预报'
const isPreview = useWidgetContext()?.preview ?? false
const showDetailPanel = ref(false)
const shellRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const glareStyle = ref<Record<string, string>>({})

const engine = useWeatherEngine(props.widgetId)
const { activeCity, defaultWeatherData, weatherThemeClass } = engine

const particleEngine = useWeatherParticleEngine(shellRef, canvasRef)
const { isLightningFlash, isShaking } = particleEngine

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
    defaultWeatherData.value.condition,
    defaultWeatherData.value.conditionCn,
    defaultWeatherData.value.isDay ?? true,
  ),
)

const sceneGradient = computed(() => {
  switch (scene.value) {
    case 'sunny':
      return 'linear-gradient(135deg, #0284c7 0%, #0ea5e9 52%, #38bdf8 100%)'
    case 'cloudy':
      return 'linear-gradient(135deg, #2563eb 0%, #3b82f6 50%, #60a5fa 100%)'
    case 'overcast':
      return 'linear-gradient(135deg, #334155 0%, #475569 55%, #64748b 100%)'
    case 'lightRain':
      return 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 52%, #475569 100%)'
    case 'heavyRain':
      return 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 55%, #334155 100%)'
    case 'thunderstorm':
      return 'linear-gradient(135deg, #090d16 0%, #1e1b4b 52%, #312e81 100%)'
    case 'snow':
      return 'linear-gradient(135deg, #334155 0%, #526680 50%, #7c93ad 100%)'
    case 'windy':
      return 'linear-gradient(135deg, #0f766e 0%, #0d9488 52%, #14b8a6 100%)'
    case 'fog':
      return 'linear-gradient(135deg, #52525b 0%, #71717a 52%, #9ca3af 100%)'
    case 'clearNight':
      return 'linear-gradient(135deg, #020617 0%, #0f172a 52%, #1e1b4b 100%)'
  }
})

const hourlyRange = computed(() => {
  const temps = defaultWeatherData.value.hourly.map((h) => h.temp)
  if (!temps.length)
    return { min: defaultWeatherData.value.temp - 3, max: defaultWeatherData.value.temp + 3 }
  return {
    min: Math.min(...temps, defaultWeatherData.value.temp),
    max: Math.max(...temps, defaultWeatherData.value.temp),
  }
})

const aqiBarStyle = computed(() => {
  const aqi = defaultWeatherData.value.aqi
  const pct = Math.min(100, Math.max(12, Math.round((aqi / 200) * 100)))
  const color = aqi <= 50 ? '#34d399' : aqi <= 100 ? '#fbbf24' : '#f87171'
  return { width: `${pct}%`, backgroundColor: color }
})

const lifestyleTip = computed(() => {
  const { temp, aqi, humidity } = defaultWeatherData.value
  const hum = Number.parseInt(humidity, 10) || 50

  if (aqi > 100) return '空气质量一般，敏感人群减少外出。'
  if (scene.value === 'thunderstorm') return '强对流雷雨，请尽量留在室内躲避。'
  if (scene.value === 'heavyRain') return '雨势较大，低洼积水路段注意绕行。'
  if (scene.value === 'fog') return '能见度偏低，驾车出行请开启雾灯。'
  if (scene.value === 'windy') return '阵风较强，出行注意防风与高空物。'
  if (scene.value === 'snow') return '雪花纷飞，外出注意防寒与路面防滑。'
  if (scene.value === 'lightRain') return '细雨绵绵，出门请随身携带雨伞。'

  if (temp >= 33) return '高温炙烤，尽量避开午后户外暴晒。'
  if (temp >= 28 && scene.value === 'sunny') return '阳光炽烈，外出注意防晒与补水。'
  if (temp <= 5) return '寒意较浓，外出注意防风与保暖。'
  if (temp <= 14) return '早晚微凉，建议搭配薄外套出行。'

  if (hum >= 80) return '空气偏潮湿，注意防潮与室内通风。'
  if (hum <= 35) return '空气偏干燥，记得多喝水注意保湿。'

  switch (scene.value) {
    case 'clearNight':
      return '夜空澄澈，晚风轻拂适合夜间散步。'
    case 'overcast':
      return '厚云遮日微凉，适合室内专注工作。'
    case 'cloudy':
      return '云卷云舒，体感舒适适宜户外出行。'
    case 'sunny':
    default:
      return '晴空万里，适合户外散步与晾晒。'
  }
})

function conditionColor(cond: WeatherCondition) {
  switch (cond) {
    case 'sunny':
      return '#fde047'
    case 'cloudy':
      return '#e2e8f0'
    case 'rainy':
      return '#7dd3fc'
    case 'snowy':
      return '#f8fafc'
  }
}

function formatHour24(raw: string) {
  const m = raw.match(/(上午|下午|晚上)?\s*(\d{1,2}):(\d{2})/)
  if (!m) return raw
  let hour = Number(m[2])
  if ((m[1] === '下午' || m[1] === '晚上') && hour < 12) hour += 12
  return `${hour}时`
}

const dayNodes = computed(() => {
  const data = defaultWeatherData.value
  const h = data.hourly
  return [
    { time: '现在', icon: data.condition, temp: data.temp },
    ...(h[1] ? [{ time: formatHour24(h[1].time), icon: h[1].icon, temp: h[1].temp }] : []),
    ...(h[3] ? [{ time: formatHour24(h[3].time), icon: h[3].icon, temp: h[3].temp }] : []),
  ]
})

function getBarHeight(temp: number) {
  const span = Math.max(1, hourlyRange.value.max - hourlyRange.value.min)
  return Math.round(10 + ((temp - hourlyRange.value.min) / span) * 16)
}

onMounted(() => {
  if (isPreview) return
  particleEngine.start(scene.value)
  particleEngine.observe()
})

watch(scene, (next) => {
  if (isPreview) return
  particleEngine.setWeather(next)
})

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function handleMouseMove(e: MouseEvent) {
  const el = shellRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  const cx = rect.width / 2
  const cy = rect.height / 2
  const nx = (x - cx) / cx
  const ny = (y - cy) / cy

  particleEngine.setPointer(x, y, true)

  if (reducedMotion) {
    glareStyle.value = { '--mx': `${x}px`, '--my': `${y}px` }
    return
  }

  const maxTilt = rect.width < 120 ? 6 : 4
  const rx = (ny * -maxTilt).toFixed(2)
  const ry = (nx * maxTilt).toFixed(2)
  glareStyle.value = {
    '--mx': `${x}px`,
    '--my': `${y}px`,
    '--px': `${(nx * 2.5).toFixed(2)}px`,
    '--py': `${(ny * 2.5).toFixed(2)}px`,
    transform: `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg)`,
  }
}

function handleMouseLeave() {
  particleEngine.setPointer(0, 0, false)
  glareStyle.value = {
    '--px': '0px',
    '--py': '0px',
    transform: 'perspective(700px) rotateX(0deg) rotateY(0deg)',
  }
}

function handleWidgetClick(event: MouseEvent) {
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
      ref="shellRef"
      class="weather-widget-shell"
      :class="[`weather-widget-${layoutSize}`, { 'is-shaking': isShaking }]"
      :style="[{ background: sceneGradient }, glareStyle]"
      :aria-label="`${activeCity} ${defaultWeatherData.conditionCn} ${defaultWeatherData.temp}度`"
      @mousemove="handleMouseMove"
      @mouseleave="handleMouseLeave"
    >
      <canvas ref="canvasRef" class="widget-canvas" />
      <div class="widget-lightning-flash" :class="{ active: isLightningFlash }" />
      <div class="widget-specular-glare" />

      <div class="widget-content">
        <!-- 1x1 -->
        <div v-if="layoutSize === '1x1'" class="w1x1-inner">
          <div class="w1x1-top">
            <div class="w1x1-icon" @click.stop="particleEngine.triggerBurst()">
              <WeatherAnimatedIcon :scene="scene" />
            </div>
            <span class="w1x1-status">{{ defaultWeatherData.conditionCn }}</span>
          </div>
          <div class="w1x1-temp">{{ defaultWeatherData.temp }}°</div>
        </div>

        <!-- 1x2 横向 -->
        <div v-else-if="layoutSize === '1x2'" class="w1x2-inner">
          <div class="w1x2-left">
            <div class="w1x2-icon" @click.stop="particleEngine.triggerBurst()">
              <WeatherAnimatedIcon :scene="scene" />
            </div>
            <div class="w1x2-info">
              <div class="w1x2-city">{{ activeCity }}</div>
              <div class="w1x2-cond">{{ defaultWeatherData.conditionCn }}</div>
            </div>
          </div>
          <div class="w1x2-right">
            <div class="w1x2-temp">{{ defaultWeatherData.temp }}°</div>
            <div class="w1x2-hl">H:{{ hourlyRange.max }}° L:{{ hourlyRange.min }}°</div>
          </div>
        </div>

        <!-- 2x1 纵向 -->
        <div v-else-if="layoutSize === '2x1'" class="w2x1-inner">
          <div>
            <div class="w2x1-city">{{ activeCity }}</div>
            <div class="w2x1-temp">{{ defaultWeatherData.temp }}°</div>
          </div>
          <div class="w2x1-mid">
            <div class="w2x1-icon" @click.stop="particleEngine.triggerBurst()">
              <WeatherAnimatedIcon :scene="scene" />
            </div>
            <span class="w2x1-pill">{{ defaultWeatherData.conditionCn }}</span>
          </div>
          <div class="w2x1-list">
            <div v-for="node in dayNodes" :key="node.time" class="w2x1-row">
              <span class="muted">{{ node.time }}</span>
              <span
                class="material-symbols-outlined row-cond-icon"
                :style="{ color: conditionColor(node.icon) }"
              >
                {{ engine.getWeatherIcon(node.icon) }}
              </span>
              <span>{{ node.temp }}°</span>
            </div>
          </div>
        </div>

        <!-- 2x2 标准全能卡 -->
        <div v-else-if="layoutSize === '2x2'" class="w2x2-inner">
          <div class="w2x2-top">
            <div>
              <div class="w2x2-city">{{ activeCity }}</div>
              <div class="w2x2-temp">{{ defaultWeatherData.temp }}°</div>
              <div class="w2x2-meta">{{ hourlyRange.min }}° ~ {{ hourlyRange.max }}°</div>
            </div>
            <div class="w2x2-icon-wrap" @click.stop="particleEngine.triggerBurst()">
              <div class="w2x2-icon">
                <WeatherAnimatedIcon :scene="scene" />
              </div>
              <span class="w2x2-status">{{ defaultWeatherData.conditionCn }}</span>
            </div>
          </div>

          <div class="w2x2-hours glass-subcard">
            <div
              v-for="h in defaultWeatherData.hourly.slice(0, 4)"
              :key="h.time"
              class="w2x2-hour-item"
            >
              <span class="hour-time">{{ formatHour24(h.time) }}</span>
              <span
                class="material-symbols-outlined hour-cond-icon"
                :style="{ color: conditionColor(h.icon) }"
              >
                {{ engine.getWeatherIcon(h.icon) }}
              </span>
              <span>{{ h.temp }}°</span>
            </div>
          </div>

          <div class="w2x2-bottom">
            <div class="w2x2-stat-card glass-subcard">
              <span class="w2x2-stat-label">空气质量</span>
              <span class="w2x2-stat-val">
                {{ defaultWeatherData.aqi }} · {{ defaultWeatherData.aqiText }}
              </span>
            </div>
            <div class="w2x2-stat-card glass-subcard">
              <span class="w2x2-stat-label">风力湿度</span>
              <span class="w2x2-stat-val">
                {{
                  defaultWeatherData.wind.includes(' ')
                    ? defaultWeatherData.wind.replace(/^[^\s]+\s*/, '')
                    : defaultWeatherData.wind
                }}
                · {{ defaultWeatherData.humidity }}
              </span>
            </div>
          </div>
        </div>

        <!-- 2x4 全景仪表盘 -->
        <div v-else class="w2x4-inner">
          <div class="w2x4-left">
            <div class="w2x4-city-row">
              <span class="w2x4-city">{{ activeCity }}</span>
              <span class="w2x4-badge glass-pill">{{ defaultWeatherData.conditionCn }}</span>
            </div>
            <div class="w2x4-hero">
              <div class="w2x4-icon" @click.stop="particleEngine.triggerBurst()">
                <WeatherAnimatedIcon :scene="scene" />
              </div>
              <div>
                <div class="w2x4-temp">{{ defaultWeatherData.temp }}°</div>
                <div class="w2x4-hl">{{ hourlyRange.min }}° ~ {{ hourlyRange.max }}°</div>
              </div>
            </div>
            <div class="w2x4-tip glass-subcard">
              <span>{{ lifestyleTip }}</span>
            </div>
          </div>

          <div class="w2x4-right">
            <div class="w2x4-chart-box glass-subcard">
              <div class="w2x4-chart-header">
                <span>未来气温趋势</span>
                <span>双击查看 7 日预报</span>
              </div>
              <div class="w2x4-bars">
                <div v-for="h in defaultWeatherData.hourly" :key="h.time" class="w2x4-bar-col">
                  <span class="w2x4-bar-temp">{{ h.temp }}°</span>
                  <div class="w2x4-bar-fill" :style="{ height: `${getBarHeight(h.temp)}px` }" />
                  <span class="w2x4-bar-time">{{ formatHour24(h.time) }}</span>
                </div>
              </div>
            </div>

            <div class="w2x4-metrics">
              <div class="w2x4-metric-card glass-subcard">
                <span class="w2x4-m-title">空气质量</span>
                <span class="w2x4-m-val">
                  {{ defaultWeatherData.aqi }} · {{ defaultWeatherData.aqiText }}
                </span>
                <div class="aqi-track">
                  <div class="aqi-bar" :style="aqiBarStyle" />
                </div>
              </div>
              <div class="w2x4-metric-card glass-subcard">
                <span class="w2x4-m-title">相对湿度</span>
                <span class="w2x4-m-val">{{ defaultWeatherData.humidity }}</span>
                <span class="w2x4-m-sub">体感舒适</span>
              </div>
              <div class="w2x4-metric-card glass-subcard">
                <span class="w2x4-m-title">风向风力</span>
                <span class="w2x4-m-val">
                  {{
                    defaultWeatherData.wind.includes(' ')
                      ? defaultWeatherData.wind.split(' ')[1]
                      : defaultWeatherData.wind
                  }}
                </span>
                <span class="w2x4-m-sub">
                  {{
                    defaultWeatherData.wind.includes(' ')
                      ? defaultWeatherData.wind.split(' ')[0]
                      : '实时风速'
                  }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>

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
.widget-shell .weather-widget-shell {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border: 0;
  color: #ffffff;
  container-type: size;
  transform-style: preserve-3d;
  will-change: transform;
  box-shadow:
    0 18px 34px -10px rgba(15, 23, 42, 0.32),
    0 4px 10px -2px rgba(15, 23, 42, 0.14),
    inset 0 1px 1px rgba(255, 255, 255, 0.45),
    inset 0 0 0 1px rgba(255, 255, 255, 0.18);
  transition:
    transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    background 0.6s ease;
  user-select: none;
  cursor: pointer;
}
.weather-widget-shell.is-shaking {
  animation: thunderShake 0.14s ease-in-out;
}
@keyframes thunderShake {
  0%,
  100% {
    translate: 0 0;
  }
  25% {
    translate: -1.5px 1px;
  }
  50% {
    translate: 1.5px -1px;
  }
  75% {
    translate: -1px -0.5px;
  }
}
.widget-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
  pointer-events: none;
}
.widget-lightning-flash {
  position: absolute;
  inset: 0;
  z-index: 2;
  background: radial-gradient(
    circle at 50% 20%,
    rgba(255, 255, 255, 0.92),
    rgba(199, 210, 254, 0.58)
  );
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.06s ease-out;
}
.widget-lightning-flash.active {
  opacity: 0.6;
}
.widget-specular-glare {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
  opacity: 0;
  background: radial-gradient(
    circle 130px at var(--mx, 50%) var(--my, 50%),
    rgba(255, 255, 255, 0.3),
    transparent 72%
  );
  transition: opacity 0.25s ease;
  mix-blend-mode: overlay;
}
.weather-widget-shell:hover .widget-specular-glare {
  opacity: 1;
}
.widget-content {
  position: relative;
  z-index: 3;
  width: 100%;
  height: 100%;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
}
.glass-pill {
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.22);
  backdrop-filter: blur(8px);
}
.glass-subcard {
  background: rgba(15, 23, 42, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(8px);
}

/* 1x1 */
.w1x1-inner {
  width: 100%;
  height: 100%;
  padding: clamp(7px, 9cqw, 10px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.w1x1-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2px;
}
.w1x1-icon {
  width: clamp(24px, 32cqw, 32px);
  height: clamp(24px, 32cqw, 32px);
  flex: none;
}
.w1x1-status {
  font-size: clamp(9px, 11cqw, 11px);
  font-weight: 700;
  background: rgba(255, 255, 255, 0.18);
  padding: 2px 5px;
  border-radius: 7px;
  white-space: nowrap;
}
.w1x1-temp {
  font-size: clamp(20px, 28cqw, 28px);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.03em;
}

/* 1x2 横向 */
.w1x2-inner {
  width: 100%;
  height: 100%;
  padding: 10px 15px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.w1x2-left {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}
.w1x2-icon {
  width: 38px;
  height: 38px;
  flex: none;
}
.w1x2-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.w1x2-city {
  font-size: 13px;
  font-weight: 700;
  line-height: 1.2;
}
.w1x2-cond {
  font-size: 11px;
  font-weight: 600;
  line-height: 1.2;
  opacity: 0.86;
  white-space: nowrap;
}
.w1x2-right {
  text-align: right;
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.w1x2-temp {
  font-size: 28px;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}
.w1x2-hl {
  font-size: 10px;
  font-weight: 600;
  opacity: 0.88;
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
}

/* 2x1 纵向 */
.w2x1-inner {
  width: 100%;
  height: 100%;
  padding: 12px 4px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  text-align: center;
}
.w2x1-city {
  font-size: 11px;
  font-weight: 700;
  line-height: 1.2;
}
.w2x1-temp {
  font-size: 24px;
  font-weight: 800;
  line-height: 1.05;
  margin-top: 2px;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}
.w2x1-mid {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}
.w2x1-icon {
  width: 34px;
  height: 34px;
}
.w2x1-pill {
  font-size: 11px;
  font-weight: 600;
  opacity: 0.92;
  white-space: nowrap;
}
.w2x1-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding-top: 2px;
}
.w2x1-row {
  display: grid;
  grid-template-columns: 20px 12px 18px;
  align-items: center;
  gap: 4px;
  font-size: 9px;
  font-weight: 600;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.row-cond-icon {
  font-size: 12px;
  line-height: 1;
  justify-self: center;
}
.w2x1-row .muted {
  opacity: 0.85;
  text-align: left;
}
.w2x1-row > span:last-child {
  text-align: right;
}

/* 2x2 */
.w2x2-inner {
  width: 100%;
  height: 100%;
  padding: clamp(9px, 5cqw, 13px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 5px;
}
.w2x2-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}
.w2x2-city {
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: clamp(11px, 5.5cqw, 13px);
  font-weight: 700;
}
.loc-pin {
  font-size: 13px;
  opacity: 0.9;
}
.city-config-btn {
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  padding: 0;
  display: inline-flex;
  align-items: center;
}
.city-config-btn .material-symbols-outlined {
  font-size: 12px;
}
.w2x2-temp {
  font-size: clamp(24px, 15cqw, 34px);
  font-weight: 800;
  line-height: 1;
  margin-top: 2px;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}
.w2x2-meta {
  font-size: 10px;
  opacity: 0.88;
  margin-top: 2px;
  font-variant-numeric: tabular-nums;
}
.w2x2-icon-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
}
.w2x2-status {
  font-size: 10.5px;
  font-weight: 700;
}
.w2x2-icon {
  width: clamp(32px, 18cqw, 44px);
  height: clamp(32px, 18cqw, 44px);
}
.inline-search-bar {
  display: flex;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 12px;
}
.inline-search-bar input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: #fff;
  font-size: 12px;
  outline: none;
}
.inline-search-bar input::placeholder {
  color: rgba(255, 255, 255, 0.65);
}
.inline-search-bar button {
  border: 0;
  border-radius: 8px;
  padding: 3px 8px;
  background: rgba(255, 255, 255, 0.24);
  color: #fff;
  font-size: 11px;
  cursor: pointer;
}
.w2x2-hours {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  padding: 5px 4px;
  border-radius: 11px;
}
.w2x2-hour-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  font-size: 10.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.hour-time {
  font-size: 9.5px;
  opacity: 0.82;
}
.hour-cond-icon {
  font-size: 14px;
  line-height: 1.1;
}
.w2x2-bottom {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px;
}
.w2x2-stat-card {
  padding: 5px 8px;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.w2x2-stat-label {
  font-size: 9.5px;
  opacity: 0.8;
  white-space: nowrap;
}
.w2x2-stat-val {
  font-size: 10.5px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 2x4 全景仪表盘 */
.w2x4-inner {
  width: 100%;
  height: 100%;
  padding: clamp(9px, 2.8cqw, 13px);
  display: grid;
  grid-template-columns: 39% 1fr;
  gap: clamp(8px, 2.2cqw, 12px);
}
.w2x4-left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-right: 1px solid rgba(255, 255, 255, 0.18);
  padding-right: clamp(8px, 2cqw, 11px);
  min-width: 0;
  min-height: 0;
}
.w2x4-city-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.w2x4-city {
  font-size: clamp(12px, 3cqw, 14px);
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.w2x4-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  flex: none;
}
.w2x4-hero {
  display: flex;
  align-items: center;
  gap: 8px;
}
.w2x4-icon {
  width: clamp(34px, 10cqw, 48px);
  height: clamp(34px, 10cqw, 48px);
  flex: none;
}
.w2x4-temp {
  font-size: clamp(26px, 8cqw, 36px);
  font-weight: 800;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.w2x4-hl {
  font-size: 10px;
  opacity: 0.9;
  margin-top: 3px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.w2x4-tip {
  font-size: 10px;
  line-height: 1.4;
  padding: 6px 9px;
  border-radius: 10px;
}
.w2x4-tip span {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.w2x4-right {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
  min-height: 0;
}
.w2x4-chart-box {
  padding: 7px 10px;
  border-radius: 12px;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.w2x4-chart-header {
  display: flex;
  justify-content: space-between;
  font-size: 9.5px;
  opacity: 0.85;
}
.w2x4-bars {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
  align-items: end;
  height: 52px;
  padding-top: 2px;
}
.w2x4-bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  height: 100%;
  gap: 2px;
}
.w2x4-bar-temp {
  font-size: 9.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.w2x4-bar-fill {
  width: 11px;
  border-radius: 6px;
  background: linear-gradient(to top, rgba(255, 255, 255, 0.35), rgba(255, 255, 255, 0.92));
  transition: height 0.4s ease;
}
.w2x4-bar-time {
  font-size: 9px;
  opacity: 0.82;
  font-variant-numeric: tabular-nums;
}
.w2x4-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  flex: none;
}
.w2x4-metric-card {
  padding: 6px 8px;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 2px;
  min-width: 0;
}
.w2x4-m-title {
  font-size: 9.5px;
  opacity: 0.82;
  white-space: nowrap;
}
.w2x4-m-val {
  font-size: 11.5px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.w2x4-m-sub {
  font-size: 9.5px;
  opacity: 0.85;
  white-space: nowrap;
}
.aqi-track {
  width: 100%;
  height: 4px;
  background: rgba(255, 255, 255, 0.22);
  border-radius: 999px;
  overflow: hidden;
}
.aqi-bar {
  height: 100%;
  border-radius: 999px;
  transition:
    width 0.4s ease,
    background-color 0.4s ease;
}
</style>
