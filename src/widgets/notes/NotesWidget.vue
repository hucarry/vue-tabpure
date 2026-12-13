<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import NotesModal from './components/NotesModal.vue'
import { useNotesEngine } from './composables/useNotesEngine'
import { papers } from './types'
const props = defineProps<{ layoutSize: LayoutSize; widgetId?: string; preview?: boolean }>()
const engine = useNotesEngine(props.widgetId, props.preview)
const { ordered, live, current, loading } = engine
const open = ref(false)
const paper = computed(() => papers[current.value?.color ?? 'cream'])
const more = computed(() => ordered.value.filter((n) => n.id !== current.value?.id).slice(0, 3))
function quickAdd() {
  engine.add()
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
      <header>
        <span class="material-symbols-outlined">edit_note</span><small>{{ live.length }} 条</small
        ><button
          v-if="layoutSize === '2x2' || layoutSize === '2x4'"
          class="widget-action"
          aria-label="快速新建备忘"
          :disabled="loading"
          @click.stop="quickAdd"
        >
          ＋
        </button>
      </header>
      <template v-if="layoutSize === '1x1' || layoutSize === '1x2'">
        <strong v-if="layoutSize === '1x2'">{{ current?.title || '新建备忘' }}</strong
        ><span class="note-rule"></span><span class="note-rule"></span>
      </template>
      <div v-else class="paper-body">
        <div class="summary">
          <strong class="note-row-date">{{
            loading ? '读取中…' : current?.title || (current ? '无标题' : '写下想法')
          }}</strong>
          <p>{{ current?.content || (current ? '暂无正文' : '点击新建备忘') }}</p>
        </div>
        <div v-if="layoutSize === '2x4' && more.length" class="more">
          <strong v-for="entry in more" :key="entry.id"
            >{{ entry.pinned ? '★ ' : '' }}{{ entry.title || '无标题' }}</strong
          >
        </div>
      </div>
    </article>
    <NotesModal v-if="open" v-model="open" :engine="engine" />
  </WidgetShell>
</template>
<style scoped>
.widget-shell .note-widget {
  padding: 13px 15px;
  gap: 8px;
  font-size: 13px;
  line-height: 1.45;
  container-type: size;
}
header {
  display: flex;
  align-items: center;
  gap: 4px;
  font-weight: 700;
  flex: none;
}
header small {
  font-size: 12px;
  white-space: nowrap;
}
header button {
  margin-left: auto;
  cursor: pointer;
  padding: 0 5px;
  background: transparent;
  color: inherit;
  border: none;
  font-size: 19px;
  line-height: 22px;
  border-radius: 7px;
}
header button:hover {
  background: #80808026;
}
.note-rule {
  height: 2px;
  background: currentColor;
  opacity: 0.24;
  border-radius: 2px;
}
.note-rule:last-child {
  width: 72%;
}
.note-widget strong {
  display: block;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-weight: 700;
}
.widget-shell :is(.note-widget-1x1, .note-widget-1x2, .note-widget-2x1) {
  padding: 9px;
  gap: 5px;
  justify-content: center;
}
.note-widget-1x1 header {
  justify-content: center;
}
.note-widget-1x1 header span {
  font-size: 17px;
}
.note-widget-1x1 header small {
  font-size: 11px;
}
.widget-shell .note-widget-1x1 {
  padding: 5px;
}
.paper-body {
  min-height: 0;
  display: flex;
  gap: 14px;
  flex: 1;
}
.summary,
.more {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}
.summary p {
  margin: 4px 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 13px;
  opacity: 0.85;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 5;
  overflow: hidden;
}
.more {
  border-left: 1px solid color-mix(in srgb, currentColor 20%, transparent);
  padding-left: 12px;
}
.more strong {
  font-size: 12px;
  padding: 6px 0;
}
.note-widget-2x1 .note-row-date {
  font-size: 11px;
}
.note-widget-2x1 header {
  justify-content: center;
}
@container (height<38px) {
  .note-rule,
  header small {
    display: none;
  }
  .note-widget-1x2 header {
    display: none;
  }
}
@container (width<38px) {
  header small {
    display: none;
  }
}
</style>
