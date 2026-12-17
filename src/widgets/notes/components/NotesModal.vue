<script setup lang="ts">
import { ref, nextTick } from 'vue'
import WidgetDialog from '../../../components/itab/WidgetDialog.vue'
import type { NotesEngine } from '../composables/useNotesEngine'
import { papers, type NoteEntry } from '../types'
import NotesEditor from './NotesEditor.vue'
const props = defineProps<{ engine: NotesEngine }>()
const open = defineModel<boolean>({ required: true })
const {
  active,
  visible,
  trash,
  deleted,
  search,
  newest,
  loading,
  status,
  flush,
  select,
  add,
  update,
  remove,
  restore,
  purge,
} = props.engine
const editor = ref<InstanceType<typeof NotesEditor>>()
function create() {
  if (loading.value) return
  add()
  void nextTick(() => editor.value?.focus())
}
function toggleTrash() {
  search.value = ''
  trash.value = !trash.value
}
function erase(note: NoteEntry) {
  if (window.confirm('永久删除这条备忘？此操作无法撤销。')) purge(note)
}
function close() {
  search.value = ''
  trash.value = false
  void flush()
}
function shortcuts(event: KeyboardEvent) {
  if (event.isComposing || !(event.ctrlKey || event.metaKey) || event.altKey) return
  const key = event.key.toLowerCase()
  if (key === 's' || key === 'n') {
    event.preventDefault()
    if (key === 's') void flush()
    else create()
  }
}
</script>
<template>
  <WidgetDialog v-model="open" size="xl" title="备忘录" @close="close" @shortcut="shortcuts">
    <template #header
      ><strong>备忘录</strong><span role="status" class="note-status">{{ status }}</span
      ><button v-if="status === '保存失败'" @click="flush">重试</button></template
    >
    <div class="organizer notes-window">
      <aside>
        <div class="note-tools">
          <button class="note-add-btn primary" :disabled="loading" @click="create">＋ 新建</button
          ><button :aria-pressed="trash" @click="toggleTrash">
            {{ trash ? '返回列表' : `回收站 ${deleted.length}` }}
          </button>
        </div>
        <input type="search" v-model="search" placeholder="搜索标题或正文" aria-label="搜索备忘" />
        <button v-if="!trash" class="sort" @click="newest = !newest">
          {{ newest ? '按更新时间 ↓' : '按添加顺序' }} · 置顶优先
        </button>
        <div class="note-list">
          <div
            v-for="note in visible"
            :key="note.id"
            class="note-list-card"
            :class="{ active: active?.id === note.id }"
          >
            <button class="entry" @click="select(note.id)">
              <span class="note-entry-head">
                <i
                  class="note-color-dot"
                  :style="{ background: papers[note.color][1] }"
                  aria-hidden="true"
                />
                <strong>{{ note.title || '无标题' }}</strong>
              </span>
              <small>{{ note.content || '暂无正文' }}</small>
            </button>
            <template v-if="!trash">
              <button
                class="note-list-action-btn"
                :aria-label="note.pinned ? '取消置顶' : '置顶备忘'"
                :aria-pressed="note.pinned"
                @click="update(note, { pinned: !note.pinned })"
              >
                <span class="material-symbols-outlined">push_pin</span>
              </button>
              <button class="note-list-action-btn" aria-label="删除备忘" @click="remove(note)">
                <span class="material-symbols-outlined">delete_outline</span>
              </button>
            </template>
          </div>
        </div>
      </aside>
      <p v-if="loading" class="empty">正在读取备忘…</p>
      <NotesEditor
        v-else-if="active"
        ref="editor"
        :key="active.id"
        :note="active"
        :readonly="trash"
        :style="{ background: papers[active.color][1], color: papers[active.color][2] }"
        @change="update(active!, $event)"
        @save="flush"
        @restore="restore(active!)"
        @erase="erase(active!)"
      />
      <p v-else class="empty">
        {{ search ? '没有匹配的备忘' : trash ? '回收站是空的' : '点击「新建」记下第一个想法' }}
      </p>
    </div>
  </WidgetDialog>
</template>
<style scoped src="../../organizer.css"></style>
<style scoped>
.note-status {
  font-size: 12px;
  color: var(--app-text-secondary);
  margin-left: auto;
}
.notes-window {
  display: grid;
  grid-template-columns: minmax(205px, 28%) minmax(0, 1fr);
  flex: 1;
  min-height: 0;
}
aside {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  overflow: auto;
  border-right: 1px solid var(--app-border);
}
.note-tools {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: space-between;
}
.note-tools button {
  padding: 7px 10px;
  font-size: 13px;
}
.notes-window .sort {
  font-size: 12px;
  text-align: left;
  color: var(--app-text-secondary);
  background: none;
  padding: 4px;
}
.note-list {
  overflow: auto;
  min-height: 75px;
}
.note-list-card {
  display: flex;
  align-items: center;
  padding: 6px;
  border-radius: 12px;
  margin-bottom: 5px;
  border: 1px solid transparent;
  transition: background-color 0.16s ease, border-color 0.16s ease, transform 0.14s ease;
}
.note-list-card:hover {
  background: color-mix(in srgb, var(--app-text-primary) 5%, transparent);
}
.note-list-card.active {
  background: color-mix(in srgb, var(--theme-accent) 12%, transparent);
  border-color: var(--theme-accent);
}
.note-list-card button {
  background: none;
  padding: 5px;
}
.note-entry-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.note-color-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  border: 1px solid rgba(0, 0, 0, 0.15);
}
.entry {
  flex: 1;
  min-width: 0;
  text-align: left;
}
.entry :is(strong, small) {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.entry small {
  margin-top: 4px;
  color: var(--app-text-secondary);
}
.note-list-action-btn span {
  font-size: 17px;
  vertical-align: middle;
}
@media (max-width: 760px) {
  .notes-window {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - 115px);
    flex: auto;
    overflow: auto;
  }
  aside {
    display: grid;
    grid-template-columns: 1fr 1fr;
    flex: none;
    padding: 10px;
    gap: 5px;
  }
  .note-list {
    grid-column: 1/-1;
    display: flex;
    gap: 6px;
    min-height: 0;
  }
  .note-list-card {
    min-width: 200px;
    margin: 0;
    padding: 2px;
  }
  .notes-window .sort {
    grid-column: 1/-1;
  }
  .note-tools {
    gap: 3px;
    justify-content: start;
  }
  .note-tools button {
    padding: 6px;
    font-size: 12px;
  }
  aside input {
    min-width: 0;
  }
}
</style>
