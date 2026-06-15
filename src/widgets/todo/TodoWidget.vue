<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '待办事项'

interface TodoItem {
  id: string
  text: string
  completed: boolean
  priority: 'high' | 'medium' | 'low'
  createdAt: number
}

const defaultTodos: TodoItem[] = [
  {
    id: '1',
    text: '完成 Vue 3 项目重构',
    completed: false,
    priority: 'high',
    createdAt: Date.now() - 3600000,
  },
  {
    id: '2',
    text: '准备明天的周会 PPT',
    completed: false,
    priority: 'medium',
    createdAt: Date.now() - 1800000,
  },
  {
    id: '3',
    text: '给阳台的花浇水',
    completed: true,
    priority: 'low',
    createdAt: Date.now() - 7200000,
  },
  { id: '4', text: '买两瓶牛奶', completed: false, priority: 'low', createdAt: Date.now() },
]

const storageKey = 'itab-todo-list'
const todos = ref<TodoItem[]>(
  (() => {
    try {
      const raw = localStorage.getItem(storageKey)
      return raw ? JSON.parse(raw) : defaultTodos
    } catch {
      return defaultTodos
    }
  })(),
)

function saveTodos() {
  localStorage.setItem(storageKey, JSON.stringify(todos.value))
}

const pendingTodos = computed(() => todos.value.filter((t) => !t.completed))
const completedTodos = computed(() => todos.value.filter((t) => t.completed))

const totalPending = computed(() => pendingTodos.value.length)

// Add & Toggle Todo
const newTodoText = ref('')
const newPriority = ref<'high' | 'medium' | 'low'>('medium')

function addTodo() {
  if (!newTodoText.value.trim()) return
  const item: TodoItem = {
    id: `todo_${Date.now()}`,
    text: newTodoText.value.trim(),
    completed: false,
    priority: newPriority.value,
    createdAt: Date.now(),
  }
  todos.value.unshift(item)
  newTodoText.value = ''
  saveTodos()
}

function toggleTodo(id: string) {
  todos.value = todos.value.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
  saveTodos()
}

function deleteTodo(id: string) {
  todos.value = todos.value.filter((t) => t.id !== id)
  saveTodos()
}

function clearCompleted() {
  todos.value = todos.value.filter((t) => !t.completed)
  saveTodos()
}

// 解决拖拽冲突的 pointer 监控逻辑
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)
const dragClickThreshold = 6
const showDetail = ref(false)

function handlePointerDown(event: PointerEvent) {
  if (event.button !== 0) return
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

  const target = event.target as HTMLElement
  if (target.closest('button') || target.closest('input') || target.closest('select')) {
    return
  }

  showDetail.value = true
}
</script>

