<script setup lang="ts">
import { ref, computed } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '剪贴板'

interface ClipboardItem {
  id: string
  text: string
  label?: string
  createdAt: number
}

const defaultItems: ClipboardItem[] = [
  { id: '1', text: 'https://github.com', label: 'GitHub 官网', createdAt: Date.now() - 3600000 },
  { id: '2', text: 'developer@example.com', label: '常用邮箱', createdAt: Date.now() - 1800000 },
  { id: '3', text: 'npm run dev', label: '前端启动命令', createdAt: Date.now() - 7200000 },
  { id: '4', text: 'Vue 3 + TypeScript', label: '项目技术栈', createdAt: Date.now() },
]

const storageKey = 'itab-clipboard-items'
const items = ref<ClipboardItem[]>(
  (() => {
    try {
      const raw = localStorage.getItem(storageKey)
      return raw ? JSON.parse(raw) : defaultItems
    } catch {
      return defaultItems
    }
  })(),
)

function saveItems() {
  localStorage.setItem(storageKey, JSON.stringify(items.value))
}

// Search and Filter (for 2x4 and modal)
const searchQuery = ref('')
const filteredItems = computed(() => {
  if (!searchQuery.value.trim()) return items.value
  const query = searchQuery.value.toLowerCase()
  return items.value.filter(
    (item) =>
      item.text.toLowerCase().includes(query) ||
      (item.label && item.label.toLowerCase().includes(query)),
  )
})

// Add New Snippet
const newItemText = ref('')
const newItemLabel = ref('')

function addItem() {
  if (!newItemText.value.trim()) return
  const item: ClipboardItem = {
    id: `clip_${Date.now()}`,
    text: newItemText.value.trim(),
    label: newItemLabel.value.trim() || undefined,
    createdAt: Date.now(),
  }
  items.value.unshift(item)
  newItemText.value = ''
  newItemLabel.value = ''
  saveItems()
  triggerToast('添加成功')
}

// Delete Snippet
function deleteItem(id: string) {
  items.value = items.value.filter((item) => item.id !== id)
  saveItems()
  triggerToast('已删除')
}

// Clear all items
function clearAll() {
  if (confirm('确认清空所有剪贴板记录吗？')) {
    items.value = []
    saveItems()
    triggerToast('已全部清空')
  }
}

// Toast status notifications
const toastMessage = ref('')
const showToast = ref(false)
let toastTimeoutId: number | null = null

function triggerToast(message: string) {
  toastMessage.value = message
  showToast.value = true
  if (toastTimeoutId) clearTimeout(toastTimeoutId)
  toastTimeoutId = window.setTimeout(() => {
    showToast.value = false
  }, 1500)
}

// One-click copy with dynamic visual feedback per item
const copiedItemId = ref<string | null>(null)
let copiedTimeoutId: number | null = null

async function copyText(text: string, id?: string) {
  try {
    await navigator.clipboard.writeText(text)
    triggerToast('复制成功')
    if (id) {
      copiedItemId.value = id
      if (copiedTimeoutId) clearTimeout(copiedTimeoutId)
      copiedTimeoutId = window.setTimeout(() => {
        copiedItemId.value = null
      }, 1000)
    }
  } catch (err) {
    // Fallback copy using legacy document.execCommand
    const textArea = document.createElement('textarea')
    textArea.value = text
    textArea.style.position = 'fixed'
    textArea.style.left = '-9999px'
    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()
    try {
      document.execCommand('copy')
      triggerToast('复制成功')
      if (id) {
        copiedItemId.value = id
        if (copiedTimeoutId) clearTimeout(copiedTimeoutId)
        copiedTimeoutId = window.setTimeout(() => {
          copiedItemId.value = null
        }, 1000)
      }
    } catch (e) {
      triggerToast('复制失败')
    }
    document.body.removeChild(textArea)
  }
}

// Pointer Drag & Click Safety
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
  if (
    target.closest('button') ||
    target.closest('input') ||
    target.closest('select') ||
    target.closest('.interactive-item')
  ) {
    return
  }

  showDetail.value = true
}
</script>

