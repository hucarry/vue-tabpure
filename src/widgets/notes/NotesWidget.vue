<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'

// 接收外部传入的小组件尺寸参数（例如：1x1, 1x2, 2x1, 2x2, 2x4 等）
const props = defineProps<{
  layoutSize: LayoutSize
}>()

// 小组件的标题名称
const title = '备忘录'

interface NoteEntry {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
  pinned?: boolean
}

const notesStorageKey = 'itab-notes'
const activeNoteStorageKey = 'itab-active-note-id'

function formatDateTitle(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatTimestamp(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  const second = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

function createDefaultNote(): NoteEntry {
  return {
    id: `note_${Date.now()}`,
    title: localStorage.getItem('itab-note-date') || '2026-06-03',
    content: localStorage.getItem('itab-note-content') || '双击卡片即可编辑备忘内容',
    createdAt: localStorage.getItem('itab-note-created-at') || '2026-06-04 10:44:52',
    updatedAt: localStorage.getItem('itab-note-updated-at') || '2026-6-4 10:44:57',
    pinned: false,
  }
}

function loadNotes() {
  try {
    const raw = localStorage.getItem(notesStorageKey)
    if (!raw) {
      return [createDefaultNote()]
    }

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createDefaultNote()]
    }

    const validNotes = parsed
      .filter(
        (note): note is NoteEntry =>
          note &&
          typeof note.id === 'string' &&
          typeof note.title === 'string' &&
          typeof note.content === 'string' &&
          typeof note.createdAt === 'string' &&
          typeof note.updatedAt === 'string',
      )
      .map((note) => ({
        ...note,
        pinned: Boolean(note.pinned),
      }))
    return validNotes.length > 0 ? validNotes : [createDefaultNote()]
  } catch {
    return [createDefaultNote()]
  }
}

// 响应式数据：备忘列表和当前选中项，兼容旧的单条 localStorage 数据
const notes = ref<NoteEntry[]>(loadNotes())
const activeNoteId = ref(localStorage.getItem(activeNoteStorageKey) || notes.value[0]?.id || '')
if (!notes.value.some((note) => note.id === activeNoteId.value) && notes.value[0]) {
  activeNoteId.value = notes.value[0].id
}
const searchText = ref('')

// 响应式数据：是否处于编辑状态
const isEditing = ref(false)

// 响应式数据：控制统一规格的详情弹窗面板
const showDetailPanel = ref(false)

// 计算属性：判断当前尺寸是否只显示标题（1x1 或 1x2 尺寸太小，不显示正文）
const isTitleOnly = computed(() => props.layoutSize === '1x1' || props.layoutSize === '1x2')

// 计算属性：判断当前尺寸是否为窄长型（2x1 尺寸宽度较窄）
const isNarrowTall = computed(() => props.layoutSize === '2x1')

const filteredNotes = computed(() => {
  const query = searchText.value.trim().toLowerCase()
  const visibleNotes = query
    ? notes.value.filter(
        (note) =>
          note.title.toLowerCase().includes(query) || note.content.toLowerCase().includes(query),
      )
    : notes.value

  return [...visibleNotes].sort((a, b) => Number(b.pinned) - Number(a.pinned))
})

const activeNote = computed(() => {
  return notes.value.find((item) => item.id === activeNoteId.value) || notes.value[0] || null
})

const dateText = computed({
  get() {
    return activeNote.value?.title ?? ''
  },
  set(value: string) {
    if (activeNote.value) {
      activeNote.value.title = value
    }
  },
})

const contentText = computed({
  get() {
    return activeNote.value?.content ?? ''
  },
  set(value: string) {
    if (activeNote.value) {
      activeNote.value.content = value
    }
  },
})

const noteCreatedAt = computed(() => activeNote.value?.createdAt ?? '')
const noteUpdatedAt = computed(() => activeNote.value?.updatedAt ?? '')
const noteCountLabel = computed(() => `${notes.value.length} 条备忘`)
const tileNoteDates = computed(() => notes.value.slice(0, 3).map((note) => note.title))

