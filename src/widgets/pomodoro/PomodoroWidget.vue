<script setup lang="ts">
import { computed, ref, onUnmounted, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
}>()

const title = '番茄时钟'

// 番茄钟状态
type TimerMode = 'focus' | 'rest'
type TimerStatus = 'idle' | 'running' | 'paused'

const mode = ref<TimerMode>('focus')
const status = ref<TimerStatus>('idle')

// 基础时长配置 (秒)
const focusDuration = ref(Number(localStorage.getItem('pomodoro-focus-time') || '1500')) // 默认 25 分钟
const restDuration = ref(Number(localStorage.getItem('pomodoro-rest-time') || '300')) // 默认 5 分钟

// 当前剩余秒数
const timeLeft = ref(focusDuration.value)

let timerId: number | undefined

// 专注历史记录
interface FocusRecord {
  id: string
  date: string // YYYY-MM-DD
  time: string // HH:MM
  duration: number // 分钟
}

const storageHistoryKey = 'itab-pomodoro-history'
const loadHistory = (): FocusRecord[] => {
  try {
    const raw = localStorage.getItem(storageHistoryKey)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

const history = ref<FocusRecord[]>(loadHistory())

const saveHistory = () => {
  localStorage.setItem(storageHistoryKey, JSON.stringify(history.value))
}

// 今日已完成番茄个数
const todayCompletedCount = computed(() => {
  const todayStr = new Date().toISOString().split('T')[0]
  return history.value.filter((record) => record.date === todayStr).length
})

// Web Audio API 提示音生成器
function playAlertSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioContextClass) return
    const ctx = new AudioContextClass()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(800, ctx.currentTime) // 800Hz 纯音
    gain.gain.setValueAtTime(0.25, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start()
    osc.stop(ctx.currentTime + 1.2)
  } catch (e) {
    console.error('播放提示音失败:', e)
  }
}

// Web Audio API 虚拟白噪音雨声生成器
let audioCtx: AudioContext | null = null
let noiseNode: ScriptProcessorNode | null = null
let gainNode: GainNode | null = null
const isWhiteNoisePlaying = ref(false)
const whiteNoiseVolume = ref(0.2) // 默认 20% 音量

function startWhiteNoise() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioContextClass) return

    if (!audioCtx) {
      audioCtx = new AudioContextClass()
    }

    if (noiseNode) return

    // 4096 缓冲区，1输入，1输出通道
    noiseNode = audioCtx.createScriptProcessor(4096, 1, 1)

    // 生成粉红/白噪音模拟雨声
    let lastOut = 0.0
    noiseNode.onaudioprocess = (e) => {
      const output = e.outputBuffer.getChannelData(0)
      for (let i = 0; i < output.length; i++) {
        const white = Math.random() * 2 - 1
        // 一阶低通滤波器模拟温暖雨声 (Pinkish noise)
        output[i] = 0.95 * lastOut + 0.05 * white
        lastOut = output[i] ?? 0
        // 增益微调
        output[i] = (output[i] ?? 0) * 1.5
      }
    }

    gainNode = audioCtx.createGain()
    gainNode.gain.setValueAtTime(whiteNoiseVolume.value * 0.15, audioCtx.currentTime)

    noiseNode.connect(gainNode)
    gainNode.connect(audioCtx.destination)
    isWhiteNoisePlaying.value = true
  } catch (e) {
    console.error('启动白噪音失败:', e)
  }
}

function stopWhiteNoise() {
  if (noiseNode) {
    noiseNode.disconnect()
    noiseNode = null
  }
  isWhiteNoisePlaying.value = false
}

function toggleWhiteNoise() {
  if (isWhiteNoisePlaying.value) {
    stopWhiteNoise()
  } else {
    startWhiteNoise()
  }
}

watch(whiteNoiseVolume, (newVol) => {
  if (gainNode && audioCtx) {
    gainNode.gain.setValueAtTime(newVol * 0.15, audioCtx.currentTime)
  }
})

