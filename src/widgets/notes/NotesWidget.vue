<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import NotesModal from './components/NotesModal.vue'
import { useNotesEngine } from './composables/useNotesEngine'
import { papers, type Paper } from './types'

const props = defineProps<{ layoutSize: LayoutSize; widgetId?: string; preview?: boolean }>()
const engine = useNotesEngine(props.widgetId, props.preview)
const { ordered, live, current, loading } = engine
const open = ref(false)

const headerThemes: Record<Paper, { bg: string; fg: string }> = {
  cream: { bg: 'linear-gradient(180deg, #f9d048 0%, #eab308 100%)', fg: '#3b2905' },
  mint: { bg: 'linear-gradient(180deg, #52d198 0%, #2ab377 100%)', fg: '#0a2d1e' },
  sky: { bg: 'linear-gradient(180deg, #5eb8ff 0%, #3194ea 100%)', fg: '#09243d' },
  rose: { bg: 'linear-gradient(180deg, #fb8da6 0%, #e66080 100%)', fg: '#420c1b' },
  lilac: { bg: 'linear-gradient(180deg, #b594ff 0%, #8e66eb 100%)', fg: '#231144' },
  night: { bg: 'linear-gradient(180deg, #35475e 0%, #273548 100%)', fg: '#f1f5f9' },
  glass: { bg: 'color-mix(in srgb, var(--theme-accent, #eab308) 82%, transparent)', fg: '#ffffff' },
}

const activeColor = computed<Paper>(() => current.value?.color ?? 'cream')
const paper = computed(() => papers[activeColor.value])
const headerTheme = computed(() => headerThemes[activeColor.value])
const more = computed(() => ordered.value.filter((n) => n.id !== current.value?.id).slice(0, 3))

function formatShortDate(raw?: string) {
  if (!raw) return ''
  return raw.slice(5, 16)
}

function quickAdd() {
  engine.add()
  show()
}

function openEntry(id: string) {
  engine.select(id)
  show()
}

function show() {
  if (!props.preview) open.value = true
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" title="备忘录" @click="show" @dblclick="show">
    <article
      class="note-widget"
      :class="`note-widget-${layoutSize}`"
      :style="{ background: paper[1], color: paper[2] }"
      :tabindex="preview ? -1 : 0"
      aria-label="打开备忘录"
      @keydown.enter.self.prevent="show"
      @keydown.space.self.prevent="show"
    >
      <header
        class="note-ios-bar"
        :style="{ background: headerTheme.bg, color: headerTheme.fg }"
      >
        <span class="material-symbols-outlined note-bar-icon" aria-hidden="true">edit_note</span>
        <span v-if="layoutSize === '1x2' || layoutSize === '2x2' || layoutSize === '2x4'" class="note-bar-title">
          备忘录
        </span>
        <small class="note-bar-count">{{ live.length }} 条</small>
        <button
          v-if="layoutSize === '2x2' || layoutSize === '2x4'"
          class="widget-action"
          type="button"
          aria-label="快速新建备忘"
          :disabled="loading"
          @click.stop="quickAdd"
        >
          ＋
        </button>
      </header>

      <div v-if="layoutSize === '1x1' || layoutSize === '1x2'" class="note-paper-area note-compact-area">
        <strong v-if="layoutSize === '1x2'" class="note-compact-title">
          {{ current?.title || '新建备忘' }}
        </strong>
        <span class="note-rule" />
        <span class="note-rule" />
      </div>

      <div v-else class="note-paper-area paper-body">
        <div class="summary">
          <div class="note-summary-head">
            <span v-if="current?.pinned" class="note-pin-badge" aria-label="已置顶">★</span>
            <strong class="note-row-date">{{
              loading ? '读取中…' : current?.title || (current ? '无标题' : '写下想法')
            }}</strong>
          </div>
          <p class="note-summary-text">
            {{ current?.content || (current ? '暂无正文' : '点击新建备忘') }}
          </p>
          <span v-if="current?.updatedAt && layoutSize !== '2x1'" class="note-updated-meta">
            {{ formatShortDate(current.updatedAt) }}
          </span>
        </div>

        <div v-if="layoutSize === '2x4' && more.length" class="more">
          <button
            v-for="entry in more"
            :key="entry.id"
            type="button"
            class="note-more-item"
            @click.stop="openEntry(entry.id)"
          >
            <strong class="note-more-title">
              {{ entry.pinned ? '★ ' : '' }}{{ entry.title || '无标题' }}
            </strong>
            <span class="note-more-snippet">{{ entry.content || '暂无正文' }}</span>
          </button>
        </div>
      </div>
    </article>

    <NotesModal v-if="open" v-model="open" :engine="engine" />
  </WidgetShell>
</template>

<style scoped>
.widget-shell .note-widget {
  display: flex;
  flex-direction: column;
  padding: 0;
  gap: 0;
  font-size: 13px;
  line-height: 1.45;
  container-type: size;
  cursor: pointer;
  user-select: none;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease;
}

.widget-shell .note-widget:active {
  transform: scale(0.985);
}

.note-ios-bar {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 12px;
  font-weight: 700;
  flex: none;
  box-shadow: inset 0 -1px 0 rgba(0, 0, 0, 0.08);
}

.note-bar-icon {
  font-size: 17px;
  line-height: 1;
}

.note-bar-title {
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.01em;
}

.note-ios-bar small {
  font-size: 11px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.28);
  white-space: nowrap;
}

