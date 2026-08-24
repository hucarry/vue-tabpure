<script setup lang="ts">
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useSoundscapeEngine } from './composables/useSoundscapeEngine'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '白噪音空间'

const {
  isPlaying,
  masterVolume,
  rainVolume,
  waveVolume,
  fireVolume,
  timerDuration,
  timeLeft,
  timerText,
  audioFrequencies,
  presets,
  timerOptions,
  togglePlay,
  applyPreset,
  selectTimer,
} = useSoundscapeEngine(props.widgetId)
</script>

<template>
  <WidgetShell
    :layout-size="layoutSize"
    :title="title"
    @click="layoutSize === '1x1' ? togglePlay() : null"
  >
    <article
      class="soundscape-widget"
      :class="[`soundscape-widget-${layoutSize}`, { 'is-active': isPlaying }]"
    >
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1. 1x1 Mini size -->
        <template #1x1>
          <div
            class="tile-1x1"
            role="button"
            tabindex="0"
            :aria-label="isPlaying ? '暂停环境音' : '播放环境音'"
            @click.stop="togglePlay"
            @keydown.enter.stop.prevent="togglePlay"
            @keydown.space.stop.prevent="togglePlay"
          >
            <div class="mini-pulsar" :class="{ pulsing: isPlaying }">
              <span class="material-symbols-outlined font-icon">
                {{ isPlaying ? 'waves' : 'play_arrow' }}
              </span>
            </div>
            <div class="mini-label">{{ isPlaying ? '播放中' : '已暂停' }}</div>
          </div>
        </template>

        <!-- 2. 1x2 Horizontal Flat Size -->
        <template #1x2>
          <div class="tile-1x2">
            <button class="play-btn" @click.stop="togglePlay">
              <span class="material-symbols-outlined">
                {{ isPlaying ? 'pause_circle' : 'play_circle' }}
              </span>
            </button>
            <div class="mixers-compact">
              <div class="compact-channel" :class="{ active: rainVolume > 0 }">
                <span class="material-symbols-outlined channel-icon">grain</span>
                <input
                  type="range"
                  v-model.number="rainVolume"
                  min="0"
                  max="100"
                  class="compact-slider"
                />
              </div>
              <div class="compact-channel" :class="{ active: waveVolume > 0 }">
                <span class="material-symbols-outlined channel-icon">water</span>
                <input
                  type="range"
                  v-model.number="waveVolume"
                  min="0"
                  max="100"
                  class="compact-slider"
                />
              </div>
              <div class="compact-channel" :class="{ active: fireVolume > 0 }">
                <span class="material-symbols-outlined channel-icon">local_fire_department</span>
                <input
                  type="range"
                  v-model.number="fireVolume"
                  min="0"
                  max="100"
                  class="compact-slider"
                />
              </div>
            </div>
          </div>
        </template>

        <!-- 3. 2x1 Narrow Vertical Size -->
        <template #2x1>
          <div class="tile-2x1">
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
        </template>

        <!-- 4. 2x2 Standard Size -->
        <template #2x2>
          <div class="tile-2x2">
            <div class="header-row">
              <div class="title-area">
                <span class="material-symbols-outlined widget-logo">waves</span>
                <span class="widget-name">声境空间</span>
              </div>
              <button
                class="master-play-btn"
                @click.stop="togglePlay"
                :class="{ playing: isPlaying }"
              >
                <span class="material-symbols-outlined">
                  {{ isPlaying ? 'pause' : 'play_arrow' }}
                </span>
              </button>
            </div>

            <div class="sliders-list">
              <div class="slider-row">
                <span class="material-symbols-outlined row-icon" :class="{ active: rainVolume > 0 }"
                  >grain</span
                >
                <input
                  type="range"
                  v-model.number="rainVolume"
                  min="0"
                  max="100"
                  class="volume-slider"
                />
                <span class="slider-val">{{ rainVolume }}%</span>
              </div>
              <div class="slider-row">
                <span class="material-symbols-outlined row-icon" :class="{ active: waveVolume > 0 }"
                  >water</span
                >
                <input
                  type="range"
                  v-model.number="waveVolume"
                  min="0"
                  max="100"
                  class="volume-slider"
                />
                <span class="slider-val">{{ waveVolume }}%</span>
              </div>
              <div class="slider-row">
                <span class="material-symbols-outlined row-icon" :class="{ active: fireVolume > 0 }"
                  >local_fire_department</span
                >
                <input
                  type="range"
                  v-model.number="fireVolume"
                  min="0"
                  max="100"
                  class="volume-slider"
                />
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
        </template>

        <!-- 5. 2x4 Cinematic Size -->
        <template #2x4>
          <div class="tile-2x4">
            <div class="cinematic-left">
              <!-- Live Audio Visualizer Bars -->
              <div class="visualizer-container">
                <div
                  v-for="(height, idx) in audioFrequencies"
                  :key="idx"
                  class="viz-bar"
                  :style="{
                    height: `${Math.max(4, (height / 255) * 80)}px`,
                    opacity: isPlaying ? 0.3 + (height / 255) * 0.7 : 0.2,
                  }"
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
                <button
                  class="cinematic-play-btn"
                  @click.stop="togglePlay"
                  :class="{ playing: isPlaying }"
                >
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
                  <input
                    type="range"
                    v-model.number="rainVolume"
                    min="0"
                    max="100"
                    orient="vertical"
                    class="vertical-slider"
                  />
                  <div class="val-txt">{{ rainVolume }}%</div>
                  <div class="label-txt">雨声</div>
                </div>
                <div class="mixer-vertical">
                  <div class="mixer-icon-wrap" :class="{ active: waveVolume > 0 }">
                    <span class="material-symbols-outlined">water</span>
                  </div>
                  <input
                    type="range"
                    v-model.number="waveVolume"
                    min="0"
                    max="100"
                    orient="vertical"
                    class="vertical-slider"
                  />
                  <div class="val-txt">{{ waveVolume }}%</div>
                  <div class="label-txt">海浪</div>
                </div>
                <div class="mixer-vertical">
                  <div class="mixer-icon-wrap" :class="{ active: fireVolume > 0 }">
                    <span class="material-symbols-outlined">local_fire_department</span>
                  </div>
                  <input
                    type="range"
                    v-model.number="fireVolume"
                    min="0"
                    max="100"
                    orient="vertical"
                    class="vertical-slider"
                  />
                  <div class="val-txt">{{ fireVolume }}%</div>
                  <div class="label-txt">篝火</div>
                </div>
                <div class="mixer-vertical master-vertical">
                  <div class="mixer-icon-wrap active master-wrap">
                    <span class="material-symbols-outlined">volume_up</span>
                  </div>
                  <input
                    type="range"
                    v-model.number="masterVolume"
                    min="0"
                    max="100"
                    orient="vertical"
                    class="vertical-slider master-slider"
                  />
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
        </template>
      </WidgetLayout>
    </article>
  </WidgetShell>
