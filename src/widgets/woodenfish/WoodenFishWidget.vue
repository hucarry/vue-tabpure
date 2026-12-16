<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useWoodenFishEngine } from './composables/useWoodenFishEngine'
import WoodenFishSettingsModal from './components/WoodenFishSettingsModal.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const showSettings = ref(false)

const {
  config,
  totalCount,
  todayCount,
  isThumping,
  stickHit,
  floatingTexts,
  last7DaysData,
  maxValInHistory,
  zenTitle,
  thump,
} = useWoodenFishEngine(props.widgetId)

function handleKeyboardThump(event: KeyboardEvent) {
  if (event.target !== event.currentTarget) return
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  thump()
}
</script>

<template>
  <WidgetShell
    :layout-size="layoutSize"
    title="电子木鱼"
    :class="[`theme-${config.theme}`]"
    role="group"
    tabindex="0"
    :aria-label="`电子木鱼，按 Enter 或空格敲击，累计 ${totalCount} 次`"
    @keydown="handleKeyboardThump"
    @click="thump($event)"
  >
    <article class="woodenfish-widget" :class="[`woodenfish-widget-${layoutSize}`]">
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
          :aria-label="config.autoplay ? '停止自动敲击' : '开始自动敲击'"
          :aria-pressed="config.autoplay"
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
          aria-label="木鱼设置"
          title="设置"
          @click.stop="showSettings = true"
        >
          <span class="material-symbols-outlined">settings</span>
        </button>
      </div>

      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 Minimal Layout -->
        <template #1x1>
          <div class="fish-tile-1x1">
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
            <div class="tile-count">{{ totalCount }}</div>
          </div>
        </template>

        <!-- 1x2 Horizontal Layout -->
        <template #1x2>
          <div class="fish-tile-1x2">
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
        </template>

        <!-- 2x1 Vertical Layout -->
        <template #2x1>
          <div class="fish-tile-2x1">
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
        </template>

        <!-- 2x2 Standard Layout -->
        <template #2x2>
          <div class="fish-tile-2x2">
            <div class="zen-header">
              <span class="zen-title">{{ zenTitle }}</span>
              <div class="zen-badge">功德：{{ totalCount }}</div>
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
            <div class="stats-footer">
              <span
                >今日已积攒 <b>{{ todayCount }}</b> 功德</span
              >
            </div>
          </div>
        </template>

        <!-- 2x4 Large Layout -->
        <template #2x4>
          <div class="fish-tile-2x4">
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
        </template>
      </WidgetLayout>
    </article>

    <WoodenFishSettingsModal v-model:show="showSettings" :config="config" />
  </WidgetShell>
</template>

<style scoped>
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
  --border-color: rgba(168, 185, 129, 0.15);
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
  border-radius: var(--widget-radius) !important;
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
</style>
