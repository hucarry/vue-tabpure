<script setup lang="ts">
import { computed, ref, nextTick } from 'vue'
import WidgetDialog from '../../../components/itab/WidgetDialog.vue'
import {
  localInput,
  matches,
  filters,
  type TodoFilter,
  type TodoEngine,
} from '../composables/useTodoEngine'
import { priorityLabels, type Priority, type TodoItem } from '../types'
const show = defineModel<boolean>({ required: true })
const props = defineProps<{ engine: TodoEngine }>()
const { tasks, now, save, move, toggle, remove, removed, undo, status, flush } = props.engine
const query = ref('')
const filter = ref<TodoFilter>('all')
const editing = ref('')
const text = ref('')
const priority = ref<Priority>('medium')
const due = ref('')
const field = ref<HTMLInputElement>()
const dragged = ref('')
const over = ref('')
const visible = computed(() =>
  tasks.value.filter(
    (t) =>
      matches(t, filter.value, now.value) &&
      t.text.toLowerCase().includes(query.value.trim().toLowerCase()),
  ),
)
const completed = computed(() => tasks.value.filter((t) => t.completed).length)
function edit(item?: TodoItem) {
  editing.value = item?.id ?? ''
  text.value = item?.text ?? ''
  priority.value = item?.priority ?? 'medium'
  due.value = localInput(item?.dueAt)
  void nextTick(() => field.value?.focus())
}
function submit() {
  if (
    save(
      text.value,
      priority.value,
      due.value ? new Date(due.value).getTime() : undefined,
      editing.value,
    )
  ) {
    if (!editing.value) {
      filter.value = 'all'
      query.value = ''
    }
    edit()
  }
}
function startDrag(event: DragEvent, id: string) {
  dragged.value = id
  event.dataTransfer?.setData('text/plain', id)
}
function drop(id: string) {
  move(dragged.value, id)
  endDrag()
}
function endDrag() {
  dragged.value = ''
  over.value = ''
}
function discard(id?: string) {
  if (editing.value && (!id || id === editing.value)) edit()
  remove(id)
}
function shift(item: TodoItem, delta: number) {
  const target = visible.value[visible.value.indexOf(item) + delta]
  if (target) move(item.id, target.id)
}
</script>
<template>
  <WidgetDialog v-model="show" size="lg" title="待办事项" @close="flush">
    <div class="organizer todo-manager">
      <form @submit.prevent="submit">
        <input
          class="task-input"
          ref="field"
          v-model="text"
          placeholder="下一件要做的事"
          aria-label="任务内容"
          required
        />
        <select v-model="priority" aria-label="优先级">
          <option v-for="(label, id) in priorityLabels" :key="id" :value="id">
            {{ label }}优先级
          </option>
        </select>
        <input type="datetime-local" v-model="due" aria-label="截止时间" title="截止时间（可选）" />
        <button class="primary" :disabled="!text.trim()">
          {{ editing ? '保存修改' : '添加' }}
        </button>
        <button v-if="editing" type="button" @click="edit()">取消</button>
      </form>
      <div class="filters">
        <button
          v-for="(label, key) in filters"
          :key="key"
          :aria-pressed="filter === key"
          :title="key === 'soon' ? '未来七天内到期' : label"
          @click="filter = key"
        >
          {{ label }} {{ tasks.filter((t) => matches(t, key, now)).length }}
        </button>
        <input v-model="query" type="search" placeholder="搜索任务" aria-label="搜索任务" />
      </div>
      <div class="task-list">
        <p v-if="!visible.length" class="empty">
          {{ tasks.length ? '当前筛选下没有任务' : '还没有任务，在上方添加第一项吧。' }}
        </p>
        <div
          v-for="(item, i) in visible"
          :key="item.id"
          class="task-row"
          :class="{ over: over === item.id, done: item.completed }"
          @dragover.prevent="over = item.id"
          @drop.prevent="drop(item.id)"
        >
          <span
            class="material-symbols-outlined grip"
            draggable="true"
            title="拖拽排序"
            @dragstart="startDrag($event, item.id)"
            @dragend="endDrag"
            >drag_indicator</span
          >
          <input
            type="checkbox"
            :checked="item.completed"
            :aria-label="`切换完成状态 ${item.text}`"
            @change="toggle(item.id)"
          />
          <button class="task-text" @click="edit(item)">
            <span>{{ item.text }}</span
            ><small :class="item.priority">{{ priorityLabels[item.priority] }}优先级</small
            ><small v-if="item.dueAt !== undefined" :class="{ late: matches(item, 'late', now) }"
              >{{ matches(item, 'late', now) ? '已逾期 · ' : ''
              }}{{ localInput(item.dueAt).replace('T', ' ') }}</small
            >
          </button>
          <div class="actions">
            <button aria-label="上移" :disabled="!i" @click="shift(item, -1)">↑</button
            ><button aria-label="下移" :disabled="i === visible.length - 1" @click="shift(item, 1)">
              ↓</button
            ><button aria-label="编辑任务" @click="edit(item)">
              <span class="material-symbols-outlined">edit</span></button
            ><button aria-label="删除任务" @click="discard(item.id)">
              <span class="material-symbols-outlined">delete_outline</span>
            </button>
          </div>
        </div>
      </div>
      <footer>
        <span role="status">{{ status }}</span
        ><button v-if="status === '保存失败'" @click="flush">重试</button
        ><button v-if="removed.length" @click="undo">撤销删除（{{ removed.length }}）</button
        ><button :disabled="!completed" @click="discard()">清理已完成（{{ completed }}）</button>
      </footer>
    </div>
  </WidgetDialog>
