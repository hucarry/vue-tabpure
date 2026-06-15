<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '下班倒计时'

// 摸鱼配置结构
interface OffworkConfig {
  workdays: number[] // 1-7 for Monday-Sunday
  workTimeStart: string // "09:00"
  workTimeEnd: string // "18:00"
  salary: number // 月薪
  payday: number // 发薪日 (1-31)
  fontColor: string // CSS color
  bgColor: string // CSS background
  fontFamily: string // HarmonyOS, Inter...
  showPayday: boolean
  showFriday: boolean
  showHoliday: boolean
  showIncome: boolean
}

const defaultConfig: OffworkConfig = {
  workdays: [1, 2, 3, 4, 5],
  workTimeStart: '09:00',
  workTimeEnd: '18:00',
  salary: 15000,
  payday: 10,
  fontColor: '#333333',
  bgColor: '#f8fafc',
  fontFamily: 'HarmonyOS',
  showPayday: true,
  showFriday: true,
  showHoliday: true,
  showIncome: true,
}

const storageKey = 'itab-offwork-config'
const config = ref<OffworkConfig>(
  (() => {
    try {
      const raw = localStorage.getItem(storageKey)
      return raw ? JSON.parse(raw) : defaultConfig
    } catch {
      return defaultConfig
    }
  })(),
)

function saveConfig() {
  localStorage.setItem(storageKey, JSON.stringify(config.value))
}

// 倒计时核心计算
const now = ref(new Date())
let timer: number | undefined

onMounted(() => {
  timer = window.setInterval(() => {
    now.value = new Date()
  }, 1000)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})

// 今天是否为工作日
const isWorkday = computed(() => {
  let day = now.value.getDay()
  if (day === 0) day = 7 // Sunday is 7
  return config.value.workdays.includes(day)
})

// 今日已赚金额计算
const todayIncome = computed(() => {
  if (!isWorkday.value) return 0

  const [startH, startM] = config.value.workTimeStart.split(':').map(Number)
  const [endH, endM] = config.value.workTimeEnd.split(':').map(Number)
  if (startH === undefined || startM === undefined || endH === undefined || endM === undefined)
    return 0

  const workStart = new Date(now.value)
  workStart.setHours(startH, startM, 0, 0)

  const workEnd = new Date(now.value)
  workEnd.setHours(endH, endM, 0, 0)

  const totalWorkMs = workEnd.getTime() - workStart.getTime()
  if (totalWorkMs <= 0) return 0

  // 假设一个月有 21.75 天工作日
  const dailySalary = config.value.salary / 21.75
  const salaryPerMs = dailySalary / totalWorkMs

  const currentMs = now.value.getTime()
  if (currentMs < workStart.getTime()) return 0
  if (currentMs > workEnd.getTime()) return dailySalary

  const elapsedMs = currentMs - workStart.getTime()
  return Number((elapsedMs * salaryPerMs).toFixed(3))
})

// 倒计时字符串
const countdownText = computed(() => {
  const [endH, endM] = config.value.workTimeEnd.split(':').map(Number)
  if (endH === undefined || endM === undefined) return '00:00:00'

  const workEnd = new Date(now.value)
  workEnd.setHours(endH, endM, 0, 0)

  const [startH, startM] = config.value.workTimeStart.split(':').map(Number)
  const workStart = new Date(now.value)
  if (startH !== undefined && startM !== undefined) {
    workStart.setHours(startH, startM, 0, 0)
  }

  if (now.value.getTime() > workEnd.getTime()) {
    return '已下班啦！'
  }
  if (now.value.getTime() < workStart.getTime()) {
    return '还没上班呢'
  }

  const diffSecs = Math.floor((workEnd.getTime() - now.value.getTime()) / 1000)
  const hours = Math.floor(diffSecs / 3600)
  const mins = Math.floor((diffSecs % 3600) / 60)
  const secs = diffSecs % 60

  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
})

// 距离周五倒计时
const daysToFriday = computed(() => {
  const day = now.value.getDay() // 0-6 (Sun-Sat)
  if (day === 5) return 0
  if (day === 6) return 6
  return 5 - day
})

