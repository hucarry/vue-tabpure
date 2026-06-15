<script setup lang="ts">
import { ref, computed, onUnmounted, watch, onMounted } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '白噪音空间'

// --- Storage Keys ---
const STORAGE_PREFIX = 'itab-soundscape-'
const getStorageKey = (key: string) => `${STORAGE_PREFIX}${key}`

// --- Audio State & Volumes ---
const isPlaying = ref(false)
const masterVolume = ref(Number(localStorage.getItem(getStorageKey('master-vol')) ?? '80'))
const rainVolume = ref(Number(localStorage.getItem(getStorageKey('rain-vol')) ?? '50'))
const waveVolume = ref(Number(localStorage.getItem(getStorageKey('wave-vol')) ?? '0'))
const fireVolume = ref(Number(localStorage.getItem(getStorageKey('fire-vol')) ?? '30'))

// --- Timer State ---
const timerOptions = [
  { label: '关闭', value: 0 },
  { label: '15分', value: 15 * 60 },
  { label: '30分', value: 30 * 60 },
  { label: '45分', value: 45 * 60 },
  { label: '60分', value: 60 * 60 },
]
const timerDuration = ref(0) // Total duration in seconds
const timeLeft = ref(0) // Remaining seconds
let timerInterval: number | null = null

// --- Web Audio Synth Engine Variables ---
let audioCtx: AudioContext | null = null
let synthNode: ScriptProcessorNode | null = null
let gainNode: GainNode | null = null
let analyserNode: AnalyserNode | null = null
let visualizerAnimationId: number | null = null

// Analyser data for reactive animations/CSS visualizer
const volumeLevels = ref({ rain: 0, wave: 0, fire: 0, master: 0 })
const audioFrequencies = ref<number[]>(new Array(16).fill(0))

// Paul Kellet's Pink Noise filter coefficients for stereo
let b0_L = 0, b1_L = 0, b2_L = 0, b3_L = 0, b4_L = 0, b5_L = 0, b6_L = 0
let b0_R = 0, b1_R = 0, b2_R = 0, b3_R = 0, b4_R = 0, b5_R = 0, b6_R = 0

// Filter states
let rain_filter_L = 0
let rain_filter_R = 0
let wave_filter_L = 0
let wave_filter_R = 0
let fire_rumble_L = 0
let fire_rumble_R = 0

// L/R pop envelopes for camp fire
let pop_env_L = 0
let pop_env_R = 0

// Wave LFO cycle
let waveTime = 0
const waveSpeed = 0.08 // ~12 seconds per wave

