<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '音乐播放器'

interface LyricLine {
  time: number // in seconds
  text: string
}

interface Track {
  title: string
  artist: string
  album: string
  duration: number // in seconds
  coverGradient: string
  lyrics: LyricLine[]
}

const playlist: Track[] = [
  {
    title: '晴天',
    artist: '周杰伦',
    album: '叶惠美',
    duration: 210,
    coverGradient: 'linear-gradient(135deg, #ff5e62, #ff9966)',
    lyrics: [
      { time: 0, text: '🎵 晴天 - 播放开始' },
      { time: 4, text: '故事的小黄花' },
      { time: 8, text: '从出生那年就飘着' },
      { time: 12, text: '童年的荡秋千' },
      { time: 16, text: '随记忆一直晃到现在' },
      { time: 21, text: 'Re So So Si Do Si La' },
      { time: 25, text: 'So La Si Si Si Si La Si La So' },
      { time: 30, text: '吹着前奏望着天空' },
      { time: 34, text: '我想起花瓣试着掉落' },
      { time: 38, text: '为你翘课那天 花落的那天' },
      { time: 42, text: '教室的那一间 我怎么看不见' },
      { time: 46, text: '消失的下雨天 我好想再听一遍' },
      { time: 51, text: '秋天该很好 你若尚在场' },
      { time: 56, text: '但故事的最后你好像还是说了拜拜' },
    ],
  },
  {
    title: '温柔',
    artist: '五月天',
    album: '爱情万岁',
    duration: 260,
    coverGradient: 'linear-gradient(135deg, #00c6ff, #0072ff)',
    lyrics: [
      { time: 0, text: '🎵 温柔 - 播放开始' },
      { time: 5, text: '走在风中 今天阳光' },
      { time: 10, text: '突然好温柔' },
      { time: 15, text: '天的温柔 地的温柔' },
      { time: 20, text: '让你表白 看着你' },
      { time: 25, text: '孤单单的装忧郁' },
      { time: 30, text: '谢谢你给的温柔' },
      { time: 36, text: '在我地盘这 你就得听我的' },
      { time: 42, text: '如果不曾相识 那该有多好' },
      { time: 48, text: '这就是我的温柔 让你自由' },
    ],
  },
  {
    title: '夜的第七章',
    artist: '周杰伦',
    album: '依然范特西',
    duration: 238,
    coverGradient: 'linear-gradient(135deg, #7000ff, #2c0054)',
    lyrics: [
      { time: 0, text: '🎵 夜的第七章 - 播放开始' },
      { time: 4, text: '1983年小巷 12月晴朗' },
      { time: 8, text: '夜的第七章' },
      { time: 12, text: '打字机声沙哑 石板路回声清脆' },
      { time: 17, text: '每个人都在寻找答案' },
      { time: 22, text: '神秘的信件 悄无声息的脚步' },
      { time: 27, text: '真相在黑夜中渐渐浮现' },
      { time: 32, text: '玫瑰凋谢在华丽的窗台' },
      { time: 37, text: '完美的犯罪 没有留下任何痕迹' },
    ],
  },
]

const currentTrackIndex = ref(0)
const currentTrack = computed(() => playlist[currentTrackIndex.value]!)

const isPlaying = ref(false)
const currentTime = ref(0)
const volume = ref(0.8)
const isMuted = ref(false)
const showVolumeBar = ref(false)

// 歌词逻辑
const activeLyricIndex = computed(() => {
  const lyrics = currentTrack.value.lyrics
  for (let i = lyrics.length - 1; i >= 0; i--) {
    if (currentTime.value >= lyrics[i]!.time) {
      return i
    }
  }
  return 0
})

const activeLyricText = computed(() => {
  return currentTrack.value.lyrics[activeLyricIndex.value]?.text || '无歌词'
})

// 定时器
let timer: any = null

function startPlayback() {
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    if (currentTime.value >= currentTrack.value.duration) {
      handleNext()
    } else {
      currentTime.value += 1
    }
  }, 1000)
}

function stopPlayback() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function togglePlay(e?: Event) {
  if (e) {
    e.stopPropagation()
    e.preventDefault()
  }
  isPlaying.value = !isPlaying.value
}

watch(isPlaying, (newVal) => {
  if (newVal) {
    startPlayback()
  } else {
    stopPlayback()
  }
})