// 距离发薪日
const daysToPayday = computed(() => {
  const todayDate = now.value.getDate()
  const pDay = config.value.payday
  if (todayDate === pDay) return 0
  if (todayDate < pDay) return pDay - todayDate

  // 下个月发薪日
  const year = now.value.getFullYear()
  const month = now.value.getMonth()
  const lastDayOfCurrentMonth = new Date(year, month + 1, 0).getDate()
  return lastDayOfCurrentMonth - todayDate + pDay
})

// 距离端午/下个主要节日 (Mock法定假日倒计时)
const daysToHoliday = computed(() => {
  // 假定下个主要节日是国庆节 (假设 10 月 1 日)
  const targetHoliday = new Date(now.value.getFullYear(), 9, 1)
  if (now.value.getTime() > targetHoliday.getTime()) {
    targetHoliday.setFullYear(now.value.getFullYear() + 1)
  }
  const diffTime = targetHoliday.getTime() - now.value.getTime()
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
})

// 样式配置与编辑状态
const showSettings = ref(false)

// 解决拖拽冲突的 pointer 监控逻辑
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)
const dragClickThreshold = 6

function handlePointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  pointerStart.value = { x: event.clientX, y: event.clientY }
  hasDragged.value = false
}

function handlePointerMove(event: PointerEvent) {
  if (!pointerStart.value) return
  const dist = Math.hypot(
    event.clientX - pointerStart.value.x,
    event.clientY - pointerStart.value.y,
  )
  if (dist > dragClickThreshold) {
    hasDragged.value = true
  }
}

function handlePointerUp(event: PointerEvent) {
  if (event.button !== 0) return
  if (hasDragged.value) {
    pointerStart.value = null
    hasDragged.value = false
    return
  }
  pointerStart.value = null
  hasDragged.value = false

  const target = event.target as HTMLElement
  if (target.closest('button') || target.closest('input') || target.closest('select')) {
    return
  }

  showSettings.value = true
}

const colorPresets = [
  '#ffffff',
  '#fffae6',
  '#e6f7ff',
  '#f6ffed',
  '#fff0f6',
  '#1e293b',
  '#ef4444',
  '#f59e0b',
  '#10b981',
  '#3b82f6',
]
const bgPresets = [
  '#ffffff',
  '#fbbf24',
  '#f87171',
  '#78350f',
  '#34d399',
  '#0284c7',
  '#a16207',
  '#fef08a',
  '#1e293b',
  '#b91c1c',
  '#1d4ed8',
  '#52525b',
  'linear-gradient(135deg, #fdfcfb 0%, #e2d1c3 100%)',
  'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)',
  'linear-gradient(135deg, #ff9a9e 0%, #fecfef 99%, #fecfef 100%)',
]

const fontColorStyle = computed(() => {
  return config.value.fontColor.startsWith('linear-gradient')
    ? 'transparent'
    : config.value.fontColor
})

const backgroundImageStyle = computed(() => {
  return config.value.bgColor.startsWith('linear-gradient') ? config.value.bgColor : 'none'
})

const backgroundColorStyle = computed(() => {
  return config.value.bgColor.startsWith('linear-gradient') ? 'transparent' : config.value.bgColor
})
</script>