<template>
  <div class="clipboard-widget-shell" :class="`clipboard-widget-shell-${layoutSize}`">
    <article
      class="clipboard-widget"
      :class="[`clipboard-widget-${layoutSize}`]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <!-- Toast Alert Overlay inside Widget -->
      <Transition name="toast-fade">
        <div v-if="showToast" class="widget-toast">
          {{ toastMessage }}
        </div>
      </Transition>

      <!-- 1x1: 极小尺寸 -->
      <div
        v-if="layoutSize === '1x1'"
        class="clip-tile-1x1 interactive-item"
        @click.stop="
          items.length ? copyText(items[0]?.text || '', items[0]?.id) : (showDetail = true)
        "
      >
        <span class="material-symbols-outlined clip-icon">content_paste</span>
        <span class="clip-count">{{ items.length }} 个项目</span>
      </div>

      <!-- 1x2: 扁平尺寸 -->
      <div v-else-if="layoutSize === '1x2'" class="clip-tile-1x2">
        <div
          v-if="items.length > 0"
          class="clip-row-1x2 interactive-item"
          @click.stop="copyText(items[0]?.text || '', items[0]?.id)"
        >
          <span
            class="material-symbols-outlined row-icon"
            :class="{ 'copied-success': copiedItemId === items[0]?.id }"
          >
            {{ copiedItemId === items[0]?.id ? 'check_circle' : 'content_paste' }}
          </span>
          <span class="clip-text-1x2" :title="items[0]?.text">
            {{ items[0]?.label || items[0]?.text }}
          </span>
        </div>
        <div v-else class="clip-empty-1x2">暂无数据</div>
        <button class="add-btn-mini" @click.stop="showDetail = true">
          <span class="material-symbols-outlined">add</span>
        </button>
      </div>

      <!-- 2x1: 高长尺寸 -->
      <div v-else-if="layoutSize === '2x1'" class="clip-tile-2x1">
        <header class="tile-header-mini">
          <span>常用剪贴 ({{ items.length }})</span>
        </header>
        <div class="clip-list-mini">
          <div
            v-for="item in items.slice(0, 3)"
            :key="item.id"
            class="clip-item-mini interactive-item"
            @click.stop="copyText(item.text, item.id)"
          >
            <span
              class="material-symbols-outlined mini-icon"
              :class="{ 'copied-success': copiedItemId === item.id }"
            >
              {{ copiedItemId === item.id ? 'check' : 'content_paste' }}
            </span>
            <span class="text-mini">{{ item.label || item.text }}</span>
          </div>
          <div v-if="items.length === 0" class="clip-empty-mini">暂无记录</div>
        </div>
      </div>

      <!-- 2x2: 标准网格 -->
      <div v-else-if="layoutSize === '2x2'" class="clip-tile-2x2">
        <header class="tile-header">
          <span class="title-text">快捷剪贴板 ({{ items.length }})</span>
          <button class="add-trigger-btn" @click.stop="showDetail = true">
            <span class="material-symbols-outlined">add</span>
          </button>
        </header>

        <!-- Inline Add Form -->
        <div class="inline-add-row">
          <input
            v-model="newItemText"
            type="text"
            placeholder="输入并回车保存快捷短语..."
            class="inline-input"
            @keydown.enter.stop="addItem"
          />
          <button class="inline-add-btn" @click.stop="addItem">
            <span class="material-symbols-outlined">send</span>
          </button>
        </div>

        <div class="clip-list-std">
          <div
            v-for="item in items.slice(0, 4)"
            :key="item.id"
            class="clip-row-std interactive-item"
            @click.stop="copyText(item.text, item.id)"
          >
            <span
              class="material-symbols-outlined list-icon"
              :class="{ 'copied-success': copiedItemId === item.id }"
            >
              {{ copiedItemId === item.id ? 'check_circle' : 'content_paste' }}
            </span>
            <div class="std-content">
              <span class="std-label" v-if="item.label">{{ item.label }}</span>
              <span class="std-text" :class="{ 'no-label': !item.label }">{{ item.text }}</span>
            </div>
          </div>
          <div v-if="items.length === 0" class="clip-empty-std">无常用记录，点击 + 添加</div>
        </div>
      </div>

      <!-- 2x4: 宽磁贴尺寸 -->
      <div v-else-if="layoutSize === '2x4'" class="clip-tile-2x4">
        <!-- Left Column: List & Search -->
        <div class="tile-left">
          <div class="search-row">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="搜索快捷短语..."
              class="search-input"
              @click.stop
            />
            <span class="material-symbols-outlined search-icon">search</span>
          </div>
          <div class="clip-list-large">
            <div
              v-for="item in filteredItems.slice(0, 5)"
              :key="item.id"
              class="clip-row-large interactive-item"
              @click.stop="copyText(item.text, item.id)"
            >
              <span
                class="material-symbols-outlined list-icon"
                :class="{ 'copied-success': copiedItemId === item.id }"
              >
                {{ copiedItemId === item.id ? 'check_circle' : 'content_paste' }}
              </span>
              <div class="large-content">
                <span class="large-label" v-if="item.label">{{ item.label }}</span>
                <span class="large-text" :class="{ 'no-label': !item.label }">{{ item.text }}</span>
              </div>
              <button class="del-row-btn" @click.stop="deleteItem(item.id)">
                <span class="material-symbols-outlined">delete</span>
              </button>
            </div>
            <div v-if="filteredItems.length === 0" class="clip-empty-large">未找到相关短语</div>
          </div>
        </div>
        <!-- Right Column: Add Panel & Stats -->
        <div class="tile-right">
          <span class="right-header">快捷添加</span>
          <div class="add-form-inline">
            <input
              v-model="newItemLabel"
              type="text"
              placeholder="别名/标签 (可选)..."
              class="right-input"
              @click.stop
            />
            <input
              v-model="newItemText"
              type="text"
              placeholder="复制的内容..."
              class="right-input"
              @click.stop
              @keydown.enter.stop="addItem"
            />
            <button class="add-btn-inline" @click.stop="addItem">保存到剪贴板</button>
          </div>
          <div class="stats-footer">
            <span class="stats-count">共 {{ items.length }} 条记录</span>
            <button v-if="items.length > 0" class="clear-btn-inline" @click.stop="clearAll">
              <span class="material-symbols-outlined">delete_sweep</span>
              <span>清空</span>
            </button>
          </div>
        </div>
      </div>
    </article>

    <span class="clipboard-widget-label">{{ title }}</span>

    <!-- Detail Management Overlay Panel -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="showDetail" class="clip-modal-overlay" @click.self="showDetail = false">
          <div class="clip-modal-container">
            <button class="close-btn" @click="showDetail = false">
              <span class="material-symbols-outlined">close</span>
            </button>

            <h2>剪贴板短语管理</h2>

            <!-- Add Panel -->
            <div class="modal-add-form">
              <input
                v-model="newItemLabel"
                type="text"
                placeholder="快捷标签 (例: 个人邮箱)"
                class="text-input"
              />
              <input
                v-model="newItemText"
                type="text"
                placeholder="剪切板文本内容"
                class="text-input text-content"
                @keydown.enter="addItem"
              />
              <button class="modal-add-submit" @click="addItem">添加</button>
            </div>

            <!-- List Wrapper -->
            <div class="modal-list-wrapper">
              <div class="modal-search-row">
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="在列表中搜索..."
                  class="search-input"
                />
                <span class="material-symbols-outlined search-icon">search</span>
              </div>

              <div class="list-section">
                <h3>已保存短语 ({{ filteredItems.length }})</h3>
                <div class="list-items">
                  <div v-for="item in filteredItems" :key="item.id" class="modal-clip-row">
                    <div class="left-parts interactive-item" @click="copyText(item.text, item.id)">
                      <span
                        class="material-symbols-outlined row-icon"
                        :class="{ 'copied-success': copiedItemId === item.id }"
                      >
                        {{ copiedItemId === item.id ? 'check_circle' : 'content_paste' }}
                      </span>
                      <div class="label-info">
                        <span class="row-label" v-if="item.label">{{ item.label }}</span>
                        <span class="row-text" :class="{ 'no-label': !item.label }">{{
                          item.text
                        }}</span>
                      </div>
                    </div>
                    <button class="del-btn" @click="deleteItem(item.id)">
                      <span class="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                  <div v-if="filteredItems.length === 0" class="empty-list-lbl">
                    暂无已保存的剪切板短语。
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
.clipboard-widget-shell {
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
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

.clipboard-widget {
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
  position: relative;
}
.clipboard-widget:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.55);
}

