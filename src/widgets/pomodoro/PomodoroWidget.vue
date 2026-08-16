<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { usePomodoroEngine } from './composables/usePomodoroEngine'
import PomodoroModal from './components/PomodoroModal.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '番茄时钟'
const showDetail = ref(false)

const engine = usePomodoroEngine(props.widgetId)
const {
  mode,
  status,
  todayCompletedCount,
  strokeDashoffset,
  timeDisplay,
  isWhiteNoisePlaying,
  whiteNoiseVolume,
  startTimer,
  pauseTimer,
  resetTimer,
  switchMode,
  toggleWhiteNoise,
} = engine
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @dblclick="showDetail = true">
    <article
      class="pomodoro-widget"
      :class="[`pomodoro-widget-${layoutSize}`, `mode-${mode}`]"
    >
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 Minimal Layout -->
        <template #1x1>
          <div
            class="pomodoro-tile-1x1"
            :title="`点击管理番茄钟\n当前: ${mode === 'focus' ? '专注' : '休息'}`"
          >
            <span class="mini-time">{{ timeDisplay }}</span>
            <button
              class="mini-play-btn"
              type="button"
              @click.stop="status === 'running' ? pauseTimer() : startTimer()"
            >
              <span class="material-symbols-outlined">{{
                status === 'running' ? 'pause' : 'play_arrow'
              }}</span>
            </button>
          </div>
        </template>

        <!-- 1x2 Horizontal Layout -->
        <template #1x2>
          <div class="pomodoro-tile-1x2">
            <div class="time-block">
              <span class="time-text">{{ timeDisplay }}</span>
              <span class="mode-tag">{{ mode === 'focus' ? '专注时间' : '休息时间' }}</span>
            </div>
            <div class="controls-block">
              <button
                class="control-btn play"
                type="button"
                @click.stop="status === 'running' ? pauseTimer() : startTimer()"
              >
                <span class="material-symbols-outlined">{{
                  status === 'running' ? 'pause' : 'play_arrow'
                }}</span>
              </button>
              <button class="control-btn reset" type="button" @click.stop="resetTimer">
                <span class="material-symbols-outlined">replay</span>
              </button>
            </div>
          </div>
        </template>

        <!-- 2x1 Vertical Layout -->
        <template #2x1>
          <div class="pomodoro-tile-2x1">
            <div class="time-display-row">
              <span class="mode-tag">{{ mode === 'focus' ? '专注' : '休息' }}</span>
              <span class="time-text">{{ timeDisplay }}</span>
            </div>
            <div class="controls-col">
              <button
                class="control-btn play"
                type="button"
                @click.stop="status === 'running' ? pauseTimer() : startTimer()"
              >
                <span class="material-symbols-outlined">{{
                  status === 'running' ? 'pause' : 'play_arrow'
                }}</span>
              </button>
              <button class="control-btn reset" type="button" @click.stop="resetTimer">
                <span class="material-symbols-outlined">replay</span>
              </button>
            </div>
          </div>
        </template>

        <!-- 2x2 Standard Layout -->
        <template #2x2>
          <div class="pomodoro-tile-2x2">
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
              <button
                class="panel-btn"
                type="button"
                @click.stop="switchMode(mode === 'focus' ? 'rest' : 'focus')"
              >
                <span class="material-symbols-outlined">swap_horiz</span>
              </button>
              <button
                class="panel-btn play-main"
                type="button"
                @click.stop="status === 'running' ? pauseTimer() : startTimer()"
              >
                <span class="material-symbols-outlined">{{
                  status === 'running' ? 'pause' : 'play_arrow'
                }}</span>
              </button>
              <button class="panel-btn" type="button" @click.stop="resetTimer">
                <span class="material-symbols-outlined">replay</span>
              </button>
            </div>
          </div>
        </template>

        <!-- 2x4 Wide Layout -->
        <template #2x4>
          <div class="pomodoro-tile-2x4">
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
                <button
                  class="panel-btn"
                  type="button"
                  @click.stop="switchMode(mode === 'focus' ? 'rest' : 'focus')"
                >
                  <span class="material-symbols-outlined">swap_horiz</span>
                </button>
                <button
                  class="panel-btn play-main"
                  type="button"
                  @click.stop="status === 'running' ? pauseTimer() : startTimer()"
                >
                  <span class="material-symbols-outlined">{{
                    status === 'running' ? 'pause' : 'play_arrow'
                  }}</span>
                </button>
                <button class="panel-btn" type="button" @click.stop="resetTimer">
                  <span class="material-symbols-outlined">replay</span>
                </button>
              </div>
            </div>

            <div class="tile-right">
              <div class="stats-card">
                <span class="stats-label">今日已专注</span>
                <span class="stats-number"
                  >{{ todayCompletedCount }} <span class="unit">个番茄</span></span
                >
              </div>

              <div class="noise-card">
                <div class="noise-header">
                  <span class="noise-title">
                    <span class="material-symbols-outlined noise-icon">water_drop</span>
                    <span>环境雨声</span>
                  </span>
                  <button
                    class="noise-toggle-btn"
                    :class="{ active: isWhiteNoisePlaying }"
                    type="button"
                    @click.stop="toggleWhiteNoise"
                  >
                    {{ isWhiteNoisePlaying ? '开启中' : '已关闭' }}
                  </button>
                </div>
                <div v-if="isWhiteNoisePlaying" class="noise-slider-row">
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
        </template>
      </WidgetLayout>
    </article>

    <!-- Pomodoro Modal -->
    <PomodoroModal
      v-if="showDetail"
      v-model:show="showDetail"
      :engine="engine"
    />
  </WidgetShell>
