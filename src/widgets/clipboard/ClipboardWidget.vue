<script setup lang="ts">
import { ref, computed } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetPanel from '../../components/itab/WidgetPanel.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import WidgetCardHeader from '../../components/itab/WidgetCardHeader.vue'
import WidgetEmpty from '../../components/itab/WidgetEmpty.vue'
import { useWidgetStorage } from '../../composables/useWidgetStorage'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import { createUniqueId } from '../../utils/id'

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
const items = useWidgetStorage<ClipboardItem[]>(storageKey, defaultItems, {
  driver: 'indexedDB',
  debounce: 300,
  widgetId: props.widgetId,
})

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
    id: createUniqueId('clip'),
    text: newItemText.value.trim(),
    label: newItemLabel.value.trim() || undefined,
    createdAt: Date.now(),
  }
  items.value.unshift(item)
  newItemText.value = ''
  newItemLabel.value = ''
  triggerToast('添加成功')
}

// Delete Snippet
function deleteItem(id: string) {
  items.value = items.value.filter((item) => item.id !== id)
  triggerToast('已删除')
}

// Clear all items
function clearAll() {
  if (confirm('确认清空所有剪贴板记录吗？')) {
    items.value = []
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

// Click handling
const showDetail = ref(false)
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @dblclick="showDetail = true">
    <article
      class="clipboard-widget"
      :class="[`clipboard-widget-${layoutSize}`]"
    >
      <!-- Toast Alert Overlay inside Widget -->
      <Transition name="toast-fade">
        <div v-if="showToast" class="widget-toast">
          {{ toastMessage }}
        </div>
      </Transition>

      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 size -->
        <template #1x1>
          <div
            class="clip-tile-1x1 interactive-item"
            @click.stop="
              items.length ? copyText(items[0]?.text || '', items[0]?.id) : (showDetail = true)
            "
          >
            <div class="clip-icon-wrapper">
              <span class="material-symbols-outlined clip-icon">content_paste</span>
              <span v-if="items.length > 0" class="clip-badge-count">{{ items.length }}</span>
            </div>
            <span class="clip-label-1x1">{{ items.length ? '复制最新' : '暂无数据' }}</span>
          </div>
        </template>

        <!-- 1x2 size -->
        <template #1x2>
          <div class="clip-tile-1x2">
            <div class="clip-list-1x2" v-if="items.length > 0">
              <div
                v-for="item in items.slice(0, 2)"
                :key="item.id"
                class="clip-card-1x2 interactive-item"
                :title="item.text"
                @click.stop="copyText(item.text, item.id)"
              >
                <div class="card-left">
                  <span
                    class="material-symbols-outlined row-icon"
                    :class="{ 'copied-success': copiedItemId === item.id }"
                  >
                    {{ copiedItemId === item.id ? 'check_circle' : 'content_paste' }}
                  </span>
                  <div class="card-content-text">
                    <span class="card-label" v-if="item.label">{{ item.label }}</span>
                    <span class="card-text" :class="{ 'no-label': !item.label }">{{ item.text }}</span>
                  </div>
                </div>
              </div>
            </div>
            <WidgetEmpty v-else>无记录</WidgetEmpty>
            
            <button class="add-btn-floating-1x2" @click.stop="showDetail = true" title="快捷添加">
              <span class="material-symbols-outlined">add</span>
            </button>
          </div>
        </template>

        <!-- 2x1 size -->
        <template #2x1>
          <div class="clip-tile-2x1">
            <div class="clip-capsule-list" v-if="items.length > 0">
              <div
                v-for="item in items.slice(0, 3)"
                :key="item.id"
                class="clip-capsule interactive-item"
                :title="item.text"
                @click.stop="copyText(item.text, item.id)"
              >
                <span
                  class="material-symbols-outlined capsule-icon"
                  :class="{ 'copied-success': copiedItemId === item.id }"
                >
                  {{ copiedItemId === item.id ? 'check' : 'content_paste' }}
                </span>
                <span class="capsule-text">{{ item.label || item.text }}</span>
              </div>
            </div>
            <WidgetEmpty v-else icon="content_paste_off">暂无记录</WidgetEmpty>
          </div>
        </template>

        <!-- 2x2 size -->
        <template #2x2>
          <div class="clip-tile-2x2">
            <WidgetCardHeader :title="`快捷剪贴板 (${items.length})`">
              <button class="action-header-btn" @click.stop="showDetail = true" title="展开面板">
                <span class="material-symbols-outlined">open_in_new</span>
              </button>
            </WidgetCardHeader>

            <!-- Elegant Inline Add Box -->
            <div class="inline-add-row-modern">
              <input
                v-model="newItemText"
                type="text"
                placeholder="输入快捷短语，回车快速保存..."
                class="inline-input-modern"
                @keydown.enter.stop="addItem"
              />
              <button class="inline-add-btn-modern" @click.stop="addItem" title="添加">
                <span class="material-symbols-outlined">send</span>
              </button>
            </div>

            <!-- List container -->
            <div class="clip-list-std-modern">
              <TransitionGroup name="widget-list">
                <div
                  v-for="item in items.slice(0, 4)"
                  :key="item.id"
                  class="clip-row-std-modern interactive-item"
                  :class="{ 'item-copied': copiedItemId === item.id }"
                  @click.stop="copyText(item.text, item.id)"
                >
                  <span
                    class="material-symbols-outlined list-icon-modern"
                    :class="{ 'copied-success': copiedItemId === item.id }"
                  >
                    {{ copiedItemId === item.id ? 'check_circle' : 'content_paste' }}
                  </span>
                  <div class="std-content-modern">
                    <span class="std-label-modern" v-if="item.label">{{ item.label }}</span>
                    <span class="std-text-modern" :class="{ 'no-label': !item.label }">{{ item.text }}</span>
                  </div>
                </div>
              </TransitionGroup>
              <WidgetEmpty v-if="items.length === 0" icon="content_paste">暂无常用短语</WidgetEmpty>
            </div>
          </div>
        </template>

        <!-- 2x4 size -->
        <template #2x4>
          <div class="clip-tile-2x4">
            <!-- Header Controls -->
            <div class="header-controls-2x4">
              <div class="search-box-2x4">
                <span class="material-symbols-outlined search-icon-2x4">search</span>
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="搜索剪切板短语..."
                  class="search-input-2x4"
                  @click.stop
                />
              </div>
              <div class="actions-group-2x4">
                <button class="icon-action-btn" @click.stop="showDetail = true" title="管理/添加">
                  <span class="material-symbols-outlined">edit_note</span>
                </button>
                <button v-if="items.length > 0" class="icon-action-btn danger" @click.stop="clearAll" title="清空全部">
                  <span class="material-symbols-outlined">delete_sweep</span>
                </button>
              </div>
            </div>

            <!-- Quick Add Area inside 2x4 -->
            <div class="quick-add-form-2x4">
              <input
                v-model="newItemLabel"
                type="text"
                placeholder="标签(可选)"
                class="quick-input label-in"
                @click.stop
              />
              <input
                v-model="newItemText"
                type="text"
                placeholder="在此输入文本内容并按回车..."
                class="quick-input text-in"
                @click.stop
                @keydown.enter.stop="addItem"
              />
              <button class="quick-submit-btn" @click.stop="addItem">
                <span class="material-symbols-outlined">add</span>
              </button>
            </div>

            <!-- Scrollable list of items -->
            <div class="clip-list-large-modern">
              <TransitionGroup name="widget-list">
                <div
                  v-for="item in filteredItems.slice(0, 7)"
                  :key="item.id"
                  class="clip-row-large-modern interactive-item"
                  :class="{ 'item-copied': copiedItemId === item.id }"
                  @click.stop="copyText(item.text, item.id)"
                >
                  <span
                    class="material-symbols-outlined list-icon-large"
                    :class="{ 'copied-success': copiedItemId === item.id }"
                  >
                    {{ copiedItemId === item.id ? 'check_circle' : 'content_paste' }}
                  </span>
                  <div class="large-content-modern">
                    <span class="large-label-modern" v-if="item.label">{{ item.label }}</span>
                    <span class="large-text-modern" :class="{ 'no-label': !item.label }">{{ item.text }}</span>
                  </div>
                  <button class="del-row-btn-modern" @click.stop="deleteItem(item.id)" title="删除">
                    <span class="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </TransitionGroup>
              <WidgetEmpty v-if="filteredItems.length === 0" icon="search">未搜索到相关记录</WidgetEmpty>
            </div>
            <div class="footer-stats-2x4">
              <span>共 {{ items.length }} 条记录</span>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- Detail Management Overlay Panel -->
    <WidgetPanel
      v-model:show="showDetail"
      title="剪贴板短语管理"
      type="vertical"
    >
      <div style="padding: 24px">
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
              <TransitionGroup name="widget-list">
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
              </TransitionGroup>
              <WidgetEmpty v-if="filteredItems.length === 0" icon="content_paste_off">
                暂无已保存的剪切板短语。
              </WidgetEmpty>
            </div>
          </div>
        </div>
      </div>
    </WidgetPanel>
  </WidgetShell>
</template>

<style scoped>
.clipboard-widget {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

/* Glassmorphism details */
.interactive-item {
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.interactive-item:hover {
  transform: translateY(-1px);
}
.interactive-item:active {
  transform: translateY(0);
}

/* Toast alert styling inside widget */
.widget-toast {
  position: absolute;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(16, 185, 129, 0.9);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: white;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 11px;
  z-index: 100;
  pointer-events: none;
  font-weight: 500;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}
.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -8px) scale(0.95);
}

/* 1x1 Style */
.clip-tile-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  width: 100%;
  gap: 6px;
  padding: 8px;
  box-sizing: border-box;
}
.clip-icon-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.clip-icon {
  font-size: 32px;
  background: linear-gradient(135deg, #60a5fa, #2563eb);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  transition: transform 0.3s;
}
.clip-tile-1x1:hover .clip-icon {
  transform: scale(1.1);
}
.clip-badge-count {
  position: absolute;
  top: -6px;
  right: -8px;
  background: linear-gradient(135deg, #f43f5e, #e11d48);
  color: white;
  font-size: 9px;
  font-weight: bold;
  padding: 1px 5px;
  border-radius: 10px;
  min-width: 14px;
  text-align: center;
  box-shadow: 0 2px 6px rgba(225, 29, 72, 0.4);
}
.clip-label-1x1 {
  font-size: 11px;
  color: #94a3b8;
  font-weight: 500;
}

/* 1x2 Style */
.clip-tile-1x2 {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 10px;
  box-sizing: border-box;
  justify-content: space-between;
  position: relative;
}
.clip-list-1x2 {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}
.clip-card-1x2 {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 8px;
  display: flex;
  align-items: center;
  transition: all 0.2s ease;
}
.clip-card-1x2:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.1);
}
.card-left {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow: hidden;
  width: 100%;
}
.card-content-text {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
}
.card-label {
  font-size: 10px;
  color: #60a5fa;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.card-text {
  font-size: 11px;
  color: #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.card-text.no-label {
  font-size: 12px;
}
.add-btn-floating-1x2 {
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 255, 255, 0.05);
  color: #cbd5e1;
  border-radius: 50%;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  margin: 4px auto 0;
  transition: all 0.2s;
}
.add-btn-floating-1x2:hover {
  background: #2563eb;
  color: white;
  transform: scale(1.05);
}
.add-btn-floating-1x2 .material-symbols-outlined {
  font-size: 18px;
}