function initAudio() {
  if (audioCtx) return

  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
  if (!AudioContextClass) {
    alert('您的浏览器不支持 Web Audio API')
    return
  }

  audioCtx = new AudioContextClass()
  analyserNode = audioCtx.createAnalyser()
  analyserNode.fftSize = 64
  
  gainNode = audioCtx.createGain()
  gainNode.gain.setValueAtTime(masterVolume.value / 100, audioCtx.currentTime)

  // 4096 buffer size, 0 inputs, 2 outputs (stereo)
  synthNode = audioCtx.createScriptProcessor(4096, 0, 2)
  synthNode.onaudioprocess = (e) => {
    const outputL = e.outputBuffer.getChannelData(0)
    const outputR = e.outputBuffer.getChannelData(1)
    const len = outputL.length

    const sampleRate = audioCtx?.sampleRate || 44100
    const volRain = rainVolume.value / 100
    const volWave = waveVolume.value / 100
    const volFire = fireVolume.value / 100

    for (let i = 0; i < len; i++) {
      // 1. Generate Pink Noise (Stereo)
      const whiteL = Math.random() * 2 - 1
      const whiteR = Math.random() * 2 - 1

      b0_L = 0.99886 * b0_L + whiteL * 0.0555179
      b1_L = 0.99332 * b1_L + whiteL * 0.0750759
      b2_L = 0.96900 * b2_L + whiteL * 0.1538520
      b3_L = 0.86650 * b3_L + whiteL * 0.3104856
      b4_L = 0.55000 * b4_L + whiteL * 0.5329522
      b5_L = -0.7616 * b5_L - whiteL * 0.0168980
      const pinkL = b0_L + b1_L + b2_L + b3_L + b4_L + b5_L + b6_L + whiteL * 0.5362
      b6_L = whiteL * 0.115926

      b0_R = 0.99886 * b0_R + whiteR * 0.0555179
      b1_R = 0.99332 * b1_R + whiteR * 0.0750759
      b2_R = 0.96900 * b2_R + whiteR * 0.1538520
      b3_R = 0.86650 * b3_R + whiteR * 0.3104856
      b4_R = 0.55000 * b4_R + whiteR * 0.5329522
      b5_R = -0.7616 * b5_R - whiteR * 0.0168980
      const pinkR = b0_R + b1_R + b2_R + b3_R + b4_R + b5_R + b6_R + whiteR * 0.5362
      b6_R = whiteR * 0.115926

      // 2. Synthesize Rain (Deep, lowpass filtered pink noise)
      rain_filter_L = rain_filter_L * 0.88 + pinkL * 0.12
      rain_filter_R = rain_filter_R * 0.88 + pinkR * 0.12
      const rainOutL = rain_filter_L * volRain * 0.7
      const rainOutR = rain_filter_R * volRain * 0.7

      // 3. Synthesize Waves (Slow rolling gains modulated by LFO)
      waveTime += 1 / sampleRate
      const lfoL = Math.sin(waveTime * waveSpeed * 2 * Math.PI) * 0.5 + 0.5
      // 0.25 cycle shift (90 degrees phase) for right channel to create spatial washing effect
      const lfoR = Math.sin((waveTime * waveSpeed + 0.25) * 2 * Math.PI) * 0.5 + 0.5

      // Modulate cutoff frequency dynamically to make it sound like surging spray
      const alphaL = 0.04 + 0.12 * lfoL
      const alphaR = 0.04 + 0.12 * lfoR
      wave_filter_L = wave_filter_L * (1 - alphaL) + pinkL * alphaL
      wave_filter_R = wave_filter_R * (1 - alphaR) + pinkR * alphaR

      const waveOutL = wave_filter_L * lfoL * volWave * 1.2
      const waveOutR = wave_filter_R * lfoR * volWave * 1.2

      // 4. Synthesize Camp Fire (Deep rumble lowpass + random cracking pops)
      fire_rumble_L = fire_rumble_L * 0.982 + pinkL * 0.018
      fire_rumble_R = fire_rumble_R * 0.982 + pinkR * 0.018

      // Trigger pop envelopes randomly
      if (Math.random() < 0.00012) {
        pop_env_L = 1.0 + Math.random() * 0.8
      }
      pop_env_L *= 0.994
      const popL = pop_env_L > 0.01 ? (Math.random() * 2 - 1) * Math.pow(pop_env_L, 2.5) : 0

      if (Math.random() < 0.00012) {
        pop_env_R = 1.0 + Math.random() * 0.8
      }
      pop_env_R *= 0.994
      const popR = pop_env_R > 0.01 ? (Math.random() * 2 - 1) * Math.pow(pop_env_R, 2.5) : 0

      // Random tiny spark snap
      const sparkL = Math.random() < 0.0005 ? (Math.random() * 2 - 1) * 0.18 : 0
      const sparkR = Math.random() < 0.0005 ? (Math.random() * 2 - 1) * 0.18 : 0

      const fireOutL = (fire_rumble_L * 1.4 + popL * 0.5 + sparkL) * volFire
      const fireOutR = (fire_rumble_R * 1.4 + popR * 0.5 + sparkR) * volFire

      // 5. Mix Outputs
      outputL[i] = (rainOutL + waveOutL + fireOutL) * 0.6
      outputR[i] = (rainOutR + waveOutR + fireOutR) * 0.6
    }
  }

  synthNode.connect(analyserNode)
  analyserNode.connect(gainNode)
  gainNode.connect(audioCtx.destination)
}

function startAudio() {
  initAudio()
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
  isPlaying.value = true
  startVisualizer()
}

function stopAudio() {
  isPlaying.value = false
  stopVisualizer()
  if (audioCtx && audioCtx.state === 'running') {
    audioCtx.suspend()
  }
}

function togglePlay() {
  if (isPlaying.value) {
    stopAudio()
  } else {
    startAudio()
  }
}

