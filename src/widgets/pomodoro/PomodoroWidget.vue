<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import { usePomodoroEngine } from './composables/usePomodoroEngine'
import { modeNames } from './types'
import PomodoroModal from './components/PomodoroModal.vue'
const props = defineProps<{ layoutSize: LayoutSize; widgetId?: string; preview?: boolean }>()
const engine = usePomodoroEngine(props.widgetId, props.preview)
const {
  mode,
  status,
  timeDisplay,
  progress,
  stats,
  round,
  startTimer,
  pauseTimer,
  resetTimer,
  switchMode,
} = engine
const open = ref(false)
const large = computed(() => props.layoutSize === '2x2' || props.layoutSize === '2x4')
function show() {
  if (!props.preview) open.value = true
}
</script>
<template>
  <WidgetShell :layout-size="layoutSize" title="番茄时钟" @click="show" @dblclick="show">
    <article
      class="pomodoro-widget"
      :class="['timer-' + layoutSize, mode]"
      :tabindex="preview ? -1 : 0"
      aria-label="打开番茄时钟"
      @keydown.enter.self.prevent="show"
      @keydown.space.self.prevent="show"
    >
      <div class="clock">
        <div class="ring" :style="{ '--remaining': `${progress * 100}%` }">
          <div class="face">
            <small>{{ modeNames[mode] }}</small
            ><strong>{{ timeDisplay }}</strong
            ><small v-if="large">第 {{ round + 1 }} 轮</small>
          </div>
        </div>
        <div v-if="layoutSize !== '1x1'" class="controls">
          <button v-if="large" class="widget-action" aria-label="重置计时" @click.stop="resetTimer">
            <span class="material-symbols-outlined">replay</span>
          </button>
          <button
            class="widget-action play"
            :aria-label="status === 'running' ? '暂停' : '开始'"
            @click.stop="status === 'running' ? pauseTimer() : startTimer()"
          >
            <span class="material-symbols-outlined">{{
              status === 'running' ? 'pause' : 'play_arrow'
            }}</span>
          </button>
          <button
            v-if="large"
            class="widget-action"
            :aria-label="mode === 'focus' ? '切换短休息' : '跳过休息'"
            @click.stop="switchMode(mode === 'focus' ? 'rest' : 'focus')"
          >
            <span class="material-symbols-outlined">skip_next</span>
          </button>
        </div>
      </div>
      <div v-if="layoutSize === '2x4'" class="report">
        <small>今日专注</small><strong>{{ stats.todayMinutes }} <small>分钟</small></strong
        ><span>已完成 {{ stats.todayCount }} 次</span><span>连续 {{ stats.streak }} 天</span
        ><button class="widget-action" @click.stop="show">统计与设置</button>
      </div>
    </article>
    <PomodoroModal v-if="open" v-model="open" :engine="engine" />
  </WidgetShell>
</template>
<style scoped>
.widget-shell .pomodoro-widget {
  --accent: #eb695a;
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  background: var(--app-surface-strong);
  color: var(--app-text-primary);
  container-type: size;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}
.pomodoro-widget.rest {
  --accent: #10ae8c;
}
.pomodoro-widget.longRest {
  --accent: #6687ea;
}
.clock,
.face,
.report {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.clock {
  flex: 1;
  min-width: 0;
}
.ring {
  width: min(74cqh, 88cqw, 128px);
  aspect-ratio: 1;
  border-radius: 50%;
  padding: 5px;
  background: conic-gradient(var(--accent) var(--remaining), var(--app-surface-soft) 0);
  box-sizing: border-box;
}
.face {
  background: var(--app-background);
  width: 100%;
  height: 100%;
  gap: 2px;
  border-radius: 50%;
  font-size: clamp(14px, 15cqh, 26px);
}
small,
.report span {
  font-size: 11px;
  color: var(--app-text-secondary);
}
.face small:first-child {
  color: var(--accent);
  font-weight: 700;
}
.controls {
  display: flex;
  align-items: center;
  gap: 7px;
}
.widget-action {
  display: grid;
  place-items: center;
  cursor: pointer;
  border: 0;
  background: var(--app-surface-soft);
  color: inherit;
  border-radius: 50%;
  width: 29px;
  height: 29px;
  padding: 0;
}
.widget-action span {
  font-size: 18px;
}
.widget-action.play {
  background: var(--accent);
  color: white;
  width: 34px;
  height: 34px;
}
.widget-action:hover {
  filter: brightness(1.1);
}
.report {
  width: 45%;
  align-items: flex-start;
  border-left: 1px solid var(--app-border);
  padding-left: 5cqw;
}
.report button {
  width: auto;
  padding: 3px 8px;
  border-radius: 8px;
  font-size: 12px;
}
.report strong {
  font-size: 23px;
}
.timer-1x2 .clock {
  flex-direction: row;
  gap: 12px;
}
.timer-2x1 .ring,
.timer-1x2 .ring,
.timer-1x1 .ring {
  width: min(92cqh, 92cqw, 69px);
  padding: 3px;
}
.timer-2x1 .face,
.timer-1x1 .face,
.timer-1x2 .face {
  font-size: clamp(10px, min(20cqh, 20cqw), 14px);
}
.timer-2x1 .clock {
  gap: 16px;
}
.timer-2x4 .ring {
  width: min(72cqh, 46cqw, 128px);
}
@container (height < 155px) {
  .ring {
    width: min(65cqh, 85cqw);
  }
  .face small:last-child {
    display: none;
  }
  .controls .widget-action {
    width: 26px;
    height: 26px;
  }
}
@container (width < 100px) and (height < 48px) {
  .face small {
    display: none;
  }
  .timer-1x1 .ring {
    background: none;
    width: 100%;
    aspect-ratio: auto;
    padding: 0;
  }
  .face {
    background: none;
  }
}
</style>