<template>
  <div class="todo-widget-shell" :class="`todo-widget-shell-${layoutSize}`">
    <article
      class="todo-widget"
      :class="[`todo-widget-${layoutSize}`]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <!-- 1x1 极小尺寸 -->
      <div v-if="layoutSize === '1x1'" class="todo-tile-1x1">
        <span class="todo-count">{{ totalPending }}</span>
        <span class="todo-unit">待办事项</span>
      </div>

      <!-- 1x2 扁长尺寸 -->
      <div v-else-if="layoutSize === '1x2'" class="todo-tile-1x2">
        <div v-if="pendingTodos.length > 0" class="todo-row-1x2">
          <button class="checkbox-btn" @click.stop="toggleTodo(pendingTodos[0]!.id)">
            <span class="material-symbols-outlined">radio_button_unchecked</span>
          </button>
          <span class="todo-text-1x2" :class="pendingTodos[0]!.priority">{{
            pendingTodos[0]!.text
          }}</span>
        </div>
        <div v-else class="todo-empty-1x2">🎉 今日事已毕！</div>
      </div>

      <!-- 2x1 窄高尺寸 -->
      <div v-else-if="layoutSize === '2x1'" class="todo-tile-2x1">
        <div class="todo-header-mini">
          <span>待办 ({{ totalPending }})</span>
        </div>
        <div class="todo-list-mini">
          <div
            v-for="item in pendingTodos.slice(0, 3)"
            :key="item.id"
            class="todo-item-mini"
            @click.stop="toggleTodo(item.id)"
          >
            <span class="priority-dot" :class="item.priority"></span>
            <span class="text-mini">{{ item.text }}</span>
          </div>
          <div v-if="pendingTodos.length === 0" class="todo-empty-mini">全完成了！</div>
        </div>
      </div>

      <!-- 2x2 标准网格 -->
      <div v-else-if="layoutSize === '2x2'" class="todo-tile-2x2">
        <header class="tile-header">
          <span class="title-text">我的待办 ({{ totalPending }})</span>
          <button class="add-trigger-btn" @click.stop="showDetail = true">
            <span class="material-symbols-outlined">add</span>
          </button>
        </header>

        <div class="todo-list-std">
          <div v-for="item in pendingTodos.slice(0, 4)" :key="item.id" class="todo-row-std">
            <button class="checkbox-btn" @click.stop="toggleTodo(item.id)">
              <span class="material-symbols-outlined">radio_button_unchecked</span>
            </button>
            <span class="todo-text-std" :class="item.priority">{{ item.text }}</span>
          </div>
          <div v-if="pendingTodos.length === 0" class="todo-empty-std">
            🌟 暂无待办，享受当下吧！
          </div>
        </div>
      </div>

      <!-- 2x4 宽磁贴尺寸 -->
      <div v-else-if="layoutSize === '2x4'" class="todo-tile-2x4">
        <!-- 左侧：添加与待办列表 -->
        <div class="tile-left">
          <div class="add-row">
            <input
              v-model="newTodoText"
              type="text"
              placeholder="添加新任务..."
              class="todo-input-inline"
              @keydown.enter.stop="addTodo"
            />
            <select v-model="newPriority" class="priority-select-inline" @click.stop>
              <option value="high">高</option>
              <option value="medium">中</option>
              <option value="low">低</option>
            </select>
            <button class="add-btn-inline" @click.stop="addTodo">添加</button>
          </div>
          <div class="todo-list-large">
            <div v-for="item in pendingTodos.slice(0, 4)" :key="item.id" class="todo-row-large">
              <button class="checkbox-btn" @click.stop="toggleTodo(item.id)">
                <span class="material-symbols-outlined">radio_button_unchecked</span>
              </button>
              <span class="todo-text-large" :class="item.priority">{{ item.text }}</span>
              <button class="del-row-btn" @click.stop="deleteTodo(item.id)">
                <span class="material-symbols-outlined">delete</span>
              </button>
            </div>
            <div v-if="pendingTodos.length === 0" class="todo-empty-large">一切已就绪！</div>
          </div>
        </div>
        <!-- 右侧：统计与归档 -->
        <div class="tile-right">
          <span class="right-header">任务简报</span>
          <div class="stats-box">
            <div class="stat-item">
              <span class="num">{{ pendingTodos.length }}</span>
              <span class="lbl">未完成</span>
            </div>
            <div class="stat-item">
              <span class="num">{{ completedTodos.length }}</span>
              <span class="lbl">已完成</span>
            </div>
          </div>
          <button v-if="completedTodos.length > 0" class="archive-btn" @click.stop="clearCompleted">
            <span class="material-symbols-outlined">archive</span>
            <span>归档已完成</span>
          </button>
        </div>
      </div>
    </article>

    <span class="todo-widget-label">{{ title }}</span>

    <!-- 待办分类管理大面板 (Teleport) -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="showDetail" class="todo-modal-overlay" @click.self="showDetail = false">
          <div class="todo-modal-container">
            <button class="close-btn" @click="showDetail = false">
              <span class="material-symbols-outlined">close</span>
            </button>

            <h2>待办事项管理</h2>

            <!-- 新增面板 -->
            <div class="modal-add-form">
              <input
                v-model="newTodoText"
                type="text"
                placeholder="输入待办..."
                class="text-input"
                @keydown.enter="addTodo"
              />
              <select v-model="newPriority" class="select-input">
                <option value="high">高优先级</option>
                <option value="medium">中优先级</option>
                <option value="low">低优先级</option>
              </select>
              <button class="modal-add-submit" @click="addTodo">添加</button>
            </div>

            <!-- 任务列表容器 -->
            <div class="modal-list-wrapper">
              <div class="list-section">
                <h3>未完成 ({{ pendingTodos.length }})</h3>
                <div class="list-items">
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
                  <div v-if="completedTodos.length === 0" class="empty-list-lbl">
                    暂无已完成的历史记录。
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.todo-widget-shell {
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

.todo-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  background: rgba(30, 41, 59, 0.75);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: var(--widget-radius-2x2, 32px);
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  color: #f8fafc;
  user-select: none;
  cursor: pointer;
}
.todo-widget:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.55);
}

.todo-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
}
.todo-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
}
.todo-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
}
.todo-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.todo-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}

.todo-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.todo-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.todo-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.todo-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.todo-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

/* Priority Colors */
.high {
  border-left: 3px solid #ef4444;
  padding-left: 6px;
}
.medium {
  border-left: 3px solid #f59e0b;
  padding-left: 6px;
}
.low {
  border-left: 3px solid #10b981;
  padding-left: 6px;
}

/* 1x1 Style */
.todo-tile-1x1 {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
}
.todo-count {
  font-size: 26px;
  font-weight: 800;
  color: #3b82f6;
  line-height: 1.1;
}
.todo-unit {
  font-size: 10px;
  color: #94a3b8;
}