// --- Visualizer Animation Loop ---
function startVisualizer() {
  if (!analyserNode) return
  const bufferLength = analyserNode.frequencyBinCount
  const dataArray = new Uint8Array(bufferLength)

  const draw = () => {
    if (!isPlaying.value || !analyserNode) return
    visualizerAnimationId = requestAnimationFrame(draw)
    analyserNode.getByteFrequencyData(dataArray)

    // Set 16 frequency bands for reactive visualizer
    const step = Math.floor(bufferLength / 16)
    const freqs: number[] = []
    for (let i = 0; i < 16; i++) {
      let sum = 0
      for (let j = 0; j < step; j++) {
        sum += dataArray[i * step + j] || 0
      }
      freqs.push(sum / step)
    }
    audioFrequencies.value = freqs
  }
  draw()
}

function stopVisualizer() {
  if (visualizerAnimationId) {
    cancelAnimationFrame(visualizerAnimationId)
    visualizerAnimationId = null
  }
  audioFrequencies.value = new Array(16).fill(0)
}

// --- Watchers for Volumes ---
watch(masterVolume, (newVol) => {
  localStorage.setItem(getStorageKey('master-vol'), newVol.toString())
  if (gainNode && audioCtx) {
    gainNode.gain.setValueAtTime(newVol / 100, audioCtx.currentTime)
  }
})

watch(rainVolume, (newVol) => {
  localStorage.setItem(getStorageKey('rain-vol'), newVol.toString())
})

watch(waveVolume, (newVol) => {
  localStorage.setItem(getStorageKey('wave-vol'), newVol.toString())
})

watch(fireVolume, (newVol) => {
  localStorage.setItem(getStorageKey('fire-vol'), newVol.toString())
})

// --- Presets List ---
interface SoundPreset {
  name: string
  rain: number
  wave: number
  fire: number
  icon: string
}

const presets: SoundPreset[] = [
  { name: '雨夜篝火', rain: 75, wave: 0, fire: 65, icon: 'tsunami' },
  { name: '夏日沙滩', rain: 0, wave: 80, fire: 0, icon: 'beach_access' },
  { name: '雷雨交加', rain: 85, wave: 30, fire: 0, icon: 'thunderstorm' },
  { name: '林中露营', rain: 15, wave: 0, fire: 85, icon: 'forest' },
  { name: '治愈海洋', rain: 20, wave: 65, fire: 30, icon: 'sailing' },
  { name: '深度专注', rain: 50, wave: 40, fire: 20, icon: 'self_improvement' },
]

function applyPreset(preset: SoundPreset) {
  rainVolume.value = preset.rain
  waveVolume.value = preset.wave
  fireVolume.value = preset.fire
  // Auto play if not playing
  if (!isPlaying.value) {
    startAudio()
  }
}

// --- Timer Logic ---
const timerText = computed(() => {
  if (timeLeft.value <= 0) return '已关闭'
  const m = Math.floor(timeLeft.value / 60)
  const s = timeLeft.value % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
})

function selectTimer(seconds: number) {
  timerDuration.value = seconds
  timeLeft.value = seconds

  if (timerInterval) {
    clearInterval(timerInterval)
    timerInterval = null
  }

  if (seconds > 0) {
    // Start audio if not playing
    if (!isPlaying.value) {
      startAudio()
    }

    timerInterval = window.setInterval(() => {
      if (timeLeft.value > 0) {
        timeLeft.value--
        if (timeLeft.value === 0) {
          stopAudio()
          selectTimer(0)
        }
      }
    }, 1000)
  }
}

// --- Drag & Click Safety ---
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)
const dragClickThreshold = 6

function handlePointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  const target = event.target as HTMLElement
  if (target.closest('button') || target.closest('input') || target.closest('.slider-track')) return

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

function handlePointerUp() {
  pointerStart.value = null
  hasDragged.value = false
}

onUnmounted(() => {
  stopAudio()
  if (timerInterval) {
    clearInterval(timerInterval)
  }
})
</script>