</template>

<style scoped>
.soundscape-widget {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #101827 0%, #050b14 100%);
  color: #e2e8f0;
  user-select: none;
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
  0% {
    transform: scale(0.95);
    box-shadow: 0 0 0 0 rgba(14, 165, 233, 0.4);
  }
  70% {
    transform: scale(1);
    box-shadow: 0 0 0 8px rgba(14, 165, 233, 0);
  }
  100% {
    transform: scale(0.95);
    box-shadow: 0 0 0 0 rgba(14, 165, 233, 0);
  }
}

/* 1x2 Horizontal Flat */
.tile-1x2 {
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 12px;
  gap: 12px;
}

.play-btn {
  background: none;
  border: none;
  color: #38bdf8;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.play-btn span {
  font-size: 32px;
}

.mixers-compact {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.compact-channel {
  display: flex;
  align-items: center;
  gap: 6px;
  opacity: 0.5;
  transition: opacity 0.2s;
}
.compact-channel.active {
  opacity: 1;
}
.compact-channel .channel-icon {
  font-size: 14px;
}
.compact-slider {
  flex-grow: 1;
  height: 3px;
  accent-color: #38bdf8;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}

/* 2x1 Narrow Vertical */
.tile-2x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 12px 8px;
}

.main-toggle {
  background: rgba(56, 189, 248, 0.15);
  border: 1px solid rgba(56, 189, 248, 0.3);
  color: #38bdf8;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.main-toggle span {
  font-size: 24px;
}

.timer-section-compact {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
}
.timer-section-compact span {
  font-size: 14px;
}

.quick-timer-buttons {
  display: flex;
  gap: 4px;
}
.mini-timer-btn {
  background: rgba(255, 255, 255, 0.06);
  border: none;
  color: #94a3b8;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  cursor: pointer;
}
.mini-timer-btn.active {
  background: #38bdf8;
  color: #0f172a;
  font-weight: bold;
}

/* 2x2 Standard */
.tile-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 16px;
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
  font-size: 20px;
  color: #38bdf8;
}
.widget-name {
  font-size: 14px;
  font-weight: 600;
}