<template>
  <div class="offwork-widget-shell" :class="`offwork-widget-shell-${layoutSize}`">
    <article
      class="offwork-widget"
      :class="[`offwork-widget-${layoutSize}`]"
      :style="{
        color: fontColorStyle,
        backgroundImage: backgroundImageStyle,
        backgroundColor: backgroundColorStyle,
        fontFamily: config.fontFamily,
      }"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <!-- 1x1 极小尺寸 -->
      <div v-if="layoutSize === '1x1'" class="offwork-tile-1x1">
        <span class="mini-title">下班</span>
        <span class="mini-clock"
          >{{ countdownText.split(':')[0] }}:{{ countdownText.split(':')[1] }}</span
        >
      </div>

      <!-- 1x2 扁长尺寸 -->
      <div v-else-if="layoutSize === '1x2'" class="offwork-tile-1x2">
        <div class="tile-row">
          <span class="clock-label">下班还有：</span>
          <span class="clock-val">{{ countdownText }}</span>
        </div>
      </div>

      <!-- 2x1 窄高尺寸 -->
      <div v-else-if="layoutSize === '2x1'" class="offwork-tile-2x1">
        <div class="col-layout">
          <span class="lbl">下班倒计时</span>
          <span class="val-clock">{{ countdownText }}</span>
          <div class="badge-col">
            <div class="badge" v-if="config.showFriday">
              <span class="lbl-b">周五</span>
              <span class="val-b">{{ daysToFriday }}天</span>
            </div>
            <div class="badge" v-if="config.showPayday">
              <span class="lbl-b">发薪</span>
              <span class="val-b">{{ daysToPayday }}天</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 2x2 标准网格 -->
      <div v-else-if="layoutSize === '2x2'" class="offwork-tile-2x2">
        <div class="main-countdown-area">
          <div class="countdown-left">
            <span class="countdown-title">下班还有</span>
            <span class="countdown-val">{{ countdownText }}</span>
          </div>
          <!-- 摸鱼小猫猫简笔装饰图 -->
          <div class="moyu-illustration">
            <svg viewBox="0 0 100 100" class="cat-svg">
              <path
                d="M20,60 C20,30 80,30 80,60 C80,75 20,75 20,60 Z"
                fill="#f59e0b"
                opacity="0.85"
              />
              <circle cx="40" cy="50" r="4" fill="#333" />
              <circle cx="60" cy="50" r="4" fill="#333" />
              <path d="M45,58 Q50,62 55,58" stroke="#333" stroke-width="2" fill="none" />
              <polygon points="25,35 38,45 28,48" fill="#f59e0b" />
              <polygon points="75,35 62,45 72,48" fill="#f59e0b" />
              <path
                d="M78,65 Q85,55 82,45"
                stroke="#f59e0b"
                stroke-width="6"
                fill="none"
                stroke-linecap="round"
              />
            </svg>
          </div>
        </div>

        <!-- 摸鱼明细卡片组 -->
        <div class="badges-row">
          <div class="badge" v-if="config.showPayday">
            <span class="badge-title">发薪日</span>
            <span class="badge-val">{{ daysToPayday }}天</span>
          </div>
          <div class="badge" v-if="config.showFriday">
            <span class="badge-title">周五还</span>
            <span class="badge-val">{{ daysToFriday }}天</span>
          </div>
          <div class="badge" v-if="config.showHoliday">
            <span class="badge-title">国庆节</span>
            <span class="badge-val">{{ daysToHoliday }}天</span>
          </div>
          <div class="badge money" v-if="config.showIncome">
            <span class="badge-title">今天赚了</span>
            <span class="badge-val">¥{{ todayIncome }}</span>
          </div>
        </div>
      </div>

      <!-- 2x4 宽磁贴尺寸 -->
      <div v-else-if="layoutSize === '2x4'" class="offwork-tile-2x4">
        <div class="tile-left-full">
          <div class="main-countdown-area">
            <div class="countdown-left">
              <span class="countdown-title">下班倒计时</span>
              <span class="countdown-val-large">{{ countdownText }}</span>
            </div>
            <!-- 摸鱼猫咪插画 -->
            <div class="moyu-illustration-large">
              <svg viewBox="0 0 100 100" class="cat-svg">
                <path
                  d="M20,60 C20,30 80,30 80,60 C80,75 20,75 20,60 Z"
                  fill="#f59e0b"
                  opacity="0.85"
                />
                <circle cx="40" cy="50" r="4" fill="#333" />
                <circle cx="60" cy="50" r="4" fill="#333" />
                <path d="M45,58 Q50,62 55,58" stroke="#333" stroke-width="2" fill="none" />
                <polygon points="25,35 38,45 28,48" fill="#f59e0b" />
                <polygon points="75,35 62,45 72,48" fill="#f59e0b" />
                <path
                  d="M78,65 Q85,55 82,45"
                  stroke="#f59e0b"
                  stroke-width="6"
                  fill="none"
                  stroke-linecap="round"
                />
              </svg>
            </div>
          </div>
          <div class="badges-row">
            <div class="badge" v-if="config.showPayday">
              <span class="badge-title">发薪日</span>
              <span class="badge-val">{{ daysToPayday }}天</span>
            </div>
            <div class="badge" v-if="config.showFriday">
              <span class="badge-title">周五还</span>
              <span class="badge-val">{{ daysToFriday }}天</span>
            </div>
            <div class="badge" v-if="config.showHoliday">
              <span class="badge-title">国庆节</span>
              <span class="badge-val">{{ daysToHoliday }}天</span>
            </div>
            <div class="badge money" v-if="config.showIncome">
              <span class="badge-title">今天已赚</span>
              <span class="badge-val">¥{{ todayIncome }}</span>
            </div>
          </div>
        </div>

        <div class="tile-right-status">
          <span class="status-header">摸鱼周报</span>
          <div class="income-stats-box">
            <span class="income-money-val">¥{{ todayIncome }}</span>
            <span class="income-lbl">今日已进账</span>
          </div>
          <div class="moyu-tips">💡 下班不是终点，摸鱼也是一门学问！</div>
        </div>
      </div>
    </article>

    <span class="offwork-widget-label">{{ title }}</span>

    <!-- 摸鱼自定义设置弹出面板 (Teleport) -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="showSettings" class="offwork-modal-overlay" @click.self="showSettings = false">
          <div class="offwork-modal-container">
            <button class="close-btn" @click="showSettings = false">
              <span class="material-symbols-outlined">close</span>
            </button>

            <h2>下班倒计时设置</h2>

            <div class="settings-form">
              <!-- 工作日 -->
              <div class="form-item">
                <label>工作日选择</label>
                <div class="weekdays-select">
                  <button
                    v-for="day in 7"
                    :key="day"
                    class="weekday-btn"
                    :class="{ active: config.workdays.includes(day) }"
                    @click="
                      config.workdays.includes(day)
                        ? (config.workdays = config.workdays.filter((d) => d !== day))
                        : config.workdays.push(day)
                    "
                  >
                    周{{ ['一', '二', '三', '四', '五', '六', '日'][day - 1] }}
                  </button>
                </div>
              </div>

              <!-- 时间段 -->
              <div class="form-row">
                <div class="form-item">
                  <label>上班时间</label>
                  <input v-model="config.workTimeStart" type="time" class="time-input" />
                </div>
                <div class="form-item">
                  <label>下班时间</label>
                  <input v-model="config.workTimeEnd" type="time" class="time-input" />
                </div>
              </div>

              <!-- 薪资与发薪日 -->
              <div class="form-row">
                <div class="form-item">
                  <label>月薪 (元)</label>
                  <input v-model.number="config.salary" type="number" class="num-input" />
                </div>
                <div class="form-item">
                  <label>发薪日 (号)</label>
                  <select v-model.number="config.payday" class="select-input">
                    <option v-for="d in 31" :key="d" :value="d">{{ d }}日</option>
                  </select>
                </div>
              </div>

              <!-- 字体与背景设置 -->
              <div class="form-item">
                <label>字体颜色</label>
                <div class="colors-presets">
                  <button
                    v-for="color in colorPresets"
                    :key="color"
                    class="preset-color-btn"
                    :style="{ backgroundColor: color }"
                    :class="{ active: config.fontColor === color }"
                    @click="config.fontColor = color"
                  ></button>
                </div>
              </div>

              <div class="form-item">
                <label>卡片背景</label>
                <div class="colors-presets">
                  <button
                    v-for="bg in bgPresets"
                    :key="bg"
                    class="preset-color-btn"
                    :style="{ background: bg }"
                    :class="{ active: config.bgColor === bg }"
                    @click="config.bgColor = bg"
                  ></button>
                </div>
              </div>

              <!-- 显示设置 -->
              <div class="form-item">
                <label>显示内容选项</label>
                <div class="checkbox-row">
                  <label><input type="checkbox" v-model="config.showPayday" /> 发薪日</label>
                  <label><input type="checkbox" v-model="config.showFriday" /> 距离周五</label>
                  <label><input type="checkbox" v-model="config.showHoliday" /> 下一节日</label>
                  <label><input type="checkbox" v-model="config.showIncome" /> 今天赚了</label>
                </div>
              </div>

              <div class="form-actions">
                <button
                  class="save-btn"
                  @click="saveConfig(); showSettings = false"
                >
                  保存配置
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.offwork-widget-shell {
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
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

.offwork-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: var(--widget-radius-2x2, 32px);
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  user-select: none;
  cursor: pointer;
  box-sizing: border-box;
}
.offwork-widget:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.25);
}