<template>
  <div class="soundscape-widget-shell" :class="`soundscape-widget-shell-${layoutSize}`">
    <div
      class="soundscape-widget"
      :class="[`soundscape-widget-${layoutSize}`, { 'is-active': isPlaying }]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <!-- 1. 1x1 Mini size -->
      <div v-if="layoutSize === '1x1'" class="tile-1x1" @click.stop="togglePlay">
        <div class="mini-pulsar" :class="{ 'pulsing': isPlaying }">
          <span class="material-symbols-outlined font-icon">
            {{ isPlaying ? 'waves' : 'play_arrow' }}
          </span>
        </div>
        <div class="mini-label">{{ isPlaying ? '播放中' : '已暂停' }}</div>
      </div>

      <!-- 2. 1x2 Horizontal Flat Size -->
      <div v-else-if="layoutSize === '1x2'" class="tile-1x2">
        <button class="play-btn" @click.stop="togglePlay">
          <span class="material-symbols-outlined">
            {{ isPlaying ? 'pause_circle' : 'play_circle' }}
          </span>
        </button>
        <div class="mixers-compact">
          <div class="compact-channel" :class="{ active: rainVolume > 0 }">
            <span class="material-symbols-outlined channel-icon">grain</span>
            <input type="range" v-model.number="rainVolume" min="0" max="100" class="compact-slider" />
          </div>
          <div class="compact-channel" :class="{ active: waveVolume > 0 }">
            <span class="material-symbols-outlined channel-icon">water</span>
            <input type="range" v-model.number="waveVolume" min="0" max="100" class="compact-slider" />
          </div>
          <div class="compact-channel" :class="{ active: fireVolume > 0 }">
            <span class="material-symbols-outlined channel-icon">local_fire_department</span>
            <input type="range" v-model.number="fireVolume" min="0" max="100" class="compact-slider" />
          </div>
        </div>
      </div>

      <!-- 3. 2x1 Narrow Vertical Size -->
      <div v-else-if="layoutSize === '2x1'" class="tile-2x1">
        <button class="main-toggle" @click.stop="togglePlay">
          <span class="material-symbols-outlined">
            {{ isPlaying ? 'pause' : 'play_arrow' }}
          </span>
        </button>
        <div class="timer-section-compact">
          <span class="material-symbols-outlined">schedule</span>
          <span class="time-display">{{ timerText }}</span>
        </div>
        <div class="quick-timer-buttons">
          <button 
            v-for="opt in timerOptions.slice(1, 4)" 
            :key="opt.value" 
            class="mini-timer-btn" 
            :class="{ active: timerDuration === opt.value }"
            @click.stop="selectTimer(opt.value)"
          >
            {{ opt.label.replace('分', 'm') }}
          </button>
        </div>
      </div>

      <!-- 4. 2x2 Standard Size -->
      <div v-else-if="layoutSize === '2x2'" class="tile-2x2">
        <div class="header-row">
          <div class="title-area">
            <span class="material-symbols-outlined widget-logo">waves</span>
            <span class="widget-name">声境空间</span>
          </div>
          <button class="master-play-btn" @click.stop="togglePlay" :class="{ playing: isPlaying }">
            <span class="material-symbols-outlined">
              {{ isPlaying ? 'pause' : 'play_arrow' }}
            </span>
          </button>
        </div>

        <div class="sliders-list">
          <div class="slider-row">
            <span class="material-symbols-outlined row-icon" :class="{ active: rainVolume > 0 }">grain</span>
            <input type="range" v-model.number="rainVolume" min="0" max="100" class="volume-slider" />
            <span class="slider-val">{{ rainVolume }}%</span>
          </div>
          <div class="slider-row">
            <span class="material-symbols-outlined row-icon" :class="{ active: waveVolume > 0 }">water</span>
            <input type="range" v-model.number="waveVolume" min="0" max="100" class="volume-slider" />
            <span class="slider-val">{{ waveVolume }}%</span>
          </div>
          <div class="slider-row">
            <span class="material-symbols-outlined row-icon" :class="{ active: fireVolume > 0 }">local_fire_department</span>
            <input type="range" v-model.number="fireVolume" min="0" max="100" class="volume-slider" />
            <span class="slider-val">{{ fireVolume }}%</span>
          </div>
        </div>

        <div class="footer-timer-row">
          <span class="timer-countdown" :class="{ ticking: timeLeft > 0 }">
            <span class="material-symbols-outlined">schedule</span>
            <span>{{ timerText }}</span>
          </span>
          <div class="timer-pills">
            <button 
              v-for="opt in timerOptions" 
              :key="opt.value" 
              class="timer-pill"
              :class="{ active: timerDuration === opt.value }"
              @click.stop="selectTimer(opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>
      </div>

      <div v-else-if="layoutSize === '2x4'" class="tile-2x4">
        <div class="cinematic-left">
          <!-- Live Audio Visualizer Bars -->
          <div class="visualizer-container">
            <div 
              v-for="(height, idx) in audioFrequencies" 
              :key="idx" 
              class="viz-bar"
              :style="{ height: `${Math.max(4, (height / 255) * 80)}px`, opacity: isPlaying ? 0.3 + (height / 255) * 0.7 : 0.2 }"
            ></div>
          </div>

          <div class="presets-grid">
            <div class="preset-label">氛围预设</div>
            <div class="presets-list">
              <button
                v-for="preset in presets"
                :key="preset.name"
                class="preset-card"
                @click.stop="applyPreset(preset)"
              >
                <span class="material-symbols-outlined preset-icon">{{ preset.icon }}</span>
                <span class="preset-name">{{ preset.name }}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="cinematic-right">
          <div class="dashboard-top">
            <div class="meta">
              <div class="app-title">白噪音空间</div>
              <div class="app-status">{{ isPlaying ? '立体声合成运行中' : '静音待机' }}</div>
            </div>
            <button class="cinematic-play-btn" @click.stop="togglePlay" :class="{ playing: isPlaying }">
              <span class="material-symbols-outlined">
                {{ isPlaying ? 'pause' : 'play_arrow' }}
              </span>
            </button>
          </div>

          <div class="cinematic-mixers">
            <div class="mixer-vertical">
              <div class="mixer-icon-wrap" :class="{ active: rainVolume > 0 }">
                <span class="material-symbols-outlined">grain</span>
              </div>
              <input type="range" v-model.number="rainVolume" min="0" max="100" orient="vertical" class="vertical-slider" />
              <div class="val-txt">{{ rainVolume }}%</div>
              <div class="label-txt">雨声</div>
            </div>
            <div class="mixer-vertical">
              <div class="mixer-icon-wrap" :class="{ active: waveVolume > 0 }">
                <span class="material-symbols-outlined">water</span>
              </div>
              <input type="range" v-model.number="waveVolume" min="0" max="100" orient="vertical" class="vertical-slider" />
              <div class="val-txt">{{ waveVolume }}%</div>
              <div class="label-txt">海浪</div>
            </div>
            <div class="mixer-vertical">
              <div class="mixer-icon-wrap" :class="{ active: fireVolume > 0 }">
                <span class="material-symbols-outlined">local_fire_department</span>
              </div>
              <input type="range" v-model.number="fireVolume" min="0" max="100" orient="vertical" class="vertical-slider" />
              <div class="val-txt">{{ fireVolume }}%</div>
              <div class="label-txt">篝火</div>
            </div>
            <div class="mixer-vertical master-vertical">
              <div class="mixer-icon-wrap active master-wrap">
                <span class="material-symbols-outlined">volume_up</span>
              </div>
              <input type="range" v-model.number="masterVolume" min="0" max="100" orient="vertical" class="vertical-slider master-slider" />
              <div class="val-txt">{{ masterVolume }}%</div>
              <div class="label-txt">总音量</div>
            </div>
          </div>

          <div class="cinematic-timer">
            <div class="timer-countdown" :class="{ ticking: timeLeft > 0 }">
              <span class="material-symbols-outlined">schedule</span>
              <span class="time-nums">{{ timerText }}</span>
            </div>
            <div class="timer-options-list">
              <button 
                v-for="opt in timerOptions" 
                :key="opt.value" 
                class="timer-opt-btn"
                :class="{ active: timerDuration === opt.value }"
                @click.stop="selectTimer(opt.value)"
              >
                {{ opt.label }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <span class="soundscape-widget-label">{{ title }}</span>
  </div>
</template>

<style scoped>
.soundscape-widget-shell {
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

.soundscape-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
}
.soundscape-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
}
.soundscape-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
}
.soundscape-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.soundscape-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}