.note-ios-bar button {
  margin-left: auto;
  cursor: pointer;
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  background: rgba(255, 255, 255, 0.3);
  color: inherit;
  border: none;
  font-size: 16px;
  font-weight: 700;
  line-height: 1;
  border-radius: 999px;
  transition: transform 0.16s ease, background-color 0.16s ease;
}

.note-ios-bar button:hover {
  background: rgba(255, 255, 255, 0.46);
  transform: scale(1.06);
}

.note-ios-bar button:active {
  transform: scale(0.92);
}

.note-paper-area {
  flex: 1;
  min-height: 0;
  background-image: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent 21px,
    color-mix(in srgb, currentColor 7%, transparent) 21px,
    color-mix(in srgb, currentColor 7%, transparent) 22px
  );
}

.note-compact-area {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  padding: 8px 11px;
  background-image: none;
}

.note-compact-title {
  display: block;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 12.5px;
  font-weight: 700;
}

.note-rule {
  height: 2px;
  background: currentColor;
  opacity: 0.24;
  border-radius: 2px;
}

.note-rule:last-child {
  width: 70%;
}

/* 1x1 */
.note-widget-1x1 .note-ios-bar {
  padding: 4px 6px;
  justify-content: center;
  gap: 3px;
}

.note-widget-1x1 .note-bar-icon {
  font-size: 15px;
}

.note-widget-1x1 .note-bar-count {
  font-size: 10px;
  padding: 0 4px;
}

.note-widget-1x1 .note-compact-area {
  padding: 6px 10px;
  gap: 5px;
}

/* 1x2 */
.note-widget-1x2 .note-ios-bar {
  padding: 5px 11px;
}

.note-widget-1x2 .note-compact-area {
  padding: 6px 12px;
  gap: 4px;
}

/* 2x1 */
.note-widget-2x1 .note-ios-bar {
  padding: 5px 8px;
  justify-content: center;
}

.note-widget-2x1 .paper-body {
  padding: 9px 10px;
}

.note-widget-2x1 .note-row-date {
  font-size: 12px;
}

.note-widget-2x1 .note-summary-text {
  -webkit-line-clamp: 4;
  font-size: 12px;
}

/* 2x2 & 2x4 */
.paper-body {
  display: flex;
  gap: 12px;
  padding: 11px 14px;
}

.summary,
.more {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.note-summary-head {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.note-pin-badge {
  font-size: 11px;
  line-height: 1;
  opacity: 0.85;
  flex-shrink: 0;
}

.note-row-date {
  display: block;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-weight: 700;
  font-size: 13.5px;
}

.note-summary-text {
  margin: 4px 0 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 12.5px;
  line-height: 22px;
  opacity: 0.84;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  overflow: hidden;
}

.note-widget-2x4 .note-summary-text {
  -webkit-line-clamp: 5;
}

.note-updated-meta {
  margin-top: auto;
  padding-top: 4px;
  font-size: 10.5px;
  opacity: 0.52;
}

.more {
  border-left: 1px dashed color-mix(in srgb, currentColor 20%, transparent);
  padding-left: 12px;
  gap: 4px;
  justify-content: flex-start;
}

.note-more-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  padding: 5px 7px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.16s ease, transform 0.14s ease;
}

.note-more-item:hover {
  background: color-mix(in srgb, currentColor 9%, transparent);
}

.note-more-item:active {
  transform: scale(0.98);
}

.note-more-title {
  display: block;
  width: 100%;
  font-size: 12px;
  font-weight: 600;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.note-more-snippet {
  display: block;
  width: 100%;
  font-size: 11px;
  opacity: 0.65;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

@container (height < 38px) {
  .note-rule,
  .note-ios-bar small {
    display: none;
  }
  .note-widget-1x2 .note-ios-bar {
    display: none;
  }
}

@container (width < 38px) {
  .note-ios-bar small {
    display: none;
  }
}
</style>