function formatListTime(timestamp: string) {
  const [date = '', time = ''] = timestamp.split(' ')
  const [year = '', month = '', day = ''] = date.split('-')
  const [hour = '', minute = ''] = time.split(':')
  return `${year}/${Number(month)}/${Number(day)} ${hour}:${minute}`
}

// 计算属性：自适应处理日期文本（在 2x1 窄长尺寸下限制字数，防止溢出）
const dateLabel = computed(() => {
  if (isNarrowTall.value) {
    return dateText.value.length > 10 ? dateText.value.slice(0, 8) + '...' : dateText.value
  }
  return dateText.value
})

// 计算属性：自适应处理备忘内容文本（在 2x1 窄长尺寸下限制字数，防止溢出）
const contentLabel = computed(() => {
  if (isNarrowTall.value) {
    return noteCountLabel.value
  }
  return noteCountLabel.value
})

// 保存备忘录的方法：关闭编辑状态，并将最新的内容存入 localStorage 进行持久化
function saveNote() {
  isEditing.value = false
  if (activeNote.value) {
    activeNote.value.updatedAt = formatTimestamp(new Date())
  }
  localStorage.setItem(notesStorageKey, JSON.stringify(notes.value))
  localStorage.setItem(activeNoteStorageKey, activeNoteId.value)
  localStorage.setItem('itab-note-date', dateText.value)
  localStorage.setItem('itab-note-content', contentText.value)
  localStorage.setItem('itab-note-created-at', noteCreatedAt.value)
  localStorage.setItem('itab-note-updated-at', noteUpdatedAt.value)
}

// 键盘事件监听：当按下 Enter 键（且没有同时按下 Shift 键换行）时，自动触发保存
function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey) {
    saveNote()
  }
}

// 采用与 AppIconTile 相同的 pointer 状态跟踪逻辑，完美兼顾组件拖拽与点击打开面板
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)
const dragClickThreshold = 6

function getPointerDistance(event: PointerEvent | MouseEvent) {
  if (!pointerStart.value) return 0
  return Math.hypot(event.clientX - pointerStart.value.x, event.clientY - pointerStart.value.y)
}

function isPrimaryPointer(event: PointerEvent | MouseEvent) {
  return event.button === 0
}

function handlePointerDown(event: PointerEvent) {
  if (!isPrimaryPointer(event)) {
    pointerStart.value = null
    hasDragged.value = false
    return
  }

  pointerStart.value = {
    x: event.clientX,
    y: event.clientY,
  }
  hasDragged.value = false
}

function handlePointerMove(event: PointerEvent) {
  if (getPointerDistance(event) > dragClickThreshold) {
    hasDragged.value = true
  }
}

function openDetailPanel(event: PointerEvent | MouseEvent) {
  if (!isPrimaryPointer(event)) {
    pointerStart.value = null
    hasDragged.value = false
    return
  }

  const isDragClick = hasDragged.value || getPointerDistance(event) > dragClickThreshold
  pointerStart.value = null
  hasDragged.value = false

  if (isDragClick) {
    event.preventDefault()
    event.stopPropagation()
    return
  }

  // 排除点击输入框和输入状态，防止冲突
  const target = event.target as HTMLElement
  if (target.closest('input') || target.closest('textarea') || isEditing.value) {
    return
  }

  showDetailPanel.value = true
}

function handlePointerCancel() {
  pointerStart.value = null
  hasDragged.value = false
}

function closeDetailPanel() {
  saveNote()
  showDetailPanel.value = false
}

function selectNote(noteId: string) {
  saveNote()
  activeNoteId.value = noteId
  localStorage.setItem(activeNoteStorageKey, noteId)
}

function addNote() {
  saveNote()
  const now = new Date()
  const timestamp = formatTimestamp(now)
  const note: NoteEntry = {
    id: `note_${Date.now()}`,
    title: formatDateTitle(now),
    content: '',
    createdAt: timestamp,
    updatedAt: timestamp,
    pinned: false,
  }

  notes.value = [note, ...notes.value]
  activeNoteId.value = note.id
  saveNote()
}