.soundscape-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  background: linear-gradient(135deg, #101827 0%, #050b14 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: var(--widget-radius-2x2, 32px);
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  color: #e2e8f0;
  user-select: none;
}

.soundscape-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.soundscape-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.soundscape-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.soundscape-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.soundscape-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

.soundscape-widget:hover {
  border-color: rgba(255, 255, 255, 0.12);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
  transform: translateY(-1px);
}

.soundscape-widget-label {
  position: absolute;
  top: calc(var(--tile-h) + 6px);
  left: var(--label-center-x);
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
  font-weight: 500;
  transform: translateX(-50%);
  white-space: nowrap;
  pointer-events: none;
}

/* 1x1 Mini Layout */
.tile-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  cursor: pointer;
  padding: 8px;
}

.mini-pulsar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.mini-pulsar.pulsing {
  background: rgba(14, 165, 233, 0.2);
  box-shadow: 0 0 12px rgba(14, 165, 233, 0.3);
  animation: pulse-ring 2s infinite;
}

.mini-pulsar .font-icon {
  font-size: 20px;
  color: #38bdf8;
}

.mini-label {
  font-size: 10px;
  margin-top: 6px;
  color: rgba(255, 255, 255, 0.5);
}

@keyframes pulse-ring {
  0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(14, 165, 233, 0.4); }
  70% { transform: scale(1); box-shadow: 0 0 0 8px rgba(14, 165, 233, 0); }
  100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(14, 165, 233, 0); }
}