// 倒计时进度计算
const maxDuration = computed(() =>
  mode.value === 'focus' ? focusDuration.value : restDuration.value,
)
const progressPercent = computed(() => {
  if (maxDuration.value <= 0) return 0
  return timeLeft.value / maxDuration.value
})

// 进度条的 SVG 偏移量 (周长 282.74, r = 45)
const strokeDashoffset = computed(() => {
  const circumference = 2 * Math.PI * 45
  return circumference * (1 - progressPercent.value)
})

// 时间格式化 (MM:SS)
const timeDisplay = computed(() => {
  const mins = Math.floor(timeLeft.value / 60)
  const secs = timeLeft.value % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
})

// 核心倒计时功能
function startTimer() {
  if (status.value === 'running') return
  status.value = 'running'

  timerId = window.setInterval(() => {
    if (timeLeft.value > 0) {
      timeLeft.value--
    } else {
      handleTimerComplete()
    }
  }, 1000)
}

function pauseTimer() {
  if (status.value !== 'running') return
  status.value = 'paused'
  if (timerId !== undefined) {
    window.clearInterval(timerId)
    timerId = undefined
  }
}

function resetTimer() {
  pauseTimer()
  status.value = 'idle'
  timeLeft.value = mode.value === 'focus' ? focusDuration.value : restDuration.value
}

function handleTimerComplete() {
  pauseTimer()
  playAlertSound()

  if (mode.value === 'focus') {
    // 记录专注历史
    const now = new Date()
    const record: FocusRecord = {
      id: `focus_${Date.now()}`,
      date: now.toISOString().split('T')[0] ?? '',
      time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      duration: Math.round(focusDuration.value / 60),
    }
    history.value.unshift(record)
    saveHistory()

    // 切换到休息模式
    mode.value = 'rest'
    timeLeft.value = restDuration.value
  } else {
    // 切换到专注模式
    mode.value = 'focus'
    timeLeft.value = focusDuration.value
  }

  status.value = 'idle'
}

// 切换模式 (专注/休息)
function switchMode(newMode: TimerMode) {
  pauseTimer()
  mode.value = newMode
  status.value = 'idle'
  timeLeft.value = newMode === 'focus' ? focusDuration.value : restDuration.value
}

// 设置弹窗逻辑
const showSettings = ref(false)
const inputFocusTime = ref(Math.round(focusDuration.value / 60))
const inputRestTime = ref(Math.round(restDuration.value / 60))

function saveSettingsAction() {
  const fTime = Math.max(1, inputFocusTime.value) * 60
  const rTime = Math.max(1, inputRestTime.value) * 60

  focusDuration.value = fTime
  restDuration.value = rTime

  localStorage.setItem('pomodoro-focus-time', String(fTime))
  localStorage.setItem('pomodoro-rest-time', String(rTime))

  resetTimer()
  showSettings.value = false
}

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

onUnmounted(() => {
  if (timerId !== undefined) {
    window.clearInterval(timerId)
  }
  stopWhiteNoise()
})
</script>