function togglePinNote(noteId: string) {
  const note = notes.value.find((item) => item.id === noteId)
  if (!note) return

  note.pinned = !note.pinned
  saveNote()
}

function deleteNote(noteId: string) {
  const noteIndex = notes.value.findIndex((note) => note.id === noteId)
  if (noteIndex === -1) return

  notes.value = notes.value.filter((note) => note.id !== noteId)
  if (notes.value.length === 0) {
    const now = new Date()
    const timestamp = formatTimestamp(now)
    notes.value = [
      {
        id: `note_${Date.now()}`,
        title: formatDateTitle(now),
        content: '',
        createdAt: timestamp,
        updatedAt: timestamp,
        pinned: false,
      },
    ]
  }

  if (activeNoteId.value === noteId) {
    activeNoteId.value =
      notes.value[Math.min(noteIndex, notes.value.length - 1)]?.id || notes.value[0]?.id || ''
  }

  saveNote()
}
</script>

<template>
  <!-- 最外层包裹容器，绑定当前尺寸的 class，以便做特异性布局 -->
  <div class="note-widget-shell" :class="`note-widget-shell-${layoutSize}`">
    <!-- 备忘录卡片主体，绑定尺寸 class，支持双击进入编辑模式，以及单击唤出详情面板 -->
    <article
      class="note-widget"
      :class="`note-widget-${layoutSize}`"
      :aria-label="title"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointercancel="handlePointerCancel"
      @pointerup="openDetailPanel"
      @dblclick.stop="openDetailPanel"
    >
      <!-- 卡片顶部的标题栏 -->
      <header class="note-title-bar">
        <h2>{{ title }}</h2>
      </header>

      <!-- 卡片内容区域，双击触发编辑状态 -->
      <div class="note-body">
        <!-- 信纸背景的虚线装饰 -->
        <span class="note-rule"></span>
        <span class="note-rule"></span>

        <!-- 如果不是 1x1/1x2 极小尺寸，则渲染正文内容 -->
        <template v-if="!isTitleOnly">
          <!-- 编辑模式：显示日期输入框 -->
          <input
            v-if="isEditing"
            v-model="dateText"
            class="note-input note-row-date"
            placeholder="日期"
            @blur="saveNote"
            @keydown="handleKeydown"
          />
          <!-- 预览模式：显示日期列表 -->
          <div v-else class="note-date-list">
            <p v-for="noteDate in tileNoteDates" :key="noteDate" class="note-row note-row-date">
              {{ noteDate }}
            </p>
          </div>

          <!-- 编辑模式：显示内容多行输入框 -->
          <textarea
            v-if="isEditing"
            v-model="contentText"
            class="note-textarea note-row-content"
            placeholder="备忘内容"
            @blur="saveNote"
            @keydown="handleKeydown"
          />
          <!-- 非编辑状态下日期列表已经承载磁贴预览 -->
        </template>
      </div>
    </article>

    <!-- 磁贴下方在桌面上显示的组件名称标签 -->
    <span class="note-widget-label">{{ title }}</span>

    <!-- 详情弹出面板 (使用 Teleport 渲染至 body，规避 grid 裁切) -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="showDetailPanel" class="note-detail-overlay" @click.self="closeDetailPanel">
          <div class="note-detail-window">
            <aside class="note-detail-sidebar">
              <header class="note-sidebar-header">
                <h2>备忘录</h2>
                <button class="note-sort-btn" type="button" aria-label="排序">
                  <span class="material-symbols-outlined sort-up">arrow_drop_up</span>
                  <span class="material-symbols-outlined sort-down">arrow_drop_down</span>
                </button>
              </header>

              <input
                v-model="searchText"
                class="note-search-input"
                type="text"
                placeholder="search"
              />

              <div
                v-for="note in filteredNotes"
                :key="note.id"
                class="note-list-card"
                :class="{ active: note.id === activeNoteId }"
                @click="selectNote(note.id)"
              >
                <div class="note-list-copy">
                  <strong>{{ note.title }}</strong>
                  <span>{{ formatListTime(note.createdAt) }}</span>
                </div>
                <div class="note-list-actions">
                  <button
                    class="note-list-action-btn"
                    type="button"
                    aria-label="删除备忘"
                    @click.stop="deleteNote(note.id)"
                  >
                    <span class="material-symbols-outlined">delete</span>
                  </button>
                  <button
                    class="note-list-action-btn"
                    :class="{ active: note.pinned }"
                    type="button"
                    aria-label="置顶备忘"
                    @click.stop="togglePinNote(note.id)"
                  >
                    <span class="material-symbols-outlined">push_pin</span>
                  </button>
                </div>
              </div>

              <button class="note-add-btn" type="button" aria-label="新增备忘" @click="addNote">
                <span class="material-symbols-outlined">add</span>
              </button>
            </aside>

            <main class="note-editor-pane">
              <div class="note-window-actions">
                <button class="note-window-btn" type="button" aria-label="弹出">
                  <span class="material-symbols-outlined">open_in_new</span>
                </button>
                <button class="note-window-btn" type="button" aria-label="全屏">
                  <span class="material-symbols-outlined">fullscreen</span>
                </button>
                <button
                  class="note-window-btn"
                  type="button"
                  aria-label="关闭"
                  @click="closeDetailPanel"
                >
                  <span class="material-symbols-outlined">close</span>
                </button>
              </div>

              <input
                v-model="dateText"
                class="note-editor-title"
                aria-label="备忘录标题"
                @blur="saveNote"
              />
              <textarea
                v-model="contentText"
                class="note-editor-content"
                aria-label="备忘录内容"
                @blur="saveNote"
              />

              <footer class="note-editor-footer">
                最后编辑： {{ noteUpdatedAt }}，创建： {{ noteCreatedAt }}
              </footer>
            </main>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.note-widget-shell {
  /* 基础网格系统及自适应磁贴比例 of CSS variables */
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

/* 备忘录卡片基础样式 */
.note-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}