/* 1x2 Layout */
.tile-1x2 {
  display: flex;
  align-items: center;
  padding: 0 12px;
  height: 100%;
  gap: 12px;
}

.play-btn {
  background: none;
  border: none;
  color: #38bdf8;
  padding: 0;
  cursor: pointer;
  display: flex;
  align-items: center;
  outline: none;
  transition: transform 0.2s;
}
.play-btn:hover {
  transform: scale(1.08);
}
.play-btn .material-symbols-outlined {
  font-size: 38px;
}

.mixers-compact {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 6px;
}

.compact-channel {
  display: flex;
  align-items: center;
  gap: 8px;
  opacity: 0.5;
  transition: opacity 0.3s;
}

.compact-channel.active {
  opacity: 1;
}

.channel-icon {
  font-size: 15px;
  color: #38bdf8;
  width: 16px;
}

.compact-slider {
  flex: 1;
  height: 3px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.15);
  outline: none;
  appearance: none;
}

.compact-slider::-webkit-slider-thumb {
  appearance: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #38bdf8;
  cursor: pointer;
}

/* 2x1 Layout */
.tile-2x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 16px 8px;
}

.main-toggle {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(56, 189, 248, 0.15);
  border: 1px solid rgba(56, 189, 248, 0.3);
  color: #38bdf8;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.main-toggle:hover {
  background: rgba(56, 189, 248, 0.25);
}
.main-toggle .material-symbols-outlined {
  font-size: 26px;
}

.timer-section-compact {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.85);
}

.timer-section-compact .material-symbols-outlined {
  font-size: 14px;
}

.quick-timer-buttons {
  display: flex;
  gap: 4px;
}

.mini-timer-btn {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.08);
  border: none;
  color: #fff;
  cursor: pointer;
}

.mini-timer-btn.active {
  background: #38bdf8;
  color: #000;
  font-weight: bold;
}

/* 2x2 Layout */
.tile-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 14px;
  justify-content: space-between;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.title-area {
  display: flex;
  align-items: center;
  gap: 6px;
}

.widget-logo {
  color: #38bdf8;
  font-size: 20px;
}

.widget-name {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.master-play-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  border: none;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
}

.master-play-btn:hover {
  background: rgba(255, 255, 255, 0.15);
}

.master-play-btn.playing {
  background: #38bdf8;
  color: #0a0f1d;
  box-shadow: 0 0 10px rgba(56, 189, 248, 0.4);
}

.sliders-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 8px 0;
}

.slider-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.row-icon {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.4);
  width: 20px;
  transition: color 0.3s;
}

.row-icon.active {
  color: #38bdf8;
}

.volume-slider {
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.1);
  outline: none;
  appearance: none;
}

.volume-slider::-webkit-slider-thumb {
  appearance: none;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #e2e8f0;
  cursor: pointer;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
  transition: background 0.2s;
}

.volume-slider::-webkit-slider-thumb:hover {
  background: #38bdf8;
}

.slider-val {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
  width: 32px;
  text-align: right;
}

.footer-timer-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.timer-countdown {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
}