<template>
  <div class="pomodoro-widget-shell" :class="`pomodoro-widget-shell-${layoutSize}`">
    <article
      class="pomodoro-widget"
      :class="[`pomodoro-widget-${layoutSize}`, `mode-${mode}`]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <!-- 1x1 极小尺寸 -->
      <div
        v-if="layoutSize === '1x1'"
        class="pomodoro-tile-1x1"
        :title="`点击管理番茄钟\n当前: ${mode === 'focus' ? '专注' : '休息'}`"
      >
        <span class="mini-time">{{ timeDisplay }}</span>
        <button
          class="mini-play-btn"
          @click.stop="status === 'running' ? pauseTimer() : startTimer()"
        >
          <span class="material-symbols-outlined">{{
            status === 'running' ? 'pause' : 'play_arrow'
          }}</span>
        </button>
      </div>

      <!-- 1x2 扁长尺寸 -->
      <div v-else-if="layoutSize === '1x2'" class="pomodoro-tile-1x2">
        <div class="time-block">
          <span class="time-text">{{ timeDisplay }}</span>
          <span class="mode-tag">{{ mode === 'focus' ? '专注时间' : '休息时间' }}</span>
        </div>
        <div class="controls-block">
          <button
            class="control-btn play"
            @click.stop="status === 'running' ? pauseTimer() : startTimer()"
          >
            <span class="material-symbols-outlined">{{
              status === 'running' ? 'pause' : 'play_arrow'
            }}</span>
          </button>
          <button class="control-btn reset" @click.stop="resetTimer">
            <span class="material-symbols-outlined">replay</span>
          </button>
        </div>
      </div>

      <!-- 2x1 窄高尺寸 -->
      <div v-else-if="layoutSize === '2x1'" class="pomodoro-tile-2x1">
        <div class="time-display-row">
          <span class="mode-tag">{{ mode === 'focus' ? '专注' : '休息' }}</span>
          <span class="time-text">{{ timeDisplay }}</span>
        </div>
        <div class="controls-col">
          <button
            class="control-btn play"
            @click.stop="status === 'running' ? pauseTimer() : startTimer()"
          >
            <span class="material-symbols-outlined">{{
              status === 'running' ? '暂停' : '开始'
            }}</span>
          </button>
          <button class="control-btn reset" @click.stop="resetTimer">
            <span class="material-symbols-outlined">replay</span>
          </button>
        </div>
      </div>

      <!-- 2x2 标准网格尺寸 -->
      <div v-else-if="layoutSize === '2x2'" class="pomodoro-tile-2x2">
        <div class="circle-progress-container">
          <svg viewBox="0 0 100 100" class="progress-svg">
            <circle cx="50" cy="50" r="45" class="bg-circle" />
            <circle
              cx="50"
              cy="50"
              r="45"
              class="active-circle"
              :style="{ strokeDashoffset: strokeDashoffset }"
            />
          </svg>
          <div class="inner-time-info">
            <span class="time-large">{{ timeDisplay }}</span>
            <span class="status-lbl">{{ mode === 'focus' ? '专注中' : '休息中' }}</span>
          </div>
        </div>
        <div class="panel-controls">
          <button class="panel-btn" @click.stop="switchMode(mode === 'focus' ? 'rest' : 'focus')">
            <span class="material-symbols-outlined">swap_horiz</span>
          </button>
          <button
            class="panel-btn play-main"
            @click.stop="status === 'running' ? pauseTimer() : startTimer()"
          >
            <span class="material-symbols-outlined">{{
              status === 'running' ? 'pause' : 'play_arrow'
            }}</span>
          </button>
          <button class="panel-btn" @click.stop="resetTimer">
            <span class="material-symbols-outlined">replay</span>
          </button>
        </div>
      </div>

      <!-- 2x4 宽磁贴尺寸 -->
      <div v-else-if="layoutSize === '2x4'" class="pomodoro-tile-2x4">
        <!-- 左侧计时面板 -->
        <div class="tile-left">
          <div class="circle-progress-container">
            <svg viewBox="0 0 100 100" class="progress-svg">
              <circle cx="50" cy="50" r="45" class="bg-circle" />
              <circle
                cx="50"
                cy="50"
                r="45"
                class="active-circle"
                :style="{ strokeDashoffset: strokeDashoffset }"
              />
            </svg>
            <div class="inner-time-info">
              <span class="time-large">{{ timeDisplay }}</span>
              <span class="status-lbl">{{ mode === 'focus' ? '专注中' : '休息中' }}</span>
            </div>
          </div>
          <div class="panel-controls">
            <button class="panel-btn" @click.stop="switchMode(mode === 'focus' ? 'rest' : 'focus')">
              <span class="material-symbols-outlined">swap_horiz</span>
            </button>
            <button
              class="panel-btn play-main"
              @click.stop="status === 'running' ? pauseTimer() : startTimer()"
            >
              <span class="material-symbols-outlined">{{
                status === 'running' ? 'pause' : 'play_arrow'
              }}</span>
            </button>
            <button class="panel-btn" @click.stop="resetTimer">
              <span class="material-symbols-outlined">replay</span>
            </button>
          </div>
        </div>

        <!-- 右侧白噪音及统计面板 -->
        <div class="tile-right">
          <!-- 统计 -->
          <div class="stats-card">
            <span class="stats-label">今日已专注</span>
            <span class="stats-number"
              >{{ todayCompletedCount }} <span class="unit">个番茄</span></span
            >
          </div>

          <!-- 白噪音 -->
          <div class="noise-card">
            <div class="noise-header">
              <span class="noise-title">
                <span class="material-symbols-outlined noise-icon">water_drop</span>
                <span>环境雨声</span>
              </span>
              <button
                class="noise-toggle-btn"
                :class="{ active: isWhiteNoisePlaying }"
                @click.stop="toggleWhiteNoise"
              >
                {{ isWhiteNoisePlaying ? '开启中' : '已关闭' }}
              </button>
            </div>
            <div class="noise-slider-row" v-if="isWhiteNoisePlaying">
              <span class="material-symbols-outlined vol-icon">volume_down</span>
              <input
                v-model.number="whiteNoiseVolume"
                type="range"
                min="0"
                max="1"
                step="0.05"
                class="volume-slider"
                @click.stop
              />
            </div>
          </div>
        </div>
      </div>
    </article>

    <span class="pomodoro-widget-label">{{ title }}</span>

    <!-- 弹窗设置面板 -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="showSettings" class="pomodoro-modal-overlay" @click.self="showSettings = false">
          <div class="pomodoro-modal-container">
            <button class="close-btn" @click="showSettings = false">
              <span class="material-symbols-outlined">close</span>
            </button>

            <h2>番茄时钟设置</h2>

            <div class="settings-form">
              <div class="form-item">
                <label>工作专注时间 (分钟)</label>
                <input
                  v-model.number="inputFocusTime"
                  type="number"
                  min="1"
                  max="180"
                  class="num-input"
                />
              </div>
              <div class="form-item">
                <label>休息时间 (分钟)</label>
                <input
                  v-model.number="inputRestTime"
                  type="number"
                  min="1"
                  max="60"
                  class="num-input"
                />
              </div>

              <div class="white-noise-control-block">
                <h3>环境白噪音</h3>
                <div class="noise-setting-row">
                  <button
                    class="noise-btn"
                    :class="{ active: isWhiteNoisePlaying }"
                    @click="toggleWhiteNoise"
                  >
                    <span class="material-symbols-outlined">
                      {{ isWhiteNoisePlaying ? 'volume_up' : 'volume_off' }}
                    </span>
                    <span>模拟环境雨声</span>
                  </button>
                  <input
                    v-if="isWhiteNoisePlaying"
                    v-model.number="whiteNoiseVolume"
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    class="volume-slider-modal"
                  />
                </div>
              </div>

              <div class="form-actions">
                <button class="action-btn cancel" @click="showSettings = false">取消</button>
                <button class="action-btn save" @click="saveSettingsAction">保存配置</button>
              </div>
            </div>

            <!-- 专注记录统计 -->
            <div class="history-section">
              <h3>最近专注历史</h3>
              <div class="history-list-container">
                <div v-if="history.length === 0" class="empty-history">
                  尚未完成过专注，开启你的第一个番茄钟吧！
                </div>
                <div v-for="item in history.slice(0, 5)" :key="item.id" class="history-item">
                  <span class="history-time">{{ item.date }} {{ item.time }}</span>
                  <span class="history-lbl">完成了 {{ item.duration }} 分钟专注</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.pomodoro-widget-shell {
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

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
}