/* 2x1 Style (Capsules) */
.clip-tile-2x1 {
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
  padding: 10px;
  box-sizing: border-box;
}
.clip-tile-2x1 :deep(.widget-empty) {
  padding: 0;
  margin: 0 auto;
  font-size: 11px;
}
.clip-capsule-list {
  display: flex;
  flex-direction: row;
  gap: 6px;
  width: 100%;
  overflow-x: auto;
  padding: 4px 0;
}
.clip-capsule-list::-webkit-scrollbar {
  display: none;
}
.clip-capsule {
  flex: 1;
  min-width: 60px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 16px;
  padding: 6px 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  white-space: nowrap;
  overflow: hidden;
}
.clip-capsule:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(96, 165, 250, 0.3);
  box-shadow: 0 0 8px rgba(96, 165, 250, 0.15);
}
.capsule-icon {
  font-size: 13px;
  color: #94a3b8;
  flex-shrink: 0;
}
.capsule-text {
  font-size: 11px;
  color: #cbd5e1;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 2x2 Style */
.clip-tile-2x2 {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 12px;
  box-sizing: border-box;
  overflow: hidden;
}
.action-header-btn {
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 2px;
  border-radius: 4px;
  transition: all 0.2s;
}
.action-header-btn:hover {
  color: #f8fafc;
  background: rgba(255, 255, 255, 0.08);
}
.action-header-btn .material-symbols-outlined {
  font-size: 16px;
}
.inline-add-row-modern {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
}
.inline-input-modern {
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 11px;
  flex: 1;
  min-width: 0;
  transition: all 0.2s;
}
.inline-input-modern:focus {
  border-color: rgba(96, 165, 250, 0.5);
  background: rgba(15, 23, 42, 0.85);
  outline: none;
  box-shadow: 0 0 0 2px rgba(96, 165, 250, 0.15);
}
.inline-add-btn-modern {
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  border: none;
  color: white;
  border-radius: 8px;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}
.inline-add-btn-modern:hover {
  filter: brightness(1.1);
  transform: translateY(-1px);
}
.inline-add-btn-modern .material-symbols-outlined {
  font-size: 14px;
}
.clip-list-std-modern {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  overflow-y: auto;
  padding-right: 2px;
}
.clip-list-std-modern::-webkit-scrollbar {
  width: 3px;
}
.clip-list-std-modern::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}
.clip-row-std-modern {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
  border-left: 2px solid transparent;
  transition: all 0.2s;
}
.clip-row-std-modern:hover {
  background: rgba(255, 255, 255, 0.07);
}
.clip-row-std-modern.item-copied {
  border-left-color: #10b981;
  background: rgba(16, 185, 129, 0.08);
}
.list-icon-modern {
  font-size: 16px;
  color: #64748b;
  flex-shrink: 0;
  transition: color 0.2s;
}
.std-content-modern {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
}
.std-label-modern {
  font-size: 10px;
  font-weight: 600;
  color: #60a5fa;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.std-text-modern {
  font-size: 11px;
  color: #cbd5e1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.std-text-modern.no-label {
  font-size: 12px;
}