.timer-countdown.ticking {
  color: #38bdf8;
}

.timer-countdown .material-symbols-outlined {
  font-size: 13px;
}

.timer-pills {
  display: flex;
  justify-content: space-between;
  gap: 4px;
}

.timer-pill {
  flex: 1;
  font-size: 10px;
  padding: 4px 0;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  border: none;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  transition: all 0.2s;
}

.timer-pill:hover {
  background: rgba(255, 255, 255, 0.1);
}

.timer-pill.active {
  background: rgba(56, 189, 248, 0.2);
  border: 1px solid rgba(56, 189, 248, 0.4);
  color: #38bdf8;
}

/* 2x4 Layout */
.tile-2x4 {
  display: flex;
  width: 100%;
  height: 100%;
  padding: 16px;
  gap: 20px;
}

.cinematic-left {
  flex: 1.1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding-right: 20px;
}

.visualizer-container {
  height: 44px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 3px;
  padding: 0 4px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 8px;
  overflow: hidden;
}

.viz-bar {
  flex: 1;
  background: linear-gradient(to top, #0284c7, #38bdf8);
  border-radius: 1px;
  min-height: 4px;
  transition: height 0.08s ease;
}

.presets-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.preset-label {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  font-weight: 500;
}

.presets-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.preset-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6px 4px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.04);
  color: #e2e8f0;
  cursor: pointer;
  transition: all 0.2s;
}

.preset-card:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(56, 189, 248, 0.3);
}

.preset-icon {
  font-size: 16px;
  color: #38bdf8;
  margin-bottom: 2px;
}

.preset-name {
  font-size: 9px;
  white-space: nowrap;
}

.cinematic-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.dashboard-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.meta .app-title {
  font-size: 16px;
  font-weight: 600;
}

.meta .app-status {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.45);
}

.cinematic-play-btn {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(56, 189, 248, 0.15);
  border: 1px solid rgba(56, 189, 248, 0.3);
  color: #38bdf8;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
}

.cinematic-play-btn:hover {
  background: rgba(56, 189, 248, 0.25);
  transform: scale(1.05);
}

.cinematic-play-btn.playing {
  background: #38bdf8;
  color: #000;
  box-shadow: 0 0 15px rgba(56, 189, 248, 0.45);
}

.cinematic-mixers {
  display: flex;
  justify-content: space-between;
  margin: 10px 0;
  gap: 12px;
}

.mixer-vertical {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
}

.mixer-icon-wrap {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.05);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 6px;
}

.mixer-icon-wrap.active {
  background: rgba(56, 189, 248, 0.15);
  color: #38bdf8;
}

.mixer-icon-wrap.active.master-wrap {
  background: #38bdf8;
  color: #000;
}

.mixer-icon-wrap .material-symbols-outlined {
  font-size: 14px;
}

.vertical-slider {
  writing-mode: vertical-lr;
  direction: rtl;
  width: 8px;
  height: 60px;
  appearance: none;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 4px;
  outline: none;
  padding: 0 2px;
}

.vertical-slider::-webkit-slider-thumb {
  appearance: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #e2e8f0;
  cursor: pointer;
}

.vertical-slider::-webkit-slider-thumb:hover {
  background: #38bdf8;
}

.master-slider::-webkit-slider-thumb {
  background: #38bdf8;
}

.val-txt {
  font-size: 9px;
  color: rgba(255, 255, 255, 0.5);
  margin-top: 4px;
}

.label-txt {
  font-size: 9px;
  color: rgba(255, 255, 255, 0.35);
  margin-top: 2px;
}

.cinematic-timer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(255, 255, 255, 0.02);
  padding: 6px 10px;
  border-radius: 10px;
}

.cinematic-timer .timer-countdown {
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 6px;
}

.cinematic-timer .time-nums {
  font-variant-numeric: tabular-nums;
}

.timer-options-list {
  display: flex;
  gap: 3px;
}

.timer-opt-btn {
  font-size: 9px;
  padding: 3px 6px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
  border: none;
  color: #fff;
  cursor: pointer;
}

.timer-opt-btn.active {
  background: rgba(56, 189, 248, 0.2);
  color: #38bdf8;
  border: 1px solid rgba(56, 189, 248, 0.3);
}
</style>