.offwork-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
}
.offwork-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
}
.offwork-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
}
.offwork-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.offwork-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}

.offwork-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.offwork-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.offwork-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.offwork-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.offwork-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

/* 1x1 Style */
.offwork-tile-1x1 {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  padding: 4px;
}
.mini-title {
  font-size: 11px;
  font-weight: bold;
  opacity: 0.6;
}
.mini-clock {
  font-size: 18px;
  font-weight: 800;
}

/* 1x2 Style */
.offwork-tile-1x2 {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 0 16px;
}
.tile-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.clock-label {
  font-size: 13px;
  font-weight: bold;
  opacity: 0.7;
}
.clock-val {
  font-size: 18px;
  font-weight: 800;
}

/* 2x1 Style */
.offwork-tile-2x1 {
  height: 100%;
  padding: 12px 6px;
}
.col-layout {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
}
.col-layout .lbl {
  font-size: 10px;
  font-weight: bold;
  opacity: 0.6;
}
.val-clock {
  font-size: 14px;
  font-weight: 800;
}
.badge-col {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* 2x2 Style */
.offwork-tile-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 14px;
  justify-content: space-between;
}
.main-countdown-area {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-grow: 1;
}
.countdown-left {
  display: flex;
  flex-direction: column;
}
.countdown-title {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.7;
}
.countdown-val {
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.5px;
}
.moyu-illustration {
  width: 48px;
  height: 48px;
}
.cat-svg {
  width: 100%;
  height: 100%;
}
.badges-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
}
.badge {
  background: rgba(0, 0, 0, 0.04);
  border: 1px solid rgba(0, 0, 0, 0.05);
  border-radius: 8px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.badge-title {
  font-size: 9px;
  opacity: 0.55;
}
.badge-val {
  font-size: 11px;
  font-weight: bold;
  margin-top: 1px;
}
.badge.money {
  background: rgba(245, 158, 11, 0.08);
  border-color: rgba(245, 158, 11, 0.15);
}

/* 2x4 Style */
.offwork-tile-2x4 {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  height: 100%;
  padding: 16px;
  gap: 16px;
}
.tile-left-full {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-right: 1px solid rgba(0, 0, 0, 0.06);
  padding-right: 16px;
}
.countdown-val-large {
  font-size: 32px;
  font-weight: 900;
}
.moyu-illustration-large {
  width: 58px;
  height: 58px;
}
.tile-right-status {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.status-header {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.65;
}
.income-stats-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px;
  background: rgba(245, 158, 11, 0.08);
  border-radius: 12px;
  border: 1px dashed rgba(245, 158, 11, 0.2);
}
.income-money-val {
  font-size: 20px;
  font-weight: 900;
  color: #d97706;
}
.income-lbl {
  font-size: 9px;
  opacity: 0.6;
}
.moyu-tips {
  font-size: 10px;
  line-height: 1.5;
  opacity: 0.7;
}

/* Modal Styling */
.offwork-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.75);
  backdrop-filter: blur(12px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}
