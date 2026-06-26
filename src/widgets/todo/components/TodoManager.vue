<script setup lang="ts">
import { ref, computed } from 'vue'
import WidgetPanel from '../../../components/itab/WidgetPanel.vue'
import { createUniqueId } from '../../../utils/id'

interface TodoItem {
  id: string
  text: string
  completed: boolean
  priority: 'high' | 'medium' | 'low'
  createdAt: number
}

// v-models
const show = defineModel<boolean>('show', { default: false })
const todos = defineModel<TodoItem[]>('todos', { required: true })

// Local state
const newTodoText = ref('')
const newPriority = ref<'high' | 'medium' | 'low'>('medium')

const pendingTodos = computed(() => todos.value.filter((t) => !t.completed))
const completedTodos = computed(() => todos.value.filter((t) => t.completed))

function addTodo() {
  if (!newTodoText.value.trim()) return
  const item: TodoItem = {
    id: createUniqueId('todo'),
    text: newTodoText.value.trim(),
    completed: false,
    priority: newPriority.value,
    createdAt: Date.now(),
  }
  todos.value.unshift(item)
  newTodoText.value = ''
}

function toggleTodo(id: string) {
  todos.value = todos.value.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
}

function deleteTodo(id: string) {
  todos.value = todos.value.filter((t) => t.id !== id)
}

function clearCompleted() {
  todos.value = todos.value.filter((t) => !t.completed)
}
</script>

<template>
  <WidgetPanel
    v-model:show="show"
    title="待办事项管理"
    type="vertical"
  >
    <div style="padding: 24px">
      <!-- 新增面板 -->
      <div class="modal-add-form">
        <input
          v-model="newTodoText"
          type="text"
          placeholder="输入待办..."
          class="widget-input-rect flex-grow"
          @keydown.enter="addTodo"
        />
        <select v-model="newPriority" class="widget-select">
          <option value="high">高优先级</option>
          <option value="medium">中优先级</option>
          <option value="low">低优先级</option>
        </select>
        <button class="widget-btn-primary" @click="addTodo">添加</button>
      </div>

      <!-- 任务列表容器 -->
      <div class="modal-list-wrapper">
        <div class="list-section">
          <h3>未完成 ({{ pendingTodos.length }})</h3>
          <div class="list-items">
            <TransitionGroup name="widget-list">
              <div v-for="item in pendingTodos" :key="item.id" class="modal-todo-row">
                <div class="left-parts">
                  <button class="check-circle" @click="toggleTodo(item.id)">
                    <span class="material-symbols-outlined">radio_button_unchecked</span>
                  </button>
                  <span class="todo-label" :class="item.priority">{{ item.text }}</span>
                </div>
                <button class="del-btn" @click="deleteTodo(item.id)">
                  <span class="material-symbols-outlined">delete</span>
                </button>
              </div>
            </TransitionGroup>
            <div v-if="pendingTodos.length === 0" class="empty-list-lbl">
              暂无未完成的待办任务。
            </div>
          </div>
        </div>

        <div class="list-section">
          <div class="section-title-row">
            <h3>已完成 ({{ completedTodos.length }})</h3>
            <button
              v-if="completedTodos.length > 0"
              class="clear-all-link"
              @click="clearCompleted"
            >
              清空已完成
            </button>
          </div>
          <div class="list-items">
            <TransitionGroup name="widget-list">
              <div
                v-for="item in completedTodos"
                :key="item.id"
                class="modal-todo-row completed"
              >
                <div class="left-parts">
                  <button class="check-circle done" @click="toggleTodo(item.id)">
                    <span class="material-symbols-outlined">check_circle</span>
                  </button>
                  <span class="todo-label line-through">{{ item.text }}</span>
                </div>
                <button class="del-btn" @click="deleteTodo(item.id)">
                  <span class="material-symbols-outlined">delete</span>
                </button>
              </div>
            </TransitionGroup>
            <div v-if="completedTodos.length === 0" class="empty-list-lbl">
              暂无已完成的历史记录。
            </div>
          </div>
        </div>
      </div>
    </div>
  </WidgetPanel>
</template>

<style scoped>
/* Modal Styling */
.modal-add-form {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  background: rgba(255, 255, 255, 0.03);
  padding: 10px;
  border-radius: 12px;
}

.modal-list-wrapper {
  max-height: 340px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-right: 4px;
}

.modal-list-wrapper::-webkit-scrollbar {
  width: 4px;
}
.modal-list-wrapper::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 99px;
}

.list-section h3 {
  font-size: 13px;
  color: #94a3b8;
  margin-bottom: 8px;
}
.section-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.clear-all-link {
  background: none;
  border: none;
  color: #ef4444;
  font-size: 11px;
  cursor: pointer;
  padding: 0;
}
.clear-all-link:hover {
  text-decoration: underline;
}
.list-items {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.modal-todo-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.04);
  padding: 8px 12px;
  border-radius: 10px;
}
.modal-todo-row.completed {
  opacity: 0.6;
}
.left-parts {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow: hidden;
}
.check-circle {
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 0;
}
.check-circle.done {
  color: #10b981;
}
.check-circle .material-symbols-outlined {
  font-size: 18px;
}
.todo-label {
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.todo-label.line-through {
  text-decoration: line-through;
  color: #64748b;
  border-left: 0;
  padding-left: 0;
}

/* Priority indicators in manager list */
.todo-label.high {
  border-left: 3px solid #ef4444;
  padding-left: 6px;
}
.todo-label.medium {
  border-left: 3px solid #f59e0b;
  padding-left: 6px;
}
.todo-label.low {
  border-left: 3px solid #10b981;
  padding-left: 6px;
}

.del-btn {
  background: none;
  border: none;
  color: #ef4444;
  cursor: pointer;
  display: flex;
  align-items: center;
}
.del-btn:hover {
  color: #f87171;
}
.empty-list-lbl {
  font-size: 12px;
  color: #475569;
  text-align: center;
  padding: 10px 0;
}
</style>
