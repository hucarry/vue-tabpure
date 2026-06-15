<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

// --- Types ---
interface WoodenFishConfig {
  customText: string
  autoplay: boolean
  autoplaySpeed: number // ms (e.g., 1000)
  volume: number // 0 to 1
  pitch: number // 0.5 to 2.0
  theme: 'classic' | 'gold' | 'jade' | 'sakura' | 'neon'
}

interface ClickRecord {
  id: number
  text: string
  x: number
  y: number
}

// --- Defaults ---
const defaultConfig: WoodenFishConfig = {
  customText: '功德 +1',
  autoplay: false,
  autoplaySpeed: 1000,
  volume: 0.8,
  pitch: 1.0,
  theme: 'classic',
}

const STORAGE_CONFIG_KEY = 'itab-woodenfish-config'
const STORAGE_STATS_KEY = 'itab-woodenfish-stats'

// --- State ---
const config = ref<WoodenFishConfig>({ ...defaultConfig })
const totalCount = ref(0)
const todayCount = ref(0)
const history = ref<Record<string, number>>({})
const showSettings = ref(false)

// Floating texts
const floatingTexts = ref<ClickRecord[]>([])
let floatId = 0

// Animation state
const isThumping = ref(false)
const stickHit = ref(false)

// Autoplay Timer
let autoplayInterval: number | undefined

// --- Load / Save Data ---
function loadData() {
  try {
    const rawConfig = localStorage.getItem(STORAGE_CONFIG_KEY)
    if (rawConfig) {
      config.value = { ...defaultConfig, ...JSON.parse(rawConfig) }
    }
  } catch (e) {
    console.error('Failed to load woodenfish config', e)
  }

  try {
    const rawStats = localStorage.getItem(STORAGE_STATS_KEY)
    if (rawStats) {
      const parsed = JSON.parse(rawStats)
      totalCount.value = parsed.totalCount || 0
      history.value = parsed.history || {}
      checkTodayReset()
    }
  } catch (e) {
    console.error('Failed to load woodenfish stats', e)
  }
}

function saveConfig() {
  localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config.value))
}

function saveStats() {
  localStorage.setItem(
    STORAGE_STATS_KEY,
    JSON.stringify({
      totalCount: totalCount.value,
      history: history.value,
    }),
  )
}