.pomodoro-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
}
.pomodoro-widget-shell-2x1 {
  --tile-h: var(--widget-h-2);
}
.pomodoro-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.pomodoro-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}

.pomodoro-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  border-radius: 24px;
  background: rgba(26, 36, 43, 0.82); /* 科技磨砂深蓝 */
  color: #e3f2fd;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.15),
    0 12px 36px rgba(0, 0, 0, 0.25);
  transition:
    transform 220ms ease,
    box-shadow 220ms ease,
    background-color 300ms ease;
  cursor: pointer;
  padding: 12px;
}

/* 专注模式（红色底） */
.pomodoro-widget.mode-focus {
  background: rgba(192, 57, 43, 0.88);
}
/* 休息模式（绿色底） */
.pomodoro-widget.mode-rest {
  background: rgba(39, 174, 96, 0.88);
}

.pomodoro-widget:hover {
  transform: scale(1.02);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 18px 48px rgba(0, 0, 0, 0.35);
}

.pomodoro-widget-label {
  position: absolute;
  top: calc(var(--tile-h) + 6px);
  left: var(--label-center-x);
  color: rgba(255, 255, 255, 0.85);
  font-size: 11px;
  font-weight: bold;
  transform: translateX(-50%);
  white-space: nowrap;
}

/* 1x1 极小尺寸 */
.pomodoro-tile-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 4px;
}
.pomodoro-tile-1x1 .mini-time {
  font-size: 18px;
  font-weight: bold;
  letter-spacing: 0.5px;
}
.pomodoro-tile-1x1 .mini-play-btn {
  background: rgba(255, 255, 255, 0.25);
  border: none;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  cursor: pointer;
}
.pomodoro-tile-1x1 .mini-play-btn .material-symbols-outlined {
  font-size: 16px;
}

