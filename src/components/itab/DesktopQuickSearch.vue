<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useItabStore } from '../../stores/itab'
import { websiteUrl } from '../../data/websites'
import { safeOpenUrl } from '../../utils/url'
import { useDialogFocus } from './useDialogFocus'
import type { AppLink } from '../../types/itab'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const store = useItabStore()
const { dialogRef, handleDialogKeydown } = useDialogFocus(computed(() => props.open))
const query = ref('')
const selected = ref(0)
const folder = ref('')
const input = ref<HTMLInputElement>()
type Entry = { key: string; label: string; path: string; url?: string; parent: string }
const entries = computed(() => {
  if (!props.open) return []
  const rows: Entry[] = []
  for (const tab of store.sidebarNavItems) {
    function add(link: AppLink, path: string, parent = '') {
      if (link.isAdd) return
      const key = JSON.stringify([tab.id, parent, link.id])
      const url = websiteUrl(link)
      if (url || link.children) rows.push({ key, label: link.label, path, url, parent })
      for (const child of link.children ?? []) add(child, `${path} / ${link.label}`, key)
    }
    for (const link of store.linksByTab[tab.id] ?? []) add(link, tab.label)
  }
  return rows
})
const term = computed(() => query.value.trim().toLowerCase())
const results = computed(() =>
  entries.value.filter((row) => {
    if (folder.value && row.parent !== folder.value) return false
    return (
      row.label.toLowerCase().includes(term.value) || row.url?.toLowerCase().includes(term.value)
    )
  }),
)
function parts(text: string) {
  const i = term.value ? text.toLowerCase().indexOf(term.value) : -1
  return i < 0
    ? [text]
    : [text.slice(0, i), text.slice(i, i + term.value.length), text.slice(i + term.value.length)]
}
function changeFolder(key: string) {
  folder.value = key
  query.value = ''
  input.value?.focus()
}
watch(
  () => props.open,
  (open) => {
    if (!open) {
      folder.value = ''
      query.value = ''
    }
  },
)
watch(results, () => {
  selected.value = 0
  const list = dialogRef.value?.querySelector('#quick-results')
  if (list) list.scrollTop = 0
})
function choose(row?: Entry) {
  if (!row) return
  if (!row.url) return changeFolder(row.key)
  safeOpenUrl(row.url, store.settings.newTabIcon ? '_blank' : '_self')
  emit('close')
}
async function navigate(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'Enter') return choose(results.value[selected.value])
  if (!['ArrowDown', 'ArrowUp'].includes(event.key) || !results.value.length) return
  event.preventDefault()
  const count = results.value.length
  selected.value = (selected.value + (event.key === 'ArrowDown' ? 1 : -1) + count) % count
  await nextTick()
  dialogRef.value?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' })
}
</script>
<template>
  <Teleport to="body">
    <div v-if="open" class="quick-mask" data-desktop-search @click.self="emit('close')">
      <section
        ref="dialogRef"
        class="quick-panel"
        role="dialog"
        aria-modal="true"
        aria-label="快速搜索"
        @keydown="handleDialogKeydown"
        @keydown.esc.stop="!$event.isComposing && emit('close')"
      >
        <header>
          <button v-if="folder" type="button" @click="changeFolder('')">返回</button>
          <span v-else class="material-symbols-outlined" aria-hidden="true">search</span>
          <input
            ref="input"
            v-model="query"
            data-dialog-initial-focus
            role="combobox"
            aria-label="搜索桌面"
            aria-controls="quick-results"
            aria-expanded="true"
            :aria-activedescendant="results.length ? `quick-${selected}` : undefined"
            :placeholder="folder ? '搜索此文件夹' : '搜索网站、网址或文件夹'"
            @keydown="navigate"
          />
          <button type="button" aria-label="关闭快速搜索" @click="emit('close')">Esc</button>
        </header>
        <ul id="quick-results" role="listbox" aria-label="搜索结果">
          <li
            v-for="(row, i) in results"
            :id="`quick-${i}`"
            :key="row.key"
            role="option"
            :aria-selected="selected === i"
            @click="choose(row)"
          >
            <span class="material-symbols-outlined" aria-hidden="true">{{
              row.url ? 'language' : 'folder'
            }}</span>
            <div>
              <p v-for="(text, line) in row.url ? [row.label, row.url] : [row.label]" :key="line">
                <span v-for="(part, n) in parts(text)" :key="n" :class="{ match: n === 1 }">{{
                  part
                }}</span>
              </p>
            </div>
            <small>{{ row.path }}</small>
          </li>
        </ul>
        <footer>
          {{ results.length ? `${results.length} 项 · ↑ ↓ 选择 · Enter 打开` : '没有匹配项' }}
        </footer>
      </section>
    </div>
  </Teleport>
</template>
<style scoped>
.quick-mask {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 12dvh 16px 0;
  background: #08122266;
  backdrop-filter: blur(6px);
}
.quick-panel {
  width: min(580px, 100%);
  background: var(--app-surface-strong);
  color: var(--app-text-primary);
  border: 1px solid var(--app-border);
  border-radius: 20px;
  box-shadow: 0 20px 70px var(--app-shadow);
  overflow: hidden;
}
header,
li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
}
header {
  border-bottom: 1px solid var(--app-border);
}
input,
li div {
  flex: 1;
  min-width: 0;
}
input {
  outline: none;
  font-size: 17px;
  background: transparent;
}
button {
  border: 1px solid var(--app-border);
  border-radius: 7px;
  padding: 3px 8px;
  cursor: pointer;
}
ul {
  max-height: min(52dvh, 480px);
  overflow: auto;
  overscroll-behavior: contain;
  padding: 6px;
}
li {
  border-radius: 12px;
  cursor: pointer;
}
li:hover {
  background: var(--app-surface-soft);
}
li[aria-selected='true'] {
  background: rgb(var(--theme-accent-rgb) / 0.2);
}
p,
small {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
small {
  max-width: 35%;
}
p + p,
small,
footer,
button {
  font-size: 12px;
  color: var(--app-text-secondary);
}
footer {
  padding: 10px 20px;
  border-top: 1px solid var(--app-border);
}
.match {
  background: #ffbf0040;
  color: var(--app-text-primary);
  font-weight: 600;
}
</style>