.clipboard-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}
.clipboard-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}
.clipboard-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}
.clipboard-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}
.clipboard-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.clipboard-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.clipboard-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.clipboard-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.clipboard-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.clipboard-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

/* Toast alert styling inside widget */
.widget-toast {
  position: absolute;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(16, 185, 129, 0.95);
  color: white;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 11px;
  z-index: 10;
  pointer-events: none;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition:
    opacity 0.2s,
    transform 0.2s;
}
.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -8px);
}

/* 1x1 style */
.clip-tile-1x1 {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  gap: 4px;
}
.clip-icon {
  font-size: 26px;
  color: #3b82f6;
}
.clip-count {
  font-size: 10px;
  color: #94a3b8;
}

/* 1x2 style */
.clip-tile-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 14px;
  gap: 8px;
}
.clip-row-1x2 {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow: hidden;
  flex: 1;
}
.row-icon {
  font-size: 18px;
  color: #64748b;
  flex-shrink: 0;
  transition: color 0.2s;
}
.copied-success {
  color: #10b981 !important;
}
.clip-text-1x2 {
  font-size: 13px;
  color: #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.add-btn-mini {
  background: rgba(255, 255, 255, 0.08);
  border: none;
  color: #94a3b8;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}
.add-btn-mini:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #f8fafc;
}
.add-btn-mini .material-symbols-outlined {
  font-size: 16px;
}
.clip-empty-1x2 {
  font-size: 12px;
  color: #64748b;
  flex: 1;
}