.note-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.note-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.note-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.note-widget {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  border: 0;
  border-radius: 32px;
  background: rgba(203, 220, 210, 0.82); /* 磨砂绿背景 */
  color: #51675f;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    0 20px 48px rgba(0, 0, 0, 0.12);
  transition:
    filter 220ms ease,
    transform 220ms ease;
  cursor: pointer;
  touch-action: none;
}

/* 悬停时的微交互动画 */
.note-widget:hover {
  filter: saturate(1.05);
  transform: scale(1.02);
}

/* 桌面小标签样式 */
.note-widget-label {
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

/* 顶部标题栏渐变背景 */
.note-title-bar {
  display: grid;
  flex: 0 0 auto;
  height: 68px;
  place-items: center;
  background: linear-gradient(135deg, #c3c35d 0%, #d8ae33 100%);
  color: rgba(218, 238, 225, 0.9);
}

.note-title-bar h2 {
  margin: 0;
  max-width: 100%;
  overflow: hidden;
  padding: 0 12px;
  font-size: 38px;
  font-weight: 800;
  letter-spacing: 0;
  line-height: 1.1;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 卡片主内容区（带纸张渐变色） */
.note-body {
  position: relative;
  display: block;
  min-height: 0;
  flex: 1;
  padding: 0;
  background: rgba(203, 213, 225, 0.78);
}

/* 横线装饰 */
.note-rule {
  display: none;
}

.note-rule:nth-child(1) {
  top: 34%;
}

.note-rule:nth-child(2) {
  top: 66%;
}

/* 单行文本展示基础样式 */
.note-row {
  position: relative;
  z-index: 1;
  margin: 0;
  overflow: hidden;
  color: #263241;
  font-size: 20px;
  font-weight: 400;
  letter-spacing: 0;
  line-height: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-date-list {
  display: flex;
  height: 100%;
  flex-direction: column;
}

.note-row-date {
  display: flex;
  min-height: 64px;
  align-items: center;
  border-bottom: 1px solid rgba(100, 116, 139, 0.18);
  padding: 0 34px;
}

.note-row-content {
  display: none;
}

/* ================= 针对不同尺寸的特定布局适配 ================= */

/* 1x1 尺寸样式：极小圆形磁贴，标题栏调窄，不展示正文 */
.note-widget-1x1 {
  width: var(--icon-w) !important;
  min-width: var(--icon-w);
  height: var(--icon-w) !important;
  min-height: var(--icon-w);
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}

.note-widget-1x1 .note-title-bar {
  height: 28px;
}

.note-widget-1x1 .note-title-bar h2 {
  font-size: 15px;
}

.note-widget-1x1 .note-body {
  padding: 0;
}

/* 1x2 尺寸样式：扁长形磁贴，只展示大标题 */
.note-widget-1x2 {
  width: var(--widget-w-2) !important;
  height: var(--icon-w) !important;
  border-radius: var(--widget-radius-1x2, 28px);
}

.note-widget-1x2 .note-title-bar {
  height: 56px;
}

.note-widget-1x2 .note-title-bar h2 {
  font-size: 21px;
}

.note-widget-1x2 .note-body {
  padding: 0;
}

/* 2x1 尺寸样式：窄高形磁贴，缩小内边距和字号防止内容被裁切过多 */
.note-widget-2x1 {
  width: var(--icon-w) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x1, 30px);
}

.note-widget-2x1 .note-title-bar {
  height: 72px;
}

.note-widget-2x1 .note-title-bar h2 {
  font-size: 28px;
}

.note-widget-2x1 .note-body {
  padding: 0;
}

.note-widget-2x1 .note-row {
  font-size: 16px;
}

.note-widget-2x1 .note-row-date {
  min-height: 48px;
  padding: 0 14px;
}

/* 2x2 与 2x4 尺寸样式：标准及宽大磁贴，提供完整的内边距 */
.note-widget-2x2 {
  width: var(--widget-w-2) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x2, 32px);
}

.note-widget-2x4 {
  width: var(--widget-w-4) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x4, 32px);
}

.note-widget-2x2 .note-body,
.note-widget-2x4 .note-body {
  padding: 0;
}

.note-widget-2x4 .note-title-bar {
  height: 68px;
}

/* ================= 编辑模式下的输入控件样式 ================= */
.note-input,
.note-textarea {
  position: relative;
  z-index: 5;
  width: 100%;
  border: 0;
  outline: none;
  background: transparent;
  color: #51675f;
  font: inherit;
  resize: none;
  padding: 0;
  margin: 0;
}

.note-textarea {
  height: 80px;
}

/* ================= 截图风格的备忘录详情面板 ================= */
.note-detail-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(4, 10, 18, 0.9);
  animation: modalFadeIn 220ms ease-out;
}

