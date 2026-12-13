<script setup lang="ts">
import { computed, ref } from 'vue'
import { papers, type NoteEntry } from '../types'
const props = defineProps<{ note: NoteEntry; readonly: boolean }>()
const emit = defineEmits<{
  change: [changes: Partial<Pick<NoteEntry, 'title' | 'content' | 'color'>>]
  save: []
  restore: []
  erase: []
}>()
const title = computed({
  get: () => props.note.title,
  set: (value) => emit('change', { title: value }),
})
const content = computed({
  get: () => props.note.content,
  set: (value) => emit('change', { content: value }),
})
const input = ref<HTMLInputElement>()
const message = ref('')
const count = computed(() => Array.from(content.value).length)
const text = computed(() => [title.value, content.value].filter(Boolean).join('\n\n'))
defineExpose({ focus: () => input.value?.select() })
async function copy() {
  try {
    await navigator.clipboard.writeText(text.value)
    message.value = '已复制全文'
  } catch {
    message.value = '无法复制，请手动选择正文复制'
  }
}
function download(format: 'txt' | 'md') {
  const data = format === 'md' && title.value ? '# ' + text.value : text.value
  const url = URL.createObjectURL(
    new Blob([data], {
      type: format === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8',
    }),
  )
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${
    title.value
      .trim()
      .replace(/[\\/:*?"<>|]/g, '_')
      .slice(0, 80) || '备忘录'
  }.${format}`
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>
<template>
  <section class="organizer editor">
    <nav v-if="!readonly" aria-label="便签配色">
      <button
        v-for="([name, bg], key) in papers"
        :key="key"
        class="swatch"
        :style="{ background: bg }"
        :aria-label="name"
        :title="name"
        :aria-pressed="note.color === key"
        @click="emit('change', { color: key })"
      ></button>
    </nav>
    <nav v-else>
      <button @click="emit('restore')">恢复备忘</button
      ><button @click="emit('erase')">永久删除</button>
    </nav>
    <input
      ref="input"
      class="note-editor-title"
      aria-label="备忘录标题"
      placeholder="无标题"
      v-model="title"
      :readonly="readonly"
    />
    <textarea
      class="note-editor-content"
      aria-label="备忘录内容"
      placeholder="写点什么…"
      v-model="content"
      :readonly="readonly"
    />
    <small role="status">{{ message }}</small>
    <footer>
      <span>{{ count }} 字</span><button @click="copy">复制全文</button
      ><button @click="download('txt')">TXT</button><button @click="download('md')">Markdown</button
      ><button v-if="!readonly" @click="emit('save')">保存</button>
    </footer>
    <small>创建于 {{ note.createdAt }} · 最后修改 {{ note.updatedAt }}</small>
  </section>
</template>
<style scoped src="../../organizer.css"></style>
<style scoped>
.editor {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: clamp(14px, 3vw, 34px);
  overflow: auto;
}
.editor :is(nav, footer) {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.editor button {
  font-size: 13px;
  padding: 6px 10px;
  background: #8080801a;
}
.editor .swatch {
  border-radius: 50%;
  padding: 0;
  width: 21px;
  height: 21px;
  border: 1px solid #80808066;
}
.editor .swatch[aria-pressed='true'] {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.editor input.note-editor-title,
.editor textarea {
  background: none;
  color: inherit;
  border: none;
  border-radius: 6px;
  padding: 5px;
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  font: inherit;
}
.editor input.note-editor-title {
  font-size: 24px;
  font-weight: 700;
}
.editor textarea {
  flex: 1;
  min-height: 110px;
  resize: none;
  line-height: 1.8;
  font-size: 16px;
  user-select: text;
}
.editor :is(textarea, input)::placeholder {
  color: inherit;
  opacity: 0.55;
}
.editor footer {
  border-top: 1px solid #80808042;
  padding-top: 12px;
}
.editor footer span {
  margin-right: auto;
}
.editor small {
  font-size: 12px;
  opacity: 0.8;
}
.editor small:empty {
  display: none;
}
@media (max-width: 760px) {
  .editor {
    gap: 6px;
    flex: 1;
    min-height: 270px;
  }
  .editor button {
    padding: 5px 6px;
  }
  .editor input.note-editor-title {
    font-size: 18px;
  }
}
</style>