/* 2x4 Style (Large) */
.clip-tile-2x4 {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 12px;
  box-sizing: border-box;
  gap: 8px;
  overflow: hidden;
}
.header-controls-2x4 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.search-box-2x4 {
  position: relative;
  flex: 1;
}
.search-input-2x4 {
  width: 100%;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  padding: 6px 8px 6px 28px;
  border-radius: 8px;
  font-size: 12px;
  transition: all 0.2s;
}
.search-input-2x4:focus {
  border-color: rgba(96, 165, 250, 0.5);
  background: rgba(15, 23, 42, 0.85);
  outline: none;
}
.search-icon-2x4 {
  position: absolute;
  left: 8px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 16px;
  color: #64748b;
}
.actions-group-2x4 {
  display: flex;
  gap: 6px;
}
.icon-action-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.05);
  color: #cbd5e1;
  border-radius: 8px;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}
.icon-action-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #f8fafc;
}
.icon-action-btn.danger {
  color: #f87171;
  border-color: rgba(239, 68, 68, 0.15);
}
.icon-action-btn.danger:hover {
  background: rgba(239, 68, 68, 0.15);
}
.icon-action-btn .material-symbols-outlined {
  font-size: 16px;
}

/* Quick Add Box in 2x4 */
.quick-add-form-2x4 {
  display: flex;
  gap: 6px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.05);
  padding: 6px;
  border-radius: 8px;
}
.quick-input {
  background: rgba(15, 23, 42, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.05);
  color: #f8fafc;
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 11px;
}
.quick-input:focus {
  border-color: rgba(96, 165, 250, 0.3);
  outline: none;
}
.quick-input.label-in {
  width: 70px;
}
.quick-input.text-in {
  flex: 1;
}
.quick-submit-btn {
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
  align-self: center;
}
.quick-submit-btn:hover {
  background: #1d4ed8;
}
.quick-submit-btn .material-symbols-outlined {
  font-size: 16px;
}