.note-detail-window {
  position: relative;
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  width: min(1120px, calc(100vw - 96px));
  height: min(680px, calc(100vh - 96px));
  overflow: hidden;
  border-radius: 28px;
  background: #fff;
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.55);
  color: #111827;
  animation: modalZoomIn 250ms cubic-bezier(0.16, 1, 0.3, 1);
}

.note-detail-sidebar {
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  border-right: 1px solid #eceff3;
  padding: 24px 12px 18px 18px;
  background: #fff;
}

.note-sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 34px;
  padding-right: 23px;
}

.note-sidebar-header h2 {
  margin: 0;
  color: #111;
  font-size: 24px;
  font-weight: 500;
  line-height: 34px;
}

.note-sort-btn {
  position: relative;
  width: 18px;
  height: 26px;
  border: 0;
  background: transparent;
  color: #1d75f0;
  cursor: default;
  padding: 0;
}

.note-sort-btn .material-symbols-outlined {
  position: absolute;
  left: 0;
  font-size: 22px;
  line-height: 16px;
}

.sort-up {
  top: 0;
}

.sort-down {
  bottom: 0;
  color: #8f98a6;
}

.note-search-input {
  width: 100%;
  height: 38px;
  margin-top: 16px;
  border: 0;
  border-radius: 18px;
  outline: none;
  background: #f0f2f5;
  color: #667085;
  font-size: 16px;
  padding: 0 11px;
}