// --- Date Utils ---
function getTodayStr() {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const date = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${date}`
}

function checkTodayReset() {
  const today = getTodayStr()
  todayCount.value = history.value[today] || 0
}

// --- Web Audio Sound Synthesizer ---
let audioCtx: AudioContext | null = null

function initAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
    if (AudioContextClass) {
      audioCtx = new AudioContextClass()
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
}

function playThumpSound() {
  initAudio()
  if (!audioCtx) return

  // Create nodes
  const osc = audioCtx.createOscillator()
  const clickOsc = audioCtx.createOscillator()
  const gainNode = audioCtx.createGain()
  const clickGainNode = audioCtx.createGain()

  // Primary thump (sine wave representing the resonant wood cavity)
  osc.type = 'sine'
  const baseFreq = 160 * config.value.pitch
  const endFreq = 110 * config.value.pitch
  osc.frequency.setValueAtTime(baseFreq, audioCtx.currentTime)
  osc.frequency.exponentialRampToValueAtTime(endFreq, audioCtx.currentTime + 0.15)

  // Primary volume decay
  gainNode.gain.setValueAtTime(config.value.volume, audioCtx.currentTime)
  gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.22)

  // High-frequency transient (triangle wave representing mallet click)
  clickOsc.type = 'triangle'
  const clickBaseFreq = 900 * config.value.pitch
  const clickEndFreq = 400 * config.value.pitch
  clickOsc.frequency.setValueAtTime(clickBaseFreq, audioCtx.currentTime)
  clickOsc.frequency.exponentialRampToValueAtTime(clickEndFreq, audioCtx.currentTime + 0.02)

  // Click volume decay
  clickGainNode.gain.setValueAtTime(config.value.volume * 0.25, audioCtx.currentTime)
  clickGainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.025)

  // Connect and play
  osc.connect(gainNode)
  clickOsc.connect(clickGainNode)

  gainNode.connect(audioCtx.destination)
  clickGainNode.connect(audioCtx.destination)

  osc.start(audioCtx.currentTime)
  osc.stop(audioCtx.currentTime + 0.25)

  clickOsc.start(audioCtx.currentTime)
  clickOsc.stop(audioCtx.currentTime + 0.03)
}

// --- Interaction Actions ---
function thump(event?: PointerEvent) {
  // Visual thump trigger
  isThumping.value = true
  stickHit.value = true
  setTimeout(() => {
    isThumping.value = false
  }, 100)
  setTimeout(() => {
    stickHit.value = false
  }, 150)

  // Sound
  playThumpSound()

  // Increment counters
  totalCount.value++
  const today = getTodayStr()
  history.value[today] = (history.value[today] || 0) + 1
  todayCount.value = history.value[today]!

  saveStats()

  // Float text
  let clickX = 100
  let clickY = 80
  if (event) {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    clickX = event.clientX - rect.left
    clickY = event.clientY - rect.top
  } else {
    // Center of the fish roughly
    clickX = 85 + (Math.random() * 30 - 15)
    clickY = 75 + (Math.random() * 20 - 10)
  }

  const id = floatId++
  floatingTexts.value.push({
    id,
    text: config.value.customText || '功德 +1',
    x: clickX,
    y: clickY,
  })

  setTimeout(() => {
    floatingTexts.value = floatingTexts.value.filter((t) => t.id !== id)
  }, 800)
}

// --- Autoplay management ---
function startAutoplay() {
  stopAutoplay()
  autoplayInterval = window.setInterval(() => {
    thump()
  }, config.value.autoplaySpeed)
}

function stopAutoplay() {
  if (autoplayInterval) {
    window.clearInterval(autoplayInterval)
    autoplayInterval = undefined
  }
}

watch(
  () => config.value.autoplay,
  (val) => {
    if (val) {
      startAutoplay()
    } else {
      stopAutoplay()
    }
  },
)

watch(
  () => config.value.autoplaySpeed,
  () => {
    if (config.value.autoplay) {
      startAutoplay()
    }
  },
)

// --- Drag & Click Safety ---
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
  if (
    target.closest('button') ||
    target.closest('input') ||
    target.closest('select') ||
    target.closest('.modal-content')
  ) {
    return
  }

  thump(event)
}

// --- Statistics Helpers ---
const last7DaysData = computed(() => {
  const list = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const date = String(d.getDate()).padStart(2, '0')
    const key = `${year}-${month}-${date}`
    const label = `${month}-${date}`
    const val = history.value[key] || 0
    list.push({ label, val })
  }
  return list
})

const maxValInHistory = computed(() => {
  const max = Math.max(...last7DaysData.value.map((d) => d.val))
  return max === 0 ? 10 : max
})

const zenTitle = computed(() => {
  const count = totalCount.value
  if (count < 100) return '初学行者'
  if (count < 500) return '静心居士'
  if (count < 2000) return '般若沙门'
  if (count < 10000) return '破妄禅师'
  return '妙觉大士'
})

const presetTexts = ['功德 +1', '烦恼 -1', '好运 +1', '暴富 +99', '工资 +10000']

// --- Lifecycles ---
onMounted(() => {
  loadData()
  if (config.value.autoplay) {
    startAutoplay()
  }
  // Check reset every minute
  const interval = setInterval(checkTodayReset, 60000)
  onUnmounted(() => {
    clearInterval(interval)
    stopAutoplay()
  })
})
</script>

<template>
  <div
    class="woodenfish-widget-shell"
    :class="[`woodenfish-widget-shell-${layoutSize}`, `theme-${config.theme}`]"
  >
    <article
      class="woodenfish-widget"
      :class="[`woodenfish-widget-${layoutSize}`]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <!-- Click Ripple Floating Texts -->
      <div class="floating-texts-container">
        <TransitionGroup name="float">
          <div
            v-for="item in floatingTexts"
            :key="item.id"
            class="floating-text"
            :style="{ left: `${item.x}px`, top: `${item.y}px` }"
          >
            {{ item.text }}
          </div>
        </TransitionGroup>
      </div>

      <!-- Settings / Autoplay Quick Buttons -->
      <div class="widget-header-actions" v-if="layoutSize !== '1x1'">
        <button
          class="action-icon-btn"
          type="button"
          :class="{ active: config.autoplay }"
          title="自动敲击"
          @click.stop="config.autoplay = !config.autoplay"
        >
          <span class="material-symbols-outlined">
            {{ config.autoplay ? 'pause_circle' : 'play_circle' }}
          </span>
        </button>
        <button
          class="action-icon-btn"
          type="button"
          title="设置"
          @click.stop="showSettings = true"
        >
          <span class="material-symbols-outlined">settings</span>
        </button>
      </div>

      <!-- 1x1 Minimal Layout -->
      <div v-if="layoutSize === '1x1'" class="fish-tile-1x1">
        <div class="fish-container-wrapper" :class="{ thumping: isThumping }">
          <!-- Small Wooden Fish SVG -->
          <svg viewBox="0 0 100 100" class="fish-svg">
            <path
              d="M 50,15 C 78,15 88,40 88,58 C 88,76 78,82 50,82 C 22,82 12,76 12,58 C 12,40 22,15 50,15 Z"
              fill="currentColor"
            />
            <path
              d="M 28,62 Q 50,56 72,62"
              stroke="rgba(255,255,255,0.2)"
              stroke-width="4"
              fill="none"
              stroke-linecap="round"
            />
            <circle cx="34" cy="38" r="4.5" fill="rgba(255,255,255,0.3)" />
            <path
              d="M 72,36 C 77,32 82,34 81,42 C 80,50 75,48 72,36 Z"
              fill="rgba(255,255,255,0.2)"
            />
          </svg>
        </div>
        <div class="tile-count">{{ totalCount }}</div>
      </div>

      <!-- 1x2 Horizontal Layout -->
      <div v-else-if="layoutSize === '1x2'" class="fish-tile-1x2">
        <div class="fish-left">
          <div class="fish-container-wrapper" :class="{ thumping: isThumping }">
            <svg viewBox="0 0 100 100" class="fish-svg">
              <path
                d="M 50,15 C 78,15 88,40 88,58 C 88,76 78,82 50,82 C 22,82 12,76 12,58 C 12,40 22,15 50,15 Z"
                fill="currentColor"
              />
              <path
                d="M 28,62 Q 50,56 72,62"
                stroke="rgba(255,255,255,0.2)"
                stroke-width="4"
                fill="none"
                stroke-linecap="round"
              />
              <circle cx="34" cy="38" r="4.5" fill="rgba(255,255,255,0.3)" />
            </svg>
          </div>
        </div>
        <div class="stats-right">
          <div class="stat-item">
            <span class="label">今日功德</span>
            <span class="value">{{ todayCount }}</span>
          </div>
          <div class="stat-item">
            <span class="label">总功德</span>
            <span class="value highlight">{{ totalCount }}</span>
          </div>
        </div>
      </div>

      <!-- 2x1 Vertical Layout -->
      <div v-else-if="layoutSize === '2x1'" class="fish-tile-2x1">
        <div class="stats-top">
          <div class="stat-col">
            <span class="label">今日</span>
            <span class="value">{{ todayCount }}</span>
          </div>
          <div class="stat-col">
            <span class="label">累计</span>
            <span class="value highlight">{{ totalCount }}</span>
          </div>
        </div>
        <div class="fish-bottom">
          <div class="fish-container-wrapper" :class="{ thumping: isThumping }">
            <svg viewBox="0 0 100 100" class="fish-svg">
              <path
                d="M 50,15 C 78,15 88,40 88,58 C 88,76 78,82 50,82 C 22,82 12,76 12,58 C 12,40 22,15 50,15 Z"
                fill="currentColor"
              />
              <path
                d="M 28,62 Q 50,56 72,62"
                stroke="rgba(255,255,255,0.2)"
                stroke-width="4"
                fill="none"
                stroke-linecap="round"
              />
              <circle cx="34" cy="38" r="4.5" fill="rgba(255,255,255,0.3)" />
            </svg>
          </div>
        </div>
      </div>

      <!-- 2x2 Standard Layout -->
      <div v-else-if="layoutSize === '2x2'" class="fish-tile-2x2">
        <div class="zen-header">
          <span class="zen-title">{{ zenTitle }}</span>
          <div class="zen-badge">功德：{{ totalCount }}</div>
        </div>
        <div class="fish-center-area">
          <div class="mallet-wrapper" :class="{ hitting: stickHit }">
            <!-- Mallet SVG -->
            <svg viewBox="0 0 100 100" class="mallet-svg">
              <path
                d="M 30,85 L 65,45 C 68,42 72,44 74,48 L 78,54 C 80,58 78,63 74,65 L 38,92 Z"
                fill="#b45309"
              />
              <circle cx="72" cy="52" r="12" fill="#d97706" />
            </svg>
          </div>
          <div class="fish-container-wrapper" :class="{ thumping: isThumping }">
            <svg viewBox="0 0 100 100" class="fish-svg">
              <path
                d="M 50,15 C 78,15 88,40 88,58 C 88,76 78,82 50,82 C 22,82 12,76 12,58 C 12,40 22,15 50,15 Z"
                fill="currentColor"
              />
              <path
                d="M 28,62 Q 50,56 72,62"
                stroke="rgba(255,255,255,0.2)"
                stroke-width="4"
                fill="none"
                stroke-linecap="round"
              />
              <circle cx="34" cy="38" r="4.5" fill="rgba(255,255,255,0.3)" />
              <path
                d="M 72,36 C 77,32 82,34 81,42 C 80,50 75,48 72,36 Z"
                fill="rgba(255,255,255,0.2)"
              />
            </svg>
          </div>
        </div>
        <div class="stats-footer">
          <span
            >今日已积攒 <b>{{ todayCount }}</b> 功德</span
          >
        </div>
      </div>

      <!-- 2x4 Large Layout -->
      <div v-else class="fish-tile-2x4">
        <div class="interactive-left">
          <div class="zen-header">
            <span class="zen-title">{{ zenTitle }}</span>
            <div class="zen-badge">赛博修行中</div>
          </div>
          <div class="fish-center-area">
            <div class="mallet-wrapper" :class="{ hitting: stickHit }">
              <svg viewBox="0 0 100 100" class="mallet-svg">
                <path
                  d="M 30,85 L 65,45 C 68,42 72,44 74,48 L 78,54 C 80,58 78,63 74,65 L 38,92 Z"
                  fill="#b45309"
                />
                <circle cx="72" cy="52" r="12" fill="#d97706" />
              </svg>
            </div>
            <div class="fish-container-wrapper" :class="{ thumping: isThumping }">
              <svg viewBox="0 0 100 100" class="fish-svg">
                <path
                  d="M 50,15 C 78,15 88,40 88,58 C 88,76 78,82 50,82 C 22,82 12,76 12,58 C 12,40 22,15 50,15 Z"
                  fill="currentColor"
                />
                <path
                  d="M 28,62 Q 50,56 72,62"
                  stroke="rgba(255,255,255,0.2)"
                  stroke-width="4"
                  fill="none"
                  stroke-linecap="round"
                />
                <circle cx="34" cy="38" r="4.5" fill="rgba(255,255,255,0.3)" />
                <path
                  d="M 72,36 C 77,32 82,34 81,42 C 80,50 75,48 72,36 Z"
                  fill="rgba(255,255,255,0.2)"
                />
              </svg>
            </div>
          </div>
          <div class="total-bar">
            <span
              >今日：<b>{{ todayCount }}</b></span
            >
            <span
              >累计：<b>{{ totalCount }}</b></span
            >
          </div>
        </div>

        <div class="dashboard-right">
          <div class="dash-title">
            <span class="material-symbols-outlined">analytics</span>
            <span>修行统计</span>
          </div>

          <!-- Weekly Bar Chart -->
          <div class="chart-container">
            <div v-for="day in last7DaysData" :key="day.label" class="chart-bar-col">
              <div class="bar-value" :title="`${day.val}次`">
                {{ day.val > 0 ? day.val : '' }}
              </div>
              <div class="bar-wrapper">
                <div
                  class="bar-fill"
                  :style="{ height: `${Math.max(5, (day.val / maxValInHistory) * 100)}%` }"
                ></div>
              </div>
              <div class="bar-label">{{ day.label }}</div>
            </div>
          </div>

          <!-- Zen Quote / Tips -->
          <div class="zen-wisdom">
            <span class="wisdom-tag">每日禅语</span>
            <p class="wisdom-text">
              {{
                totalCount < 50
                  ? '心随万境转，转处实能幽。宜静心敲击，累积功德。'
                  : totalCount < 500
                    ? '凡事看淡，赛博也是修行。静能生慧，笃定前行。'
                    : '菩提本无树，明镜亦非台。电子木鱼响，烦恼尽消散。'
              }}
            </p>
          </div>
        </div>
      </div>
    </article>

    <!-- Label below widget for desktop layouts -->
    <span class="woodenfish-widget-label">电子木鱼</span>

    <!-- Teleport Settings Modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showSettings" class="settings-modal-overlay" @click.self="showSettings = false">
          <div class="modal-content">
            <div class="modal-header">
              <h3>木鱼设置</h3>
              <button class="close-btn" type="button" @click="showSettings = false">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>

            <div class="settings-form">
              <!-- Custom Float Text -->
              <div class="form-item">
                <label>悬浮提示文字</label>
                <div class="preset-texts-grid">
                  <button
                    v-for="text in presetTexts"
                    :key="text"
                    type="button"
                    class="preset-text-btn"
                    :class="{ active: config.customText === text }"
                    @click="config.customText = text"
                  >
                    {{ text }}
                  </button>
                </div>
                <input
                  v-model="config.customText"
                  type="text"
                  class="custom-text-input"
                  placeholder="自定义内容，如：烦恼 -1"
                  @change="saveConfig"
                />
              </div>

              <!-- Theme Style -->
              <div class="form-item">
                <label>外观主题</label>
                <div class="themes-grid">
                  <button
                    v-for="themeName in ['classic', 'gold', 'jade', 'sakura', 'neon']"
                    :key="themeName"
                    type="button"
                    class="theme-btn"
                    :class="[themeName, { active: config.theme === themeName }]"
                    @click="config.theme = themeName as any; saveConfig()"
                  >
                    {{
                      themeName === 'classic'
                        ? '经典黑'
                        : themeName === 'gold'
                          ? '赛博金'
                          : themeName === 'jade'
                            ? '静心翠'
                            : themeName === 'sakura'
                              ? '桃花粉'
                              : '霓虹紫'
                    }}
                  </button>
                </div>
              </div>

              <!-- Autoplay Config -->
              <div class="form-item">
                <label>自动敲击间隔 ({{ (config.autoplaySpeed / 1000).toFixed(1) }}秒)</label>
                <input
                  v-model.number="config.autoplaySpeed"
                  type="range"
                  min="300"
                  max="3000"
                  step="100"
                  class="range-slider"
                  @change="saveConfig"
                />
              </div>

              <!-- Volume Config -->
              <div class="form-item">
                <label>音效音量 ({{ Math.round(config.volume * 100) }}%)</label>
                <input
                  v-model.number="config.volume"
                  type="range"
                  min="0"
                  max="1.0"
                  step="0.1"
                  class="range-slider"
                  @change="saveConfig"
                />
              </div>

              <!-- Pitch Config -->
              <div class="form-item">
                <label>音调高低 ({{ config.pitch.toFixed(1) }}x)</label>
                <input
                  v-model.number="config.pitch"
                  type="range"
                  min="0.5"
                  max="2.0"
                  step="0.1"
                  class="range-slider"
                  @change="saveConfig"
                />
              </div>
            </div>

            <div class="modal-footer">
              <button class="confirm-btn" type="button" @click="showSettings = false">确定</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.woodenfish-widget-shell {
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

  /* Default theme color mappings */
  --bg-color: #1e1e1e;
  --fish-color: #d97706;
  --text-color: #f3f4f6;
  --accent-color: #fbbf24;
  --border-color: rgba(255, 255, 255, 0.08);

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
}

/* Theme definitions */
.theme-classic {
  --bg-color: #121212;
  --fish-color: #854d0e;
  --text-color: #f3f4f6;
  --accent-color: #eab308;
  --border-color: rgba(255, 255, 255, 0.08);
}
.theme-gold {
  --bg-color: #0f172a;
  --fish-color: #eab308;
  --text-color: #f8fafc;
  --accent-color: #fde047;
  --border-color: rgba(234, 179, 8, 0.2);
}
.theme-jade {
  --bg-color: #f0fdf4;
  --fish-color: #059669;
  --text-color: #064e3b;
  --accent-color: #10b981;
  --border-color: rgba(16, 185, 129, 0.15);
}
.theme-sakura {
  --bg-color: #fff1f2;
  --fish-color: #f43f5e;
  --text-color: #881337;
  --accent-color: #fb7185;
  --border-color: rgba(244, 63, 94, 0.15);
}
.theme-neon {
  --bg-color: #09090b;
  --fish-color: #a855f7;
  --text-color: #fafafa;
  --accent-color: #d946ef;
  --border-color: rgba(168, 85, 247, 0.3);
}

.woodenfish-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  background-color: var(--bg-color);
  color: var(--text-color);
  border: 1px solid var(--border-color);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  user-select: none;
  cursor: pointer;
  box-sizing: border-box;
  position: relative;
  overflow: hidden;
}

.woodenfish-widget:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.25);
}

/* Sizing definitions */
.woodenfish-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}
.woodenfish-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}
.woodenfish-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}
.woodenfish-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}
.woodenfish-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.woodenfish-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.woodenfish-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.woodenfish-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.woodenfish-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.woodenfish-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

/* Floating +1 Text Animation */
.floating-texts-container {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 10;
}
.floating-text {
  position: absolute;
  font-size: 16px;
  font-weight: 800;
  color: var(--accent-color);
  text-shadow: 0 0 8px rgba(0, 0, 0, 0.5);
  transform: translate(-50%, -100%);
  animation: floatUp 0.8s cubic-bezier(0.18, 0.89, 0.32, 1.28) forwards;
}

@keyframes floatUp {
  0% {
    transform: translate(-50%, -50%) scale(0.6);
    opacity: 0;
  }
  20% {
    transform: translate(-50%, -100%) scale(1.2);
    opacity: 1;
  }
  100% {
    transform: translate(-50%, -220%) scale(0.95);
    opacity: 0;
  }
}

/* Actions Header */
.widget-header-actions {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  gap: 6px;
  z-index: 5;
}
.action-icon-btn {
  background: rgba(255, 255, 255, 0.08);
  border: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  color: var(--text-color);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}
.action-icon-btn:hover {
  background: rgba(255, 255, 255, 0.18);
  transform: scale(1.05);
}
.action-icon-btn.active {
  color: var(--accent-color);
  background: rgba(255, 255, 255, 0.15);
}
.action-icon-btn span {
  font-size: 16px;
}

/* Wooden Fish Base SVG Styles */
.fish-svg {
  width: 100%;
  height: 100%;
  color: var(--fish-color);
  transition: color 0.3s;
}

.fish-container-wrapper {
  transition: transform 0.1s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.fish-container-wrapper.thumping {
  transform: scale(0.88);
}

/* Mallet Hit Animation */
.mallet-wrapper {
  position: absolute;
  top: -15px;
  right: 15px;
  width: 45px;
  height: 45px;
  pointer-events: none;
  transform: rotate(0deg);
  transform-origin: bottom left;
  transition: transform 0.15s ease-out;
  z-index: 2;
}
.mallet-wrapper.hitting {
  transform: rotate(-30deg) translateY(12px) translateX(-6px);
}
.mallet-svg {
  width: 100%;
  height: 100%;
}

/* 1x1 minimal */
.fish-tile-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 8px;
}
.fish-tile-1x1 .fish-container-wrapper {
  width: 44px;
  height: 44px;
}
.tile-count {
  font-size: 11px;
  font-weight: bold;
  opacity: 0.85;
  margin-top: 4px;
}

/* 1x2 Style */
.fish-tile-1x2 {
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 16px;
}
.fish-left {
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.stats-right {
  display: flex;
  flex-direction: column;
  justify-content: center;
  margin-left: 14px;
  gap: 2px;
}
.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
}
.stat-item .label {
  font-size: 11px;
  opacity: 0.6;
}
.stat-item .value {
  font-size: 13px;
  font-weight: 700;
}
.stat-item .value.highlight {
  color: var(--accent-color);
}

/* 2x1 Style */
.fish-tile-2x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 12px 8px;
}
.stats-top {
  display: flex;
  justify-content: space-around;
  width: 100%;
  border-bottom: 1px solid var(--border-color);
  padding-bottom: 6px;
}
.stat-col {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.stat-col .label {
  font-size: 10px;
  opacity: 0.55;
}
.stat-col .value {
  font-size: 12px;
  font-weight: bold;
}
.stat-col .value.highlight {
  color: var(--accent-color);
}
.fish-bottom {
  flex-grow: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.fish-bottom .fish-container-wrapper {
  width: 50px;
  height: 50px;
}

/* 2x2 Style */
.fish-tile-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 16px;
}
.zen-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.zen-title {
  font-size: 14px;
  font-weight: bold;
  opacity: 0.95;
}
.zen-badge {
  font-size: 11px;
  background: rgba(255, 255, 255, 0.08);
  padding: 3px 8px;
  border-radius: 12px;
  border: 1px solid var(--border-color);
}
.fish-center-area {
  position: relative;
  align-self: center;
  width: 80px;
  height: 80px;
  margin: 12px 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.fish-center-area .fish-container-wrapper {
  width: 72px;
  height: 72px;
}
.stats-footer {
  text-align: center;
  font-size: 12px;
  opacity: 0.8;
}

/* 2x4 Style */
.fish-tile-2x4 {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  height: 100%;
  padding: 16px;
  gap: 16px;
}
.interactive-left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-right: 1px solid var(--border-color);
  padding-right: 16px;
}
.interactive-left .fish-center-area {
  width: 90px;
  height: 90px;
}
.interactive-left .fish-container-wrapper {
  width: 82px;
  height: 82px;
}
.total-bar {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
}
.dashboard-right {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-left: 4px;
}
.dash-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: bold;
  opacity: 0.85;
}
.dash-title span {
  font-size: 18px;
}

/* Bar Chart */
.chart-container {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 56px;
  margin: 10px 0;
  padding: 0 4px;
}
.chart-bar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-grow: 1;
}
.bar-value {
  font-size: 8px;
  opacity: 0.75;
  margin-bottom: 2px;
  height: 10px;
}
.bar-wrapper {
  height: 32px;
  width: 8px;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 4px;
  overflow: hidden;
  position: relative;
}
.bar-fill {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: var(--accent-color);
  border-radius: 4px;
  transition: height 0.5s ease-out;
}
.bar-label {
  font-size: 8px;
  opacity: 0.5;
  margin-top: 4px;
}

.zen-wisdom {
  background: rgba(255, 255, 255, 0.04);
  padding: 8px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
}
.wisdom-tag {
  font-size: 8px;
  background: rgba(255, 255, 255, 0.1);
  padding: 1px 4px;
  border-radius: 3px;
  font-weight: bold;
}
.wisdom-text {
  font-size: 10px;
  line-height: 1.4;
  opacity: 0.75;
  margin-top: 4px;
}

/* Label below widget */
.woodenfish-widget-label {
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

/* Settings Modal Overlay */
.settings-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}
.modal-content {
  background: #1e1e1e;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  width: 380px;
  max-width: 90vw;
  padding: 20px;
  box-shadow: 0 15px 30px rgba(0, 0, 0, 0.5);
  color: #f3f4f6;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.modal-header h3 {
  font-size: 16px;
  font-weight: bold;
  margin: 0;
}
.close-btn {
  background: none;
  border: none;
  color: #9ca3af;
  cursor: pointer;
}
.close-btn:hover {
  color: #fff;
}
.settings-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.form-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.form-item label {
  font-size: 12px;
  color: #9ca3af;
}
.preset-texts-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.preset-text-btn {
  background: #27272a;
  border: 1px solid #3f3f46;
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 11px;
  color: #e4e4e7;
  cursor: pointer;
}
.preset-text-btn.active {
  background: var(--accent-color, #fbbf24);
  color: #121212;
  border-color: transparent;
}
.custom-text-input {
  background: #27272a;
  border: 1px solid #3f3f46;
  border-radius: 6px;
  padding: 8px;
  color: #fff;
  font-size: 12px;
}
.custom-text-input:focus {
  outline: none;
  border-color: var(--accent-color, #fbbf24);
}
.themes-grid {
  display: flex;
  gap: 6px;
}
.theme-btn {
  flex-grow: 1;
  padding: 6px;
  font-size: 11px;
  border-radius: 6px;
  border: 1px solid #3f3f46;
  cursor: pointer;
  background: #27272a;
  color: #fff;
}
.theme-btn.active {
  border-color: #fff;
  font-weight: bold;
}
.theme-btn.classic {
  border-left: 4px solid #854d0e;
}
.theme-btn.gold {
  border-left: 4px solid #eab308;
}
.theme-btn.jade {
  border-left: 4px solid #059669;
}
.theme-btn.sakura {
  border-left: 4px solid #f43f5e;
}
.theme-btn.neon {
  border-left: 4px solid #a855f7;
}

.range-slider {
  width: 100%;
  accent-color: var(--accent-color, #fbbf24);
}

.modal-footer {
  margin-top: 18px;
  display: flex;
  justify-content: flex-end;
}
.confirm-btn {
  background: var(--accent-color, #fbbf24);
  color: #121212;
  border: none;
  border-radius: 8px;
  padding: 8px 16px;
  font-weight: bold;
  cursor: pointer;
}
.confirm-btn:hover {
  opacity: 0.9;
}

/* Modal Transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