/* 1x2 扁长尺寸 */
.pomodoro-tile-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 8px;
}
.pomodoro-tile-1x2 .time-block {
  display: flex;
  flex-direction: column;
}
.pomodoro-tile-1x2 .time-text {
  font-size: 26px;
  font-weight: bold;
  line-height: 1;
}
.pomodoro-tile-1x2 .mode-tag {
  font-size: 10px;
  opacity: 0.75;
  margin-top: 4px;
}
.pomodoro-tile-1x2 .controls-block {
  display: flex;
  gap: 8px;
}

.control-btn {
  background: rgba(255, 255, 255, 0.2);
  border: none;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  cursor: pointer;
  transition: background 150ms;
}
.control-btn:hover {
  background: rgba(255, 255, 255, 0.35);
}
.control-btn .material-symbols-outlined {
  font-size: 18px;
}

/* 2x1 窄高尺寸 */
.pomodoro-tile-2x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 6px 0;
}
.pomodoro-tile-2x1 .time-display-row {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.pomodoro-tile-2x1 .time-text {
  font-size: 24px;
  font-weight: bold;
}
.pomodoro-tile-2x1 .mode-tag {
  font-size: 10px;
  background: rgba(255, 255, 255, 0.2);
  padding: 1px 6px;
  border-radius: 8px;
}
.pomodoro-tile-2x1 .controls-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
}
.pomodoro-tile-2x1 .control-btn {
  width: 100%;
  border-radius: 12px;
  font-size: 11px;
}

/* 2x2 尺寸 */
.pomodoro-tile-2x2 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  height: 100%;
}
.circle-progress-container {
  position: relative;
  width: 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 8px;
}
.progress-svg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}
.bg-circle {
  fill: none;
  stroke: rgba(255, 255, 255, 0.15);
  stroke-width: 4px;
}
.active-circle {
  fill: none;
  stroke: #fff;
  stroke-dasharray: 282.74; /* 2 * Math.PI * 45 */
  stroke-width: 4px;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.35s linear;
}
.inner-time-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 1;
}
.inner-time-info .time-large {
  font-size: 24px;
  font-weight: bold;
  letter-spacing: 0.5px;
}
.inner-time-info .status-lbl {
  font-size: 10px;
  opacity: 0.8;
  margin-top: 2px;
}
.panel-controls {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  width: 100%;
}
.panel-btn {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  display: flex;
  align-items: center;
}
.panel-btn .material-symbols-outlined {
  font-size: 20px;
}
.panel-btn.play-main {
  background: rgba(255, 255, 255, 0.25);
  border-radius: 50%;
  width: 38px;
  height: 38px;
  justify-content: center;
}
.panel-btn.play-main:hover {
  background: rgba(255, 255, 255, 0.4);
}