/* 2x1 style */
.clip-tile-2x1 {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 12px 8px;
}
.tile-header-mini {
  font-size: 11px;
  font-weight: bold;
  color: #64748b;
  margin-bottom: 8px;
}
.clip-list-mini {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow: hidden;
}
.clip-item-mini {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.02);
}
.clip-item-mini:hover {
  background: rgba(255, 255, 255, 0.06);
}
.mini-icon {
  font-size: 14px;
  color: #64748b;
}
.text-mini {
  font-size: 11px;
  color: #cbd5e1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.clip-empty-mini {
  font-size: 11px;
  color: #475569;
  text-align: center;
  margin-top: 20px;
}

/* 2x2 style */
.clip-tile-2x2 {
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
.inline-add-row {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
}
.inline-input {
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 11px;
  flex: 1;
}
.inline-add-btn {
  background: #2563eb;
  border: none;
  color: white;
  border-radius: 6px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.inline-add-btn .material-symbols-outlined {
  font-size: 14px;
}
.clip-list-std {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  overflow-y: auto;
}
.clip-list-std::-webkit-scrollbar {
  width: 4px;
}
.clip-list-std::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}
.clip-row-std {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.03);
  transition: background 0.2s;
}
.clip-row-std:hover {
  background: rgba(255, 255, 255, 0.08);
}
.list-icon {
  font-size: 16px;
  color: #64748b;
  flex-shrink: 0;
}
.std-content {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
}
.std-label {
  font-size: 11px;
  font-weight: 600;
  color: #60a5fa;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.std-text {
  font-size: 11px;
  color: #cbd5e1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.std-text.no-label {
  font-size: 12px;
  color: #e2e8f0;
}
.clip-empty-std {
  text-align: center;
  font-size: 11px;
  color: #475569;
  margin-top: 20px;
}