function handlePrev(e?: Event) {
  if (e) {
    e.stopPropagation()
    e.preventDefault()
  }
  currentTime.value = 0
  if (currentTrackIndex.value > 0) {
    currentTrackIndex.value--
  } else {
    currentTrackIndex.value = playlist.length - 1
  }
}

function handleNext(e?: Event) {
  if (e) {
    e.stopPropagation()
    e.preventDefault()
  }
  currentTime.value = 0
  if (currentTrackIndex.value < playlist.length - 1) {
    currentTrackIndex.value++
  } else {
    currentTrackIndex.value = 0
  }
}

function handleProgressBarClick(e: MouseEvent) {
  e.stopPropagation()
  e.preventDefault()
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const clickX = e.clientX - rect.left
  const percentage = Math.max(0, Math.min(1, clickX / rect.width))
  currentTime.value = Math.floor(percentage * currentTrack.value.duration)
}

function toggleMute(e: Event) {
  e.stopPropagation()
  e.preventDefault()
  isMuted.value = !isMuted.value
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`
}

// 拖拽冲突防范
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)
const dragClickThreshold = 6

function handlePointerDown(event: PointerEvent) {
  // 只响应主键
  if (event.button !== 0) return
  // 排除按钮或交互区域的触发，防止误伤拖拽
  const target = event.target as HTMLElement
  if (
    target.closest('button') ||
    target.closest('.progress-bar') ||
    target.closest('.volume-control')
  ) {
    return
  }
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

  // 非拖拽点击卡片主体，可以触发播放/暂停
  const target = event.target as HTMLElement
  if (
    !target.closest('button') &&
    !target.closest('.progress-bar') &&
    !target.closest('.volume-control')
  ) {
    togglePlay()
  }
}

onMounted(() => {
  // 页面加载时默认不自动播放，等待用户点击
})

onUnmounted(() => {
  stopPlayback()
})
</script>

<template>
  <div class="music-widget-shell" :class="`music-widget-shell-${layoutSize}`">
    <div
      class="music-widget"
      :class="[`music-widget-${layoutSize}`, { 'is-playing': isPlaying }]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <!-- 1x1 极小尺寸：精细的唱片/播放状态 -->
      <div v-if="layoutSize === '1x1'" class="music-tile-1x1">
        <div class="vinyl-wrapper-mini">
          <div class="vinyl-disc-mini" :style="{ background: currentTrack.coverGradient }">
            <div class="vinyl-grooves"></div>
            <div class="vinyl-center-hole"></div>
          </div>
          <button class="mini-play-btn" @click.stop="togglePlay">
            <span class="material-symbols-outlined">{{ isPlaying ? 'pause' : 'play_arrow' }}</span>
          </button>
        </div>
      </div>

      <!-- 1x2 扁长尺寸：左盘右控 -->
      <div v-else-if="layoutSize === '1x2'" class="music-tile-1x2">
        <div class="vinyl-section">
          <div class="vinyl-disc" :style="{ background: currentTrack.coverGradient }">
            <div class="vinyl-grooves"></div>
            <div class="vinyl-center-hole"></div>
          </div>
        </div>
        <div class="info-and-control">
          <div class="track-meta">
            <span class="track-title-text">{{ currentTrack.title }}</span>
            <span class="track-artist-text">{{ currentTrack.artist }}</span>
          </div>
          <div class="control-row">
            <button class="control-btn" @click.stop="handlePrev">
              <span class="material-symbols-outlined">skip_previous</span>
            </button>
            <button class="control-btn play-main" @click.stop="togglePlay">
              <span class="material-symbols-outlined">{{
                isPlaying ? 'pause' : 'play_arrow'
              }}</span>
            </button>
            <button class="control-btn" @click.stop="handleNext">
              <span class="material-symbols-outlined">skip_next</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 2x1 窄高尺寸：上下层叠 -->
      <div v-else-if="layoutSize === '2x1'" class="music-tile-2x1">
        <div class="vinyl-container-vertical">
          <div class="vinyl-disc" :style="{ background: currentTrack.coverGradient }">
            <div class="vinyl-grooves"></div>
            <div class="vinyl-center-hole"></div>
          </div>
          <div class="needle" :class="{ active: isPlaying }"></div>
        </div>
        <div class="vertical-meta">
          <div class="track-title-text text-truncate">{{ currentTrack.title }}</div>
          <div class="track-artist-text text-truncate">{{ currentTrack.artist }}</div>
        </div>
        <div class="control-row">
          <button class="control-btn play-main" @click.stop="togglePlay">
            <span class="material-symbols-outlined">{{ isPlaying ? 'pause' : 'play_arrow' }}</span>
          </button>
          <button class="control-btn" @click.stop="handleNext">
            <span class="material-symbols-outlined">skip_next</span>
          </button>
        </div>
      </div>

      <!-- 2x2 标准网格：黑胶、信息、歌词与控制 -->
      <div v-else-if="layoutSize === '2x2'" class="music-tile-2x2">
        <div class="top-row">
          <div class="vinyl-container">
            <div class="vinyl-disc" :style="{ background: currentTrack.coverGradient }">
              <div class="vinyl-grooves"></div>
              <div class="vinyl-center-hole"></div>
            </div>
            <div class="needle" :class="{ active: isPlaying }"></div>
          </div>
          <div class="track-info">
            <div class="track-title-text">{{ currentTrack.title }}</div>
            <div class="track-artist-text">{{ currentTrack.artist }}</div>
            <div class="lyric-preview-small text-truncate">
              {{ activeLyricText }}
            </div>
          </div>
        </div>

        <div class="middle-progress">
          <div class="progress-bar" @click="handleProgressBarClick">
            <div
              class="progress-fill"
              :style="{ width: `${(currentTime / currentTrack.duration) * 100}%` }"
            ></div>
          </div>
          <div class="time-labels">
            <span>{{ formatTime(currentTime) }}</span>
            <span>{{ formatTime(currentTrack.duration) }}</span>
          </div>
        </div>

        <div class="bottom-controls">
          <button class="control-btn" @click.stop="handlePrev">
            <span class="material-symbols-outlined">skip_previous</span>
          </button>
          <button class="control-btn play-main" @click.stop="togglePlay">
            <span class="material-symbols-outlined">{{ isPlaying ? 'pause' : 'play_arrow' }}</span>
          </button>
          <button class="control-btn" @click.stop="handleNext">
            <span class="material-symbols-outlined">skip_next</span>
          </button>
          <button class="control-btn volume-btn" @click.stop="toggleMute">
            <span class="material-symbols-outlined">
              {{ isMuted ? 'volume_off' : volume > 0.5 ? 'volume_up' : 'volume_down' }}
            </span>
          </button>
        </div>
      </div>

      <!-- 2x4 宽磁贴尺寸：沉浸式黑胶 + 滚动歌词面板 -->
      <div v-else-if="layoutSize === '2x4'" class="music-tile-2x4">
        <!-- 左侧：播放器黑胶及基础交互 -->
        <div class="player-left">
          <div class="vinyl-container-large">
            <div class="vinyl-disc-large" :style="{ background: currentTrack.coverGradient }">
              <div class="vinyl-grooves"></div>
              <div class="vinyl-center-hole"></div>
            </div>
            <div class="needle-large" :class="{ active: isPlaying }"></div>
          </div>

          <div class="player-left-meta">
            <h3 class="track-title-large text-truncate">{{ currentTrack.title }}</h3>
            <p class="track-artist-large text-truncate">
              {{ currentTrack.artist }} • 《{{ currentTrack.album }}》
            </p>
          </div>

          <div class="progress-section">
            <div class="progress-bar" @click="handleProgressBarClick">
              <div
                class="progress-fill"
                :style="{ width: `${(currentTime / currentTrack.duration) * 100}%` }"
              ></div>
            </div>
            <div class="time-labels">
              <span>{{ formatTime(currentTime) }}</span>
              <span>{{ formatTime(currentTrack.duration) }}</span>
            </div>
          </div>

          <div class="controls-section">
            <button class="control-btn" @click.stop="handlePrev">
              <span class="material-symbols-outlined">skip_previous</span>
            </button>
            <button class="control-btn play-large" @click.stop="togglePlay">
              <span class="material-symbols-outlined">{{
                isPlaying ? 'pause' : 'play_arrow'
              }}</span>
            </button>
            <button class="control-btn" @click.stop="handleNext">
              <span class="material-symbols-outlined">skip_next</span>
            </button>
            <button class="control-btn volume-btn" @click.stop="toggleMute">
              <span class="material-symbols-outlined">
                {{ isMuted ? 'volume_off' : volume > 0.5 ? 'volume_up' : 'volume_down' }}
              </span>
            </button>
          </div>
        </div>

        <!-- 右侧：完整滚动歌词面板 -->
        <div class="player-right-lyrics">
          <div class="lyrics-header">
            <span>歌词同步</span>
            <span class="badge-live">LIVE</span>
          </div>
          <div class="lyrics-list-container">
            <div
              class="lyrics-list-scroller"
              :style="{ transform: `translateY(-${Math.max(0, activeLyricIndex - 2) * 32}px)` }"
            >
              <div
                v-for="(line, index) in currentTrack.lyrics"
                :key="index"
                class="lyric-line"
                :class="{ active: index === activeLyricIndex }"
                @click="currentTime = line.time"
              >
                {{ line.text }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <span class="music-widget-label">{{ title }}</span>
  </div>
</template>

<style scoped>
.music-widget-shell {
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

.music-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  background: linear-gradient(135deg, #1e1e24, #121215);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: var(--widget-radius-2x2, 32px);
  overflow: hidden;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.3);
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  color: #ffffff;
  user-select: none;
  cursor: pointer;
}

.music-widget:hover {
  transform: translateY(-2px);
  box-shadow: 0 16px 42px rgba(0, 0, 0, 0.4);
  border-color: rgba(255, 255, 255, 0.15);
}

.music-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
}
.music-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
}
.music-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
}
.music-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.music-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}

.music-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.music-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.music-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.music-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.music-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

/* Material symbols adjustments */
.material-symbols-outlined {
  font-variation-settings:
    'FILL' 1,
    'wght' 400,
    'GRAD' 0,
    'opsz' 24;
}

/* Vinyl rotation animation */
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.is-playing .vinyl-disc,
.is-playing .vinyl-disc-mini,
.is-playing .vinyl-disc-large {
  animation: spin 12s linear infinite;
}

/* Vinyl general styling */
.vinyl-disc,
.vinyl-disc-mini,
.vinyl-disc-large {
  border-radius: 50%;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.3s;
}

.vinyl-grooves {
  position: absolute;
  inset: 6px;
  border-radius: 50%;
  background: repeating-radial-gradient(
    circle,
    rgba(0, 0, 0, 0.15),
    rgba(0, 0, 0, 0.15) 1px,
    transparent 1px,
    transparent 3px
  );
  pointer-events: none;
}

.vinyl-center-hole {
  width: 16%;
  height: 16%;
  background-color: #121215;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.2);
  z-index: 2;
}

/* 1x1 size */
.music-tile-1x1 {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.vinyl-wrapper-mini {
  position: relative;
  width: 80%;
  height: 80%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.vinyl-disc-mini {
  width: 100%;
  height: 100%;
}
.mini-play-btn {
  position: absolute;
  background: rgba(0, 0, 0, 0.6);
  border: none;
  border-radius: 50%;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  cursor: pointer;
  z-index: 10;
  backdrop-filter: blur(4px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}
.mini-play-btn:hover {
  background: rgba(0, 0, 0, 0.8);
  transform: scale(1.05);
}

/* 1x2 size */
.music-tile-1x2 {
  display: flex;
  height: 100%;
  align-items: center;
  padding: 0 16px;
  gap: 16px;
}
.vinyl-section {
  flex-shrink: 0;
}
.music-tile-1x2 .vinyl-disc {
  width: 56px;
  height: 56px;
}
.info-and-control {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
}

/* 2x1 size */
.music-tile-2x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 16px 12px;
}
.vinyl-container-vertical {
  position: relative;
  width: 90px;
  height: 90px;
  display: flex;
  justify-content: center;
  align-items: center;
}
.music-tile-2x1 .vinyl-disc {
  width: 80px;
  height: 80px;
}
.music-tile-2x1 .needle {
  position: absolute;
  top: -4px;
  right: 12px;
  width: 18px;
  height: 36px;
  background: #ccc;
  clip-path: polygon(40% 0%, 60% 0%, 100% 70%, 50% 100%, 0% 70%);
  transform-origin: top center;
  transform: rotate(-25deg);
  transition: transform 0.4s ease;
  z-index: 4;
}
.music-tile-2x1 .needle.active {
  transform: rotate(2deg);
}
.vertical-meta {
  text-align: center;
  width: 100%;
}

/* 2x2 size */
.music-tile-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 20px;
}
.top-row {
  display: flex;
  gap: 16px;
  align-items: center;
}
.vinyl-container {
  position: relative;
  width: 90px;
  height: 90px;
  flex-shrink: 0;
}
.music-tile-2x2 .vinyl-disc {
  width: 84px;
  height: 84px;
}
.needle {
  position: absolute;
  top: -4px;
  right: 10px;
  width: 20px;
  height: 40px;
  background: linear-gradient(180deg, #dddddd, #999999);
  clip-path: polygon(30% 0, 70% 0, 100% 80%, 50% 100%, 0 80%);
  transform-origin: 50% 10%;
  transform: rotate(-28deg);
  transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  z-index: 5;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}
.needle.active {
  transform: rotate(2deg);
}

.track-info {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.track-title-text {
  font-weight: 700;
  font-size: 14px;
  white-space: nowrap;
  overflow: text-overflow;
  text-overflow: ellipsis;
  color: #fff;
}
.track-artist-text {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
  white-space: nowrap;
  overflow: text-overflow;
  text-overflow: ellipsis;
}
.lyric-preview-small {
  font-size: 12px;
  color: #00c6ff;
  font-weight: 500;
  margin-top: 6px;
}

/* Controls & progress bar */
.middle-progress {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 12px 0 6px 0;
}
.progress-bar {
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  position: relative;
  cursor: pointer;
  transition: height 0.2s;
}
.progress-bar:hover {
  height: 6px;
}
.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #00c6ff, #0072ff);
  border-radius: 2px;
  width: 0%;
  transition: width 0.1s linear;
}
.time-labels {
  display: flex;
  justify-content: space-between;
  font-size: 9px;
  color: rgba(255, 255, 255, 0.4);
}

.bottom-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.control-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  padding: 6px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}
.control-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}
.control-btn.play-main {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  padding: 8px;
}
.control-btn.play-main:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: scale(1.05);
}

/* 2x4 Large size */
.music-tile-2x4 {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  height: 100%;
  padding: 24px;
  gap: 24px;
}
.player-left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding-right: 24px;
}
.vinyl-container-large {
  position: relative;
  width: 100px;
  height: 100px;
  margin: 0 auto;
}
.vinyl-disc-large {
  width: 100px;
  height: 100px;
}
.needle-large {
  position: absolute;
  top: -8px;
  right: 12px;
  width: 24px;
  height: 48px;
  background: linear-gradient(180deg, #eeeeee, #aaaaaa);
  clip-path: polygon(30% 0, 70% 0, 100% 80%, 50% 100%, 0 80%);
  transform-origin: 50% 10%;
  transform: rotate(-30deg);
  transition: transform 0.4s ease;
  z-index: 5;
}
.needle-large.active {
  transform: rotate(2deg);
}

.player-left-meta {
  text-align: center;
  margin-top: 8px;
}
.track-title-large {
  font-size: 16px;
  font-weight: 700;
  margin: 0;
  color: #fff;
}
.track-artist-large {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
  margin: 4px 0 0 0;
}

.progress-section {
  margin: 12px 0 4px 0;
}

.controls-section {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
}
.control-btn.play-large {
  background: #ffffff;
  color: #121215;
  padding: 10px;
}
.control-btn.play-large:hover {
  background: #e5e5e5;
  color: #000;
  transform: scale(1.05);
}

/* Right side Lyrics container */
.player-right-lyrics {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.lyrics-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.4);
  text-transform: uppercase;
  margin-bottom: 12px;
}
.badge-live {
  background: #00c6ff;
  color: #121215;
  padding: 1px 4px;
  border-radius: 4px;
  font-size: 9px;
  font-weight: bold;
}
.lyrics-list-container {
  flex-grow: 1;
  overflow: hidden;
  position: relative;
  height: 130px; /* Exact height for vertical lyric list scroll */
}
.lyrics-list-scroller {
  transition: transform 0.4s cubic-bezier(0.25, 1, 0.5, 1);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.lyric-line {
  font-size: 13px;
  line-height: 28px;
  height: 28px;
  color: rgba(255, 255, 255, 0.35);
  transition: all 0.3s;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.lyric-line:hover {
  color: rgba(255, 255, 255, 0.7);
}
.lyric-line.active {
  color: #00c6ff;
  font-size: 14px;
  font-weight: 700;
  text-shadow: 0 2px 10px rgba(0, 198, 255, 0.3);
}

/* Shared utility classes */
.text-truncate {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.music-widget-label {
  display: block;
  width: 100%;
  text-align: center;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.75);
  margin-top: 6px;
}
</style>