/* 2x4 尺寸 */
.pomodoro-tile-2x4 {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  height: 100%;
  gap: 16px;
}
.pomodoro-tile-2x4 .tile-left {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
}
.pomodoro-tile-2x4 .tile-right {
  border-left: 1px dashed rgba(255, 255, 255, 0.15);
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.stats-card {
  background: rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
}
.stats-card .stats-label {
  font-size: 10px;
  opacity: 0.7;
}
.stats-card .stats-number {
  font-size: 18px;
  font-weight: 800;
  margin-top: 4px;
}
.stats-card .stats-number .unit {
  font-size: 11px;
  font-weight: normal;
  opacity: 0.8;
}
.noise-card {
  background: rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.noise-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.noise-title {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: bold;
}
.noise-icon {
  font-size: 14px !important;
}
.noise-toggle-btn {
  background: rgba(255, 255, 255, 0.15);
  border: none;
  border-radius: 10px;
  color: #fff;
  font-size: 9px;
  padding: 2px 6px;
  cursor: pointer;
}
.noise-toggle-btn.active {
  background: #2ecc71;
}
.noise-slider-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.vol-icon {
  font-size: 14px !important;
}
.volume-slider {
  flex: 1;
  height: 3px;
  background: rgba(255, 255, 255, 0.2);
  outline: none;
  border-radius: 2px;
  cursor: pointer;
}

/* ================== 设置面板 ================== */
.pomodoro-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(10px);
  animation: fadeIn 220ms ease-out;
}

.pomodoro-modal-container {
  width: min(480px, calc(100vw - 32px));
  background: #fff;
  border-radius: 24px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  padding: 24px;
  color: #2c3e50;
  position: relative;
  animation: zoomIn 220ms cubic-bezier(0.16, 1, 0.3, 1);
}

.pomodoro-modal-container .close-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  background: none;
  border: none;
  cursor: pointer;
  color: #95a5a6;
}

.pomodoro-modal-container h2 {
  font-size: 18px;
  margin: 0 0 20px 0;
  font-weight: 800;
  color: #2c3e50;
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
  font-weight: bold;
  color: #7f8c8d;
}
.num-input {
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 8px;
  padding: 8px 12px;
  outline: none;
  font-size: 14px;
}
.num-input:focus {
  border-color: #3498db;
}

.white-noise-control-block {
  border-top: 1px solid #f2f5f8;
  padding-top: 16px;
}
.white-noise-control-block h3 {
  font-size: 13px;
  margin: 0 0 10px 0;
  color: #2c3e50;
}
.noise-setting-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.noise-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: #f8f9fa;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 8px;
  padding: 6px 12px;
  font-size: 12px;
  cursor: pointer;
}
.noise-btn.active {
  background: #eafaf1;
  border-color: #2ecc71;
  color: #27ae60;
}
.volume-slider-modal {
  flex: 1;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
}
.action-btn {
  border: none;
  border-radius: 8px;
  padding: 8px 16px;
  font-size: 13px;
  cursor: pointer;
  font-weight: bold;
}
.action-btn.cancel {
  background: #f2f5f8;
  color: #7f8c8d;
}
.action-btn.save {
  background: #e74c3c;
  color: #fff;
}

.history-section {
  border-top: 1px solid #f2f5f8;
  margin-top: 20px;
  padding-top: 16px;
}
.history-section h3 {
  font-size: 13px;
  margin: 0 0 10px 0;
}
.history-list-container {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 120px;
  overflow-y: auto;
}
.empty-history {
  font-size: 11px;
  color: #bdc3c7;
  text-align: center;
  padding-top: 12px;
}
.history-item {
  display: flex;
  justify-content: space-between;
  background: #f8f9fa;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 11px;
}
.history-time {
  color: #7f8c8d;
}

/* 动效 */
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes zoomIn {
  from {
    transform: scale(0.95);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.22s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