/* 2x4 style */
.clip-tile-2x4 {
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
  overflow: hidden;
}
.search-row {
  position: relative;
  margin-bottom: 10px;
}
.search-input {
  width: 100%;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f8fafc;
  padding: 4px 28px 4px 8px;
  border-radius: 6px;
  font-size: 12px;
}
.search-icon {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 16px;
  color: #64748b;
}
.clip-list-large {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow-y: auto;
  flex: 1;
}
.clip-list-large::-webkit-scrollbar {
  width: 4px;
}
.clip-list-large::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}
.clip-row-large {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.03);
  transition: background 0.2s;
}
.clip-row-large:hover {
  background: rgba(255, 255, 255, 0.08);
}
.large-content {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
}
.large-label {
  font-size: 11px;
  font-weight: 600;
  color: #60a5fa;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.large-text {
  font-size: 11px;
  color: #cbd5e1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.large-text.no-label {
  font-size: 12px;
}
.del-row-btn {
  background: none;
  border: none;
  color: #ef4444;
  cursor: pointer;
  opacity: 0.5;
  display: flex;
  align-items: center;
  padding: 2px;
}
.del-row-btn:hover {
  opacity: 1;
}
.del-row-btn .material-symbols-outlined {
  font-size: 16px;
}
.clip-empty-large {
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
  margin-bottom: 6px;
}
.add-form-inline {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.right-input {
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f8fafc;
  padding: 6px 8px;
  border-radius: 6px;
  font-size: 11px;
}
.add-btn-inline {
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 6px;
  padding: 6px;
  font-size: 11px;
  font-weight: bold;
  cursor: pointer;
}
.add-btn-inline:hover {
  background: #1d4ed8;
}
.stats-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
}
.stats-count {
  font-size: 11px;
  color: #64748b;
}
.clear-btn-inline {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.2);
  color: #f87171;
  border-radius: 6px;
  padding: 3px 6px;
  font-size: 10px;
  display: flex;
  align-items: center;
  gap: 2px;
  cursor: pointer;
}
.clear-btn-inline:hover {
  background: rgba(239, 68, 68, 0.2);
}
.clear-btn-inline .material-symbols-outlined {
  font-size: 12px;
}

/* Label below widget */
.clipboard-widget-label {
  position: absolute;
  top: calc(100% + 0px);
  left: var(--label-center-x);
  display: flex;
  max-width: calc(100% + 32px);
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.72);
  font-size: 11.2px;
  font-weight: 700;
  line-height: 17.6px;
  text-overflow: ellipsis;
  transform: translateX(-50%);
  white-space: nowrap;
}

/* Modal Styling */
.clip-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.85);
  backdrop-filter: blur(12px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}
.clip-modal-container {
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 24px;
  width: 520px;
  max-width: 90vw;
  padding: 24px;
  position: relative;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
  color: #f1f5f9;
}
.clip-modal-container h2 {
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
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
  background: rgba(255, 255, 255, 0.03);
  padding: 12px;
  border-radius: 12px;
}
.modal-add-form .text-input {
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
}
.modal-add-form .modal-add-submit {
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 8px;
  padding: 8px;
  font-size: 13px;
  font-weight: bold;
  cursor: pointer;
  margin-top: 4px;
}
.modal-add-submit:hover {
  background: #1d4ed8;
}

.modal-list-wrapper {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.modal-search-row {
  position: relative;
}
.modal-search-row .search-input {
  width: 100%;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  padding: 8px 36px 8px 12px;
  border-radius: 8px;
  font-size: 13px;
}
.modal-search-row .search-icon {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: #64748b;
  font-size: 18px;
}

.list-section h3 {
  font-size: 13px;
  color: #94a3b8;
  margin-bottom: 8px;
}
.list-items {
  max-height: 250px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-right: 4px;
}
.list-items::-webkit-scrollbar {
  width: 6px;
}
.list-items::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 3px;
}
.modal-clip-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 8px;
  gap: 12px;
}
.left-parts {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  overflow: hidden;
  cursor: pointer;
}
.label-info {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
}
.row-label {
  font-size: 11px;
  font-weight: 600;
  color: #60a5fa;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.row-text {
  font-size: 12px;
  color: #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.row-text.no-label {
  font-size: 13px;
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
  font-size: 13px;
  color: #475569;
  text-align: center;
  padding: 24px 0;
}

/* Modal Animations */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