/* Large list 2x4 */
.clip-list-large-modern {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  overflow-y: auto;
  padding-right: 2px;
}
.clip-list-large-modern::-webkit-scrollbar {
  width: 4px;
}
.clip-list-large-modern::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}
.clip-row-large-modern {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
  border-left: 2px solid transparent;
  transition: all 0.2s;
}
.clip-row-large-modern:hover {
  background: rgba(255, 255, 255, 0.08);
}
.clip-row-large-modern.item-copied {
  border-left-color: #10b981;
  background: rgba(16, 185, 129, 0.06);
}
.list-icon-large {
  font-size: 18px;
  color: #64748b;
  flex-shrink: 0;
}
.large-content-modern {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
}
.large-label-modern {
  font-size: 10px;
  font-weight: 600;
  color: #60a5fa;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.large-text-modern {
  font-size: 12px;
  color: #cbd5e1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.large-text-modern.no-label {
  font-size: 12.5px;
}
.del-row-btn-modern {
  background: none;
  border: none;
  color: #f87171;
  cursor: pointer;
  opacity: 0;
  display: flex;
  align-items: center;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s;
}
.clip-row-large-modern:hover .del-row-btn-modern {
  opacity: 0.7;
}
.del-row-btn-modern:hover {
  opacity: 1 !important;
  background: rgba(239, 68, 68, 0.1);
}
.del-row-btn-modern .material-symbols-outlined {
  font-size: 16px;
}
.footer-stats-2x4 {
  font-size: 10px;
  color: #64748b;
  text-align: right;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
  padding-top: 4px;
}

/* Row Icon & Copy Success color styling */
.copied-success {
  color: #10b981 !important;
}

/* Modal styling */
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

/* Animations using TransitionGroup name="widget-list" */
.widget-list-enter-active,
.widget-list-leave-active {
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.widget-list-enter-from {
  opacity: 0;
  transform: translateY(-8px);
}
.widget-list-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