.offwork-modal-container {
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 24px;
  width: 500px;
  max-width: 90vw;
  padding: 24px;
  position: relative;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.25);
  color: #1e293b;
}
.offwork-modal-container h2 {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 20px;
}
.close-btn {
  position: absolute;
  top: 18px;
  right: 18px;
  background: none;
  border: none;
  color: #64748b;
  cursor: pointer;
}
.close-btn:hover {
  color: #0f172a;
}
.settings-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.form-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.form-item label {
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
}
.weekdays-select {
  display: flex;
  gap: 6px;
}
.weekday-btn {
  flex: 1;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 8px 0;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}
.weekday-btn.active {
  background: #3b82f6;
  color: white;
  border-color: #3b82f6;
}
.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.time-input,
.num-input,
.select-input {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  color: #1e293b;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
}
.colors-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.preset-color-btn {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.1);
  cursor: pointer;
  position: relative;
}
.preset-color-btn.active::after {
  content: '✓';
  color: #a855f7;
  font-weight: bold;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 11px;
}
.checkbox-row {
  display: flex;
  gap: 16px;
}
.checkbox-row label {
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.save-btn {
  background: #3b82f6;
  color: white;
  border: none;
  padding: 10px;
  border-radius: 10px;
  font-weight: bold;
  cursor: pointer;
  width: 100%;
}
.save-btn:hover {
  background: #2563eb;
}

.offwork-widget-label {
  display: block;
  width: 100%;
  text-align: center;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.75);
  margin-top: 6px;
}

/* Modal Transition */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