</template>

<style scoped>
.pomodoro-widget {
  width: 100%;
  height: 100%;
  transition: background-color 0.3s;
  box-sizing: border-box;
}

.mode-focus {
  background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%);
  color: #fff;
}
.mode-rest {
  background: linear-gradient(135deg, #10b981 0%, #047857 100%);
  color: #fff;
}

/* 1x1 */
.pomodoro-tile-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 6px;
}
.mini-time {
  font-size: 16px;
  font-weight: 800;
  font-family: monospace;
}
.mini-play-btn {
  background: rgba(255, 255, 255, 0.2);
  border: 0;
  color: #fff;
  border-radius: 50%;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

/* 1x2 */
.pomodoro-tile-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 16px;
}
.time-block {
  display: flex;
  flex-direction: column;
}
.time-text {
  font-size: 18px;
  font-weight: 800;
  font-family: monospace;
}
.mode-tag {
  font-size: 10px;
  opacity: 0.8;
}
.controls-block {
  display: flex;
  gap: 6px;
}
.control-btn {
  background: rgba(255, 255, 255, 0.2);
  border: 0;
  color: #fff;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

/* 2x1 */
.pomodoro-tile-2x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  align-items: center;
  height: 100%;
  padding: 12px 0;
}
.time-display-row {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.controls-col {
  display: flex;
  gap: 8px;
}

/* 2x2 */
.pomodoro-tile-2x2 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 14px;
  box-sizing: border-box;
}
.circle-progress-container {
  position: relative;
  width: 100px;
  height: 100px;
}
.progress-svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}
.bg-circle {
  fill: none;
  stroke: rgba(255, 255, 255, 0.2);
  stroke-width: 6;
}
.active-circle {
  fill: none;
  stroke: #fff;
  stroke-width: 6;
  stroke-dasharray: 282.74;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.5s;
}
.inner-time-info {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.time-large {
  font-size: 20px;
  font-weight: 800;
  font-family: monospace;
}
.status-lbl {
  font-size: 10px;
  opacity: 0.8;
}
.panel-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}
.panel-btn {
  background: rgba(255, 255, 255, 0.2);
  border: 0;
  color: #fff;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.panel-btn.play-main {
  width: 40px;
  height: 40px;
  background: #fff;
  color: #ef4444;
}
.mode-rest .panel-btn.play-main {
  color: #10b981;
}

/* 2x4 */
.pomodoro-tile-2x4 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  height: 100%;
}
.tile-left {
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-around;
  padding: 12px;
}
.tile-right {
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  padding: 16px;
}
.stats-card {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.stats-label {
  font-size: 11px;
  opacity: 0.8;
}
.stats-number {
  font-size: 20px;
  font-weight: 800;
}
.unit {
  font-size: 12px;
  font-weight: 500;
}
.noise-card {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 10px 14px;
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
  font-size: 12px;
  font-weight: 600;
}
.noise-icon {
  font-size: 16px !important;
}
.noise-toggle-btn {
  background: rgba(255, 255, 255, 0.2);
  border: 0;
  color: #fff;
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 10px;
  cursor: pointer;
}
.noise-toggle-btn.active {
  background: #fff;
  color: #1e293b;
  font-weight: 700;
}
.noise-slider-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
}
.vol-icon {
  font-size: 16px !important;
}
.volume-slider {
  flex: 1;
  accent-color: #fff;
  height: 4px;
}
</style>
