<script setup lang="ts">
import { computed, ref } from 'vue'
import WidgetDialog from '../../../components/itab/WidgetDialog.vue'
import { modeNames } from '../types'
import type { PomodoroEngine } from '../composables/usePomodoroEngine'
const props = defineProps<{ engine: PomodoroEngine }>()
const open = defineModel<boolean>({ required: true })
const {
  mode,
  status,
  timeDisplay,
  settings,
  saveSettings,
  saveStatus,
  flush,
  history,
  stats,
  audio,
  startTimer,
  pauseTimer,
  switchMode,
  resetTimer,
  clearHistory,
} = props.engine
const { playing, toggle, error } = audio
const draft = ref({ ...settings.value })
const range = ref(7)
const days = computed(() => stats.value.days.slice(-range.value))
const max = computed(() => Math.max(1, ...days.value.map((d) => d.minutes)))
const sum = computed(() => days.value.reduce((n, d) => n + d.minutes, 0))
const saved = ref(false)
function save() {
  saveSettings({ ...draft.value, volume: settings.value.volume })
  saved.value = true
}
function clear() {
  if (window.confirm('清空该时钟的全部专注记录及轮次？当前计时不会中断。')) clearHistory()
}
</script>
<template>
  <WidgetDialog v-model="open" size="lg" title="番茄时钟">
    <div class="organizer tomato-panel">
      <section class="controls">
        <nav>
          <button
            v-for="(label, id) in modeNames"
            :key="id"
            :aria-pressed="mode === id"
            @click="mode !== id && switchMode(id)"
          >
            {{ label }}
          </button>
        </nav>
        <strong class="clock">{{ timeDisplay }}</strong>
        <nav>
          <button class="primary" @click="status === 'running' ? pauseTimer() : startTimer()">
            {{ status === 'running' ? '暂停' : status === 'paused' ? '继续' : '开始' }}</button
          ><button @click="resetTimer">重置</button
          ><button v-if="mode !== 'focus'" @click="switchMode('focus')">跳过休息</button>
        </nav>
        <form @submit.prevent="save" @input="saved = false">
          <label v-for="(label, id) in modeNames" :key="id"
            >{{ label }}时长（分钟）<input
              type="number"
              required
              min="1"
              step="1"
              :max="id === 'focus' ? 120 : id === 'rest' ? 60 : 90"
              v-model.number="draft[id]"
          /></label>
          <small>每完成 4 轮专注进入长休息。修改时长从下一阶段生效。</small>
          <label>自动开始下一阶段<input type="checkbox" v-model="draft.autoStart" /></label>
          <label>结束提示音<input type="checkbox" v-model="draft.alert" /></label>
          <button class="primary">保存设置</button
          ><small aria-live="polite">{{
            saveStatus === '保存失败' ? saveStatus : saved ? '设置已保存' : ''
          }}</small>
          <button v-if="saveStatus === '保存失败'" type="button" @click="flush">重试</button>
        </form>
        <nav class="noise">
          <button @click="toggle">{{ playing ? '停止白噪音' : '播放白噪音' }}</button
          ><input
            aria-label="白噪音音量"
            type="range"
            min="0"
            max="1"
            step="0.05"
            v-model.number="settings.volume"
          />
        </nav>
        <small v-if="error" role="alert">{{ error }}</small>
      </section>
      <section class="report">
        <div class="metrics">
          <div>
            <b>{{ stats.todayCount }} 次</b>今日完成
          </div>
          <div>
            <b>{{ stats.todayMinutes }} 分</b>今日专注
          </div>
          <div>
            <b>{{ stats.totalMinutes }} 分</b>累计专注
          </div>
          <div>
            <b>{{ stats.streak }} 天</b>连续专注
          </div>
        </div>
        <nav>
          <strong>近 {{ range }} 天 · {{ sum }} 分钟</strong
          ><button v-for="n in [7, 30]" :key="n" :aria-pressed="range === n" @click="range = n">
            {{ n }} 天
          </button>
        </nav>
        <div class="bars" role="list" aria-label="每日专注时长">
          <div
            v-for="d in days"
            :key="d.date"
            role="listitem"
            :aria-label="`${d.date} ${d.minutes} 分钟`"
            :title="`${d.date} · ${d.minutes} 分钟`"
          >
            <i :style="{ height: `${(d.minutes / max) * 100}%` }"></i>
          </div>
        </div>
        <div class="dates">
          <small>{{ days[0]?.date }}</small
          ><small>{{ days[days.length - 1]?.date }}</small>
        </div>
        <nav>
          <strong>专注记录 · {{ history.length }}</strong
          ><button :disabled="!history.length" @click="clear">清空记录</button>
        </nav>
        <p v-if="!history.length" class="empty">完成一次专注后，这里会显示记录。</p>
        <div class="history">
          <div v-for="record in history" :key="record.id">
            <span>{{ record.date }}　{{ record.time }}</span
            ><b>{{ record.duration }} 分钟</b>
          </div>
        </div>
      </section>
    </div>
  </WidgetDialog>
</template>
<style scoped src="../../organizer.css"></style>
<style scoped>
.tomato-panel {
  display: grid;
  grid-template-columns: minmax(265px, 39%) minmax(0, 1fr);
  flex: 1;
  min-height: 0;
}
.controls,
.report {
  padding: 20px;
  min-width: 0;
  overflow: auto;
}
.controls {
  border-right: 1px solid var(--app-border);
}
nav,
label,
.dates,
.history div {
  display: flex;
  align-items: center;
  gap: 6px;
  justify-content: space-between;
}
.controls nav {
  justify-content: center;
  flex-wrap: wrap;
}
.clock {
  display: block;
  text-align: center;
  font-size: 46px;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}
form button + small {
  margin-left: 8px;
}
form,
.noise {
  border-top: 1px solid var(--app-border);
  padding-top: 12px;
  margin-top: 14px;
}
form label {
  margin: 5px 0;
}
input[type='number'] {
  width: 80px;
}
input[type='checkbox'] {
  width: 17px;
  height: 17px;
}
input[type='range'] {
  min-width: 80px;
  flex: 1;
  max-width: 145px;
}
.tomato-panel button {
  font-size: 13px;
  padding: 7px 10px;
}
.tomato-panel small {
  font-size: 12px;
  color: var(--app-text-secondary);
}
.metrics {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}
.metrics div {
  background: var(--app-surface-soft);
  border-radius: 12px;
  padding: 10px 14px;
  display: grid;
  font-size: 12px;
  color: var(--app-text-secondary);
}
.metrics b {
  font-size: 22px;
  color: var(--app-text-primary);
}
.report nav {
  margin-top: 18px;
}
.report nav strong {
  margin-right: auto;
}
.bars {
  display: flex;
  gap: 4px;
  height: 102px;
  align-items: end;
  margin: 12px 0 4px;
  border-bottom: 1px solid var(--app-border);
}
.bars div {
  height: 100%;
  flex: 1;
  display: flex;
  align-items: end;
  justify-content: center;
}
.bars i {
  display: block;
  width: 100%;
  max-width: 32px;
  border-radius: 5px 5px 0 0;
  background: #eb695a;
}
.history div {
  padding: 10px 0;
  border-bottom: 1px solid var(--app-border);
  font-size: 13px;
}
@media (max-width: 760px) {
  .tomato-panel {
    display: block;
    overflow: auto;
  }
  .controls,
  .report {
    padding: 14px;
  }
  .controls {
    border: none;
  }
  .clock {
    font-size: 36px;
  }
}
</style>