.master-play-btn {
  background: #38bdf8;
  border: none;
  color: #0f172a;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    transform 0.2s,
    background 0.2s;
}
.master-play-btn:hover {
  transform: scale(1.05);
}
.master-play-btn.playing {
  background: #0284c7;
  color: #ffffff;
}

.sliders-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 8px 0;
}
.slider-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.row-icon {
  font-size: 16px;
  color: #64748b;
}
.row-icon.active {
  color: #38bdf8;
}
.volume-slider {
  flex-grow: 1;
  height: 4px;
  accent-color: #38bdf8;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}
.slider-val {
  font-size: 10px;
  color: #94a3b8;
  width: 28px;
  text-align: right;
}

.footer-timer-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-top: 10px;
}
.timer-countdown {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #94a3b8;
}
.timer-countdown.ticking {
  color: #38bdf8;
}
.timer-countdown span {
  font-size: 14px;
}
.timer-pills {
  display: flex;
  gap: 4px;
}
.timer-pill {
  background: rgba(255, 255, 255, 0.06);
  border: none;
  color: #94a3b8;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 10px;
  cursor: pointer;
}
.timer-pill.active {
  background: rgba(56, 189, 248, 0.2);
  color: #38bdf8;
  font-weight: 600;
}

/* 2x4 Cinematic */
.tile-2x4 {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  height: 100%;
  padding: 16px;
  gap: 16px;
}

.cinematic-left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding-right: 16px;
}

.visualizer-container {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 60px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  padding: 8px;
  gap: 2px;
}
.viz-bar {
  flex-grow: 1;
  background: #38bdf8;
  border-radius: 2px;
  transition: height 0.05s ease;
}

.presets-grid {
  margin-top: 8px;
}
.preset-label {
  font-size: 11px;
  color: #64748b;
  margin-bottom: 6px;
}
.presets-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}
.preset-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 6px;
  padding: 6px 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: #cbd5e1;
  cursor: pointer;
  transition: all 0.2s;
}
.preset-card:hover {
  background: rgba(56, 189, 248, 0.15);
  border-color: rgba(56, 189, 248, 0.3);
  color: #38bdf8;
}
.preset-icon {
  font-size: 16px;
}
.preset-name {
  font-size: 9px;
}

.cinematic-right {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.dashboard-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.app-title {
  font-size: 14px;
  font-weight: bold;
}
.app-status {
  font-size: 10px;
  color: #64748b;
}

.cinematic-play-btn {
  background: #38bdf8;
  border: none;
  color: #0f172a;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.cinematic-play-btn.playing {
  background: #0284c7;
  color: #fff;
}

.cinematic-mixers {
  display: flex;
  justify-content: space-around;
  margin: 10px 0;
}
.mixer-vertical {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.mixer-icon-wrap {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #64748b;
  background: rgba(255, 255, 255, 0.04);
}
.mixer-icon-wrap.active {
  color: #38bdf8;
  background: rgba(56, 189, 248, 0.1);
}
.mixer-icon-wrap span {
  font-size: 14px;
}

.vertical-slider {
  writing-mode: vertical-lr;
  direction: rtl;
  width: 4px;
  height: 60px;
  accent-color: #38bdf8;
}

.val-txt {
  font-size: 9px;
  color: #94a3b8;
}
.label-txt {
  font-size: 10px;
  color: #cbd5e1;
}

.master-wrap {
  background: rgba(56, 189, 248, 0.2);
  color: #38bdf8;
}

.cinematic-timer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-top: 8px;
}
.time-nums {
  font-size: 11px;
}
.timer-options-list {
  display: flex;
  gap: 4px;
}
.timer-opt-btn {
  background: rgba(255, 255, 255, 0.04);
  border: none;
  color: #94a3b8;
  font-size: 9px;
  padding: 2px 6px;
  border-radius: 4px;
  cursor: pointer;
}
.timer-opt-btn.active {
  background: #38bdf8;
  color: #0f172a;
  font-weight: bold;
}
</style>