.note-search-input::placeholder {
  color: #9ca3af;
}

.note-list-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 28px;
  width: 100%;
  height: 95px;
  margin-top: 13px;
  align-items: center;
  gap: 10px;
  border-radius: 9px;
  background: #eff1f5;
  padding: 0 14px 0 12px;
  text-align: left;
  cursor: pointer;
}

.note-list-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

.note-list-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.note-list-action-btn {
  display: grid;
  width: 24px;
  height: 24px;
  place-items: center;
  border: 0;
  background: transparent;
  color: #2775ff;
  cursor: pointer;
  padding: 0;
}

.note-list-action-btn .material-symbols-outlined {
  font-size: 24px;
  font-variation-settings:
    'FILL' 0,
    'wght' 400,
    'GRAD' 0,
    'opsz' 24;
}

.note-list-action-btn.active .material-symbols-outlined {
  font-variation-settings:
    'FILL' 1,
    'wght' 400,
    'GRAD' 0,
    'opsz' 24;
}

.note-list-card strong {
  display: block;
  overflow: hidden;
  color: #2775ff;
  font-size: 18px;
  font-weight: 700;
  line-height: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-list-card span {
  display: block;
  overflow: hidden;
  color: #8a9099;
  font-size: 15px;
  line-height: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-add-btn {
  position: absolute;
  right: 18px;
  bottom: 18px;
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: #1677ff;
  box-shadow: 0 4px 12px rgba(22, 119, 255, 0.32);
  color: #fff;
  cursor: pointer;
}

.note-add-btn .material-symbols-outlined {
  font-size: 28px;
}

.note-editor-pane {
  position: relative;
  display: grid;
  min-width: 0;
  grid-template-rows: 64px minmax(0, 1fr) 38px;
  padding: 0 16px 0 20px;
  background: #fff;
}

.note-window-actions {
  position: absolute;
  top: 15px;
  right: 17px;
  z-index: 2;
  display: flex;
  gap: 7px;
}

.note-window-btn {
  display: grid;
  width: 29px;
  height: 29px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: #b8b8b8;
  color: #fff;
  cursor: pointer;
  overflow: hidden;
}

.note-window-btn .material-symbols-outlined {
  font-size: 21px;
  font-weight: 600;
}

.note-editor-title {
  width: calc(100% - 132px);
  min-width: 0;
  height: 64px;
  border: 0;
  border-bottom: 1px solid #edf0f2;
  outline: none;
  background: transparent;
  color: #111827;
  font-size: 20px;
  font-weight: 800;
  line-height: 64px;
  padding: 0 0 0 16px;
}

.note-editor-content {
  width: 100%;
  height: 100%;
  min-height: 0;
  border: 0;
  outline: none;
  background: #fff;
  color: #2f4056;
  font-size: 16px;
  line-height: 1.52;
  padding: 7px 16px;
  resize: none;
}

.note-editor-footer {
  display: flex;
  align-items: center;
  color: #8f96a3;
  font-size: 14px;
  line-height: 38px;
  padding-left: 0;
}

@media (max-width: 760px) {
  .note-detail-window {
    grid-template-columns: 1fr;
    width: calc(100vw - 24px);
    height: calc(100vh - 48px);
  }

  .note-detail-sidebar {
    display: none;
  }

  .note-editor-title {
    width: calc(100% - 118px);
  }

  .note-editor-footer {
    font-size: 13px;
  }
}

/* 统一面板展开动画 */
@keyframes modalFadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes modalZoomIn {
  from {
    transform: scale(0.95);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 200ms;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-fade-enter-active .note-detail-window,
.modal-fade-leave-active .note-detail-window {
  transition:
    transform 220ms cubic-bezier(0.16, 1, 0.3, 1),
    opacity 220ms;
}

.modal-fade-enter-from .note-detail-window {
  transform: scale(0.95);
  opacity: 0;
}

.modal-fade-leave-to .note-detail-window {
  transform: scale(0.95);
  opacity: 0;
}
</style>