/* 1x2 Style */
.todo-tile-1x2 {
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 14px;
}
.todo-row-1x2 {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.checkbox-btn {
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 0;
}
.checkbox-btn:hover {
  color: #f8fafc;
}
.checkbox-btn .material-symbols-outlined {
  font-size: 18px;
}
.todo-text-1x2 {
  font-size: 13px;
  color: #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-grow: 1;
}
.todo-empty-1x2 {
  width: 100%;
  text-align: center;
  font-size: 12px;
  color: #64748b;
}

/* 2x1 Style */
.todo-tile-2x1 {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 12px 8px;
}
.todo-header-mini {
  font-size: 11px;
  font-weight: bold;
  color: #64748b;
  margin-bottom: 8px;
}
.todo-list-mini {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow: hidden;
}
.todo-item-mini {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}
.priority-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}
.priority-dot.high {
  background: #ef4444;
  border-left: 0;
  padding-left: 0;
}
.priority-dot.medium {
  background: #f59e0b;
  border-left: 0;
  padding-left: 0;
}
.priority-dot.low {
  background: #10b981;
  border-left: 0;
  padding-left: 0;
}
.text-mini {
  font-size: 11px;
  color: #cbd5e1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.todo-empty-mini {
  font-size: 11px;
  color: #475569;
  text-align: center;
  margin-top: 20px;
}

/* 2x2 Style */
.todo-tile-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 14px;
}
.tile-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.title-text {
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
}
.add-trigger-btn {
  background: none;
  border: none;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 2px;
}
.add-trigger-btn:hover {
  color: #f8fafc;
}
.add-trigger-btn .material-symbols-outlined {
  font-size: 18px;
}
.todo-list-std {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-grow: 1;
  overflow: hidden;
}
.todo-row-std {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 0;
}
.todo-text-std {
  font-size: 12px;
  color: #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-grow: 1;
}
.todo-empty-std {
  text-align: center;
  font-size: 12px;
  color: #475569;
  margin-top: 30px;
}

/* 2x4 Style */
.todo-tile-2x4 {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  height: 100%;
  padding: 16px;
  gap: 16px;
}
.tile-left {
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding-right: 16px;
}
.add-row {
  display: flex;
  gap: 6px;
  margin-bottom: 10px;
}
.todo-input-inline {
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: #f8fafc;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  flex-grow: 1;
}
.priority-select-inline {
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: #f8fafc;
  padding: 0 4px;
  border-radius: 6px;
  font-size: 12px;
}
.add-btn-inline {
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: bold;
  cursor: pointer;
}
.todo-list-large {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow: hidden;
}
.todo-row-large {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.03);
}
.todo-row-large:last-child {
  border-bottom: none;
}
.todo-text-large {
  font-size: 12px;
  color: #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-grow: 1;
}
.del-row-btn {
  background: none;
  border: none;
  color: #ef4444;
  cursor: pointer;
  opacity: 0.5;
  display: flex;
  align-items: center;
}
.del-row-btn:hover {
  opacity: 1;
}
.del-row-btn .material-symbols-outlined {
  font-size: 16px;
}
.todo-empty-large {
  text-align: center;
  font-size: 12px;
  color: #475569;
  margin-top: 20px;
}

.tile-right {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.right-header {
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
}
.stats-box {
  display: flex;
  gap: 12px;
  margin: 12px 0;
}
.stat-item {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 8px;
  padding: 8px;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.stat-item .num {
  font-size: 18px;
  font-weight: bold;
}
.stat-item .lbl {
  font-size: 9px;
  color: #64748b;
  margin-top: 2px;
}
.archive-btn {
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.2);
  color: #60a5fa;
  border-radius: 8px;
  padding: 6px;
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  cursor: pointer;
  transition: all 0.2s;
}
.archive-btn:hover {
  background: rgba(59, 130, 246, 0.18);
}
.archive-btn .material-symbols-outlined {
  font-size: 14px;
}

/* Modal Styling */
.todo-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.85);
  backdrop-filter: blur(12px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}
.todo-modal-container {
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 24px;
  width: 500px;
  max-width: 90vw;
  padding: 24px;
  position: relative;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
  color: #f1f5f9;
}
.todo-modal-container h2 {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 18px;
}
.close-btn {
  position: absolute;
  top: 18px;
  right: 18px;
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
}
.close-btn:hover {
  color: #f8fafc;
}

.modal-add-form {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  background: rgba(255, 255, 255, 0.03);
  padding: 10px;
  border-radius: 12px;
}
.modal-add-form .text-input {
  flex-grow: 1;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
}
.modal-add-form .select-input {
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  padding: 8px;
  border-radius: 8px;
  font-size: 13px;
}
.modal-add-submit {
  background: #2563eb;
  border: none;
  color: white;
  padding: 8px 16px;
  border-radius: 8px;
  font-weight: bold;
  font-size: 13px;
  cursor: pointer;
}
.modal-add-submit:hover {
  background: #1d4ed8;
}

.modal-list-wrapper {
  max-height: 280px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-right: 4px;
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

.todo-widget-label {
  display: block;
  width: 100%;
  text-align: center;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.75);
  margin-top: 6px;
}

/* Transitions */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