</template>
<style scoped src="../../organizer.css"></style>
<style scoped>
.todo-manager {
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex: 1;
  min-height: 0;
  padding: 20px;
}
form,
.filters,
footer,
.task-row,
.actions {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.task-input,
.filters input {
  flex: 1;
  min-width: 120px;
}
.filters input {
  max-width: 220px;
  margin-left: auto;
}
.task-list {
  flex: 1;
  overflow: auto;
  min-height: min(180px, 28vh);
}
.task-row {
  border-bottom: 1px solid var(--app-border);
  padding: 9px 0;
  flex-wrap: nowrap;
}
.task-row.over {
  box-shadow: inset 0 2px var(--theme-accent);
}
.task-row input {
  accent-color: #10ad83;
  width: 18px;
  height: 18px;
  cursor: pointer;
}
.grip {
  cursor: grab;
  color: var(--app-text-muted);
}
.task-row .task-text {
  flex: 1;
  text-align: left;
  background: none;
  min-width: 0;
  overflow-wrap: anywhere;
}
.task-text span {
  display: block;
}
.done .task-text span {
  text-decoration: line-through;
  opacity: 0.6;
}
.task-text small {
  margin-right: 8px;
  font-size: 11px;
  color: var(--app-text-secondary);
}
.task-text .high,
.task-text .late {
  color: #f16d65;
}
.task-text .low {
  color: #14b88c;
}
.actions {
  gap: 3px;
}
.actions button {
  padding: 5px 7px;
  background: none;
}
.actions span {
  font-size: 18px;
  vertical-align: middle;
}
footer span {
  margin-right: auto;
  font-size: 12px;
  color: var(--app-text-secondary);
}
@media (max-width: 700px) {
  .todo-manager {
    padding: 12px;
    overflow: auto;
  }
  .actions {
    display: grid;
    grid-template-columns: repeat(2, 32px);
  }
  .actions button {
    width: 32px;
    height: 32px;
    padding: 3px;
  }
  .filters input {
    max-width: none;
  }
  .grip {
    display: none;
  }
  .task-row {
    gap: 3px;
  }
}
</style>
