<script setup lang="ts">
import { computed, ref } from 'vue'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import type { LayoutSize } from '../../types/itab'
import { useTodoEngine, matches } from './composables/useTodoEngine'
import TodoManager from './components/TodoManager.vue'
const props = defineProps<{ layoutSize: LayoutSize; widgetId?: string; preview?: boolean }>()
const engine = useTodoEngine(props.widgetId, props.preview)
const { pending, doneToday, today, now, save, toggle } = engine
const open = ref(false)
const draft = ref('')
const large = computed(() => ['2x2', '2x4'].includes(props.layoutSize))
const visible = computed(() =>
  props.layoutSize === '2x2'
    ? [...pending.value]
        .sort(
          (a, b) => Number(matches(b, 'today', now.value)) - Number(matches(a, 'today', now.value)),
        )
        .slice(0, 3)
    : pending.value,
)
function add() {
  if (save(draft.value)) draft.value = ''
}
function show() {
  if (!props.preview) open.value = true
}
</script>
<template>
  <WidgetShell :layout-size="layoutSize" title="待办事项" @click="show" @dblclick="show">
    <article
      class="todo-widget"
      :class="`todo-${layoutSize}`"
      :tabindex="preview ? -1 : 0"
      aria-label="打开待办事项"
      @keydown.enter.self.prevent="show"
      @keydown.space.self.prevent="show"
    >
      <template v-if="!large">
        <strong class="todo-count">{{ pending.length }}</strong>
        <span v-if="layoutSize === '1x2'" class="first">{{ pending[0]?.text || '添加任务' }}</span>
        <span v-else>待办</span>
        <template v-if="layoutSize === '2x1'"
          ><progress :value="doneToday" :max="today.length || 1" aria-label="今日进度" /><small
            >今日<br />{{ doneToday }} / {{ today.length }}</small
          ></template
        >
      </template>
      <template v-else>
        <header>
          <strong>待办 · {{ pending.length }}</strong
          ><small>今日 {{ doneToday }}/{{ today.length }}</small>
        </header>
        <progress :value="doneToday" :max="today.length || 1" aria-label="今日进度" />
        <div class="rows" @wheel.stop>
          <div v-for="task in visible" :key="task.id" class="row">
            <button
              class="widget-action"
              :class="task.priority"
              :aria-label="`完成 ${task.text}`"
              @click.stop="toggle(task.id)"
            ></button>
            <span :title="task.text">{{ task.text }}</span
            ><small v-if="matches(task, 'late', now)" class="late">逾期</small>
          </div>
          <small v-if="!visible.length">{{
            engine.tasks.value.length ? '已全部完成' : '写下第一件事'
          }}</small>
        </div>
        <form class="widget-action" @submit.prevent="add">
          <input
            v-model="draft"
            placeholder="快速添加"
            aria-label="快速添加任务"
            @keydown.stop
          /><button aria-label="添加任务" :disabled="!draft.trim()">＋</button>
        </form>
      </template>
    </article>
    <TodoManager v-if="open" v-model="open" :engine="engine" />
  </WidgetShell>
</template>
<style scoped>
.widget-shell .todo-widget {
  background: var(--app-surface-strong);
  color: var(--app-text-primary);
  padding: 12px 14px;
  gap: 6px;
  justify-content: center;
  font-size: 13px;
  line-height: 1.35;
  container-type: size;
}
.todo-widget strong {
  font-weight: 700;
}
.todo-widget small {
  font-size: 11px;
  color: var(--app-text-secondary);
}
.todo-widget :is(header, form, .row) {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.todo-widget header {
  justify-content: space-between;
  white-space: nowrap;
}
.todo-widget progress {
  display: block;
  width: 100%;
  height: 5px;
  accent-color: #14b88c;
  flex-shrink: 0;
  border: none;
  border-radius: 10px;
  overflow: hidden;
}
.todo-widget progress::-webkit-progress-bar {
  background: var(--app-surface-soft);
}
.todo-widget progress::-webkit-progress-value {
  background: #14b88c;
  border-radius: 10px;
}
.rows {
  flex: 1;
  min-height: 0;
  overflow: auto;
  scrollbar-width: thin;
  align-content: safe center;
}
.row {
  padding: 4px 0;
}
.row span,
.first {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.row .late {
  color: #f47465;
  margin-left: auto;
  flex: none;
}
.row button {
  border: 2px solid currentColor;
  border-radius: 50%;
  width: 16px;
  height: 16px;
  flex: none;
  background: none;
  padding: 0;
  cursor: pointer;
}
.row button:hover {
  background: currentColor;
}
.high {
  color: #f47171;
}
.medium {
  color: #e3a130;
}
.low {
  color: #14b88c;
}
form {
  background: var(--app-surface-soft);
  border-radius: 10px;
  padding: 3px 7px;
}
form input {
  width: 0;
  min-width: 0;
  flex: 1;
  outline: none;
  background: none;
  border: none;
  font: inherit;
  color: inherit;
}
form:focus-within {
  outline: 2px solid var(--app-focus-ring);
}
form button {
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
  font-size: 17px;
  line-height: 20px;
  padding: 0;
}
.widget-shell :is(.todo-1x1, .todo-2x1, .todo-1x2) {
  align-items: center;
  text-align: center;
  padding: 6px;
  gap: 3px;
}
.widget-shell .todo-1x2 {
  flex-direction: row;
  gap: 12px;
  padding-inline: 14px;
  justify-content: flex-start;
}
.todo-count {
  font-size: clamp(18px, 43cqh, 32px);
  color: #14b88c;
  line-height: 1;
}
.todo-2x1 progress {
  margin: 8px 0;
  width: 74%;
}
@container (height < 48px) {
  .todo-count + span:not(.first) {
    display: none;
  }
}
@container (width < 125px) {
  header small {
    display: none;
  }
}
</style>
