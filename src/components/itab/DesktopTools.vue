<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useItabStore } from '../../stores/itab'
import { layoutSizeMap } from '../../constants/itab'
import type { LayoutSize, TabId } from '../../types/itab'
import { websiteUrl } from '../../data/websites'
import { safeOpenUrl } from '../../utils/url'
import { useDialogFocus } from './useDialogFocus'
import WebsiteIcon from './WebsiteIcon.vue'

const store = useItabStore()
const selected = defineModel<string[]>('selected', { required: true })
const folderId = defineModel<string>('folderId', { required: true })
withDefaults(defineProps<{ canUndoLayout?: boolean; canRedoLayout?: boolean }>(), {
  canUndoLayout: false,
  canRedoLayout: false,
})
const emit = defineEmits<{ undoLayout: []; redoLayout: [] }>()
const items = computed(() => (store.linksByTab[store.activeTab] ?? []).filter((l) => !l.isAdd))
const folders = computed(() => items.value.filter((l) => l.children))
const folder = computed(() => folders.value.find((l) => l.id === folderId.value))
const canGroup = computed(
  () => selected.value.length > 0 && !folders.value.some((f) => selected.value.includes(f.id)),
)
const destination = ref<TabId | ''>('')
const existing = ref('')
const size = ref<LayoutSize | ''>('')
const creating = ref(false)
const name = ref('')
const folderQuery = ref('')
const folderDestination = ref<TabId | ''>('')
const folderChildren = computed(() =>
  (folder.value?.children ?? []).filter((link) =>
    `${link.label} ${websiteUrl(link) ?? ''}`
      .toLowerCase()
      .includes(folderQuery.value.trim().toLowerCase()),
  ),
)
const dialogOpen = computed(() => creating.value || !!folder.value)
const { dialogRef, handleDialogKeydown } = useDialogFocus(dialogOpen)
watch(
  folder,
  (f) => {
    name.value = f?.label ?? ''
    folderQuery.value = ''
    folderDestination.value = ''
  },
  { immediate: true },
)
watch(
  () => store.activeTab,
  () => {
    close()
    clear()
  },
)
watch(
  () => store.isEditingHomepage,
  (editing) => {
    if (!editing) {
      clear()
      creating.value = false
    }
  },
)
watch(items, (list) => {
  selected.value = selected.value.filter((id) => list.some((item) => item.id === id))
})
function clear() {
  selected.value = []
  destination.value = ''
  size.value = ''
  existing.value = ''
}
function close() {
  folderId.value = ''
  creating.value = false
  name.value = ''
}
function startFolder() {
  name.value = ''
  creating.value = true
}
function saveFolder() {
  if (!name.value.trim()) return
  if (creating.value) {
    store.createFolder(store.activeTab, selected.value, name.value)
    clear()
  } else if (folder.value) store.renameFolder(store.activeTab, folder.value.id, name.value)
  close()
}
function remove() {
  if (!window.confirm(`删除选中的 ${selected.value.length} 个图标？选中的文件夹及其内容也会删除。`))
    return
  store.deleteLinks(store.activeTab, selected.value)
  clear()
}
function move() {
  if (destination.value && !store.layoutLocked) {
    store.saveLayoutRecoveryPoint(store.activeTab, '移动前自动保存')
    store.saveLayoutRecoveryPoint(destination.value, '接收移动前')
    store.moveLinks(store.activeTab, selected.value, destination.value)
    clear()
  }
}
function resize() {
  if (size.value) {
    store.resizeLinks(store.activeTab, selected.value, size.value)
    size.value = ''
  }
}
function group() {
  if (existing.value) {
    store.addToFolder(store.activeTab, selected.value, existing.value)
    clear()
  }
}
function moveFolder() {
  if (!folder.value || !folderDestination.value || store.layoutLocked) return
  store.moveLinks(store.activeTab, [folder.value.id], folderDestination.value)
  close()
}
function reorderChild(id: string, delta: number) {
  if (!folder.value?.children) return
  const list = folder.value.children
  const index = list.findIndex((link) => link.id === id)
  if (index < 0 || !list[index + delta]) return
  list.splice(index + delta, 0, ...list.splice(index, 1))
}
function extract(id?: string) {
  if (!folder.value) return
  store.extractFromFolder(store.activeTab, folder.value.id, id)
  if (!folder.value) close()
}
</script>
<template>
  <Teleport to="body">
    <div
      v-if="store.isEditingHomepage && !dialogOpen"
      class="desktop-tools tools-bar"
      role="group"
      aria-label="批量管理图标"
      @click.stop
    >
      <button
        type="button"
        :aria-pressed="store.layoutLocked"
        @click="store.layoutLocked = !store.layoutLocked"
      >
        {{ store.layoutLocked ? '解锁布局' : '锁定布局' }}
      </button>
      <button
        type="button"
        :aria-pressed="store.freeLayout"
        :disabled="store.layoutLocked"
        title="开启后拖到空位可保留间隔，关闭后按顺序插入"
        @click="store.freeLayout = !store.freeLayout"
      >
        {{ store.freeLayout ? '自由留白' : '紧凑排列' }}
      </button>
      <span aria-live="polite">已选 {{ selected.length }} 项</span>
      <button
        type="button"
        aria-label="撤销布局调整"
        title="撤销布局调整（Ctrl/⌘+Z）"
        :disabled="store.layoutLocked || !$props.canUndoLayout"
        @click="emit('undoLayout')"
      >
        <span class="material-symbols-outlined" aria-hidden="true">undo</span>
      </button>
      <button
        type="button"
        aria-label="重做布局调整"
        title="重做布局调整（Ctrl/⌘+Shift+Z）"
        :disabled="store.layoutLocked || !$props.canRedoLayout"
        @click="emit('redoLayout')"
      >
        <span class="material-symbols-outlined" aria-hidden="true">redo</span>
      </button>
      <button
        @click="selected.length === items.length ? clear() : (selected = items.map((i) => i.id))"
      >
        {{ selected.length === items.length ? '取消全选' : '全选' }}
      </button>
      <button :disabled="!canGroup" @click="startFolder">新建文件夹</button>
      <select
        v-if="folders.length"
        v-model="existing"
        aria-label="加入文件夹"
        :disabled="!canGroup"
        @change="group"
      >
        <option value="" disabled>加入文件夹</option>
        <option v-for="f in folders" :key="f.id" :value="f.id">{{ f.label }}</option>
      </select>
      <select
        v-model="destination"
        aria-label="移动到频道"
        :disabled="store.layoutLocked || !selected.length || store.sidebarNavItems.length < 2"
        @change="move"
      >
        <option value="" disabled>移动到频道</option>
        <option
          v-for="n in store.sidebarNavItems.filter((n) => n.id !== store.activeTab)"
          :key="n.id"
          :value="n.id"
        >
          {{ n.label }}
        </option>
      </select>
      <select
        v-model="size"
        aria-label="批量调整尺寸"
        :disabled="store.layoutLocked || !selected.length"
        @change="resize"
      >
        <option value="" disabled>调整尺寸</option>
        <option v-for="(_, key) in layoutSizeMap" :key="key" :value="key">{{ key }}</option>
      </select>
      <button class="danger" :disabled="!selected.length" @click="remove">删除</button>
      <button class="primary" @click="store.isEditingHomepage = false">完成</button>
    </div>
    <div
      v-if="dialogOpen"
      class="desktop-tools folder-backdrop"
      @click.self="close"
      @keydown.stop="handleDialogKeydown"
      @keydown.esc.stop="close"
      @contextmenu.prevent
    >
      <section
        ref="dialogRef"
        class="folder-dialog"
        role="dialog"
        aria-modal="true"
        :aria-label="folder?.label ?? '新建文件夹'"
        tabindex="-1"
      >
        <header>
          <strong>{{ creating ? '新建文件夹' : folder?.label }}</strong
          ><button aria-label="关闭文件夹" @click="close">关闭</button>
        </header>
        <form @submit.prevent="saveFolder">
          <input
            v-model="name"
            data-dialog-initial-focus
            maxlength="40"
            aria-label="文件夹名称"
            placeholder="输入文件夹名称"
          />
          <button class="primary" :disabled="!name.trim()">
            {{ creating ? '创建' : '重命名' }}
          </button>
        </form>
        <template v-if="folder">
          <input v-model="folderQuery" aria-label="搜索文件夹内网站" placeholder="搜索名称或网址" />
          <div class="folder-transfer">
            <select
              v-model="folderDestination"
              aria-label="文件夹目标频道"
              :disabled="store.layoutLocked"
            >
              <option value="" disabled>移动整个文件夹到…</option>
              <option
                v-for="tab in store.sidebarNavItems.filter((tab) => tab.id !== store.activeTab)"
                :key="tab.id"
                :value="tab.id"
              >
                {{ tab.label }}
              </option>
            </select>
            <button
              type="button"
              :disabled="store.layoutLocked || !folderDestination"
              @click="moveFolder"
            >
              移动文件夹
            </button>
          </div>
          <p v-if="!folderChildren.length">没有匹配的网站</p>
          <div class="folder-list">
            <div v-for="(link, index) in folderChildren" :key="link.id" class="folder-row">
              <button
                class="folder-website"
                :title="websiteUrl(link)"
                @click="
                  safeOpenUrl(websiteUrl(link), store.settings.newTabIcon ? '_blank' : '_self')
                "
              >
                <WebsiteIcon
                  class="child-icon"
                  :image="link.image"
                  :image-fit="link.imageFit"
                  :image-bg-color="link.imageBgColor || '#526387'"
                  :label="link.label"
                  :symbol="link.symbol"
                  :icon-text="link.iconText"
                />
                <span>{{ link.label }}</span>
              </button>
              <button
                type="button"
                :disabled="!!folderQuery || index === 0"
                :aria-label="`上移${link.label}`"
                @click="reorderChild(link.id, -1)"
              >
                ↑
              </button>
              <button
                type="button"
                :disabled="!!folderQuery || index === folderChildren.length - 1"
                :aria-label="`下移${link.label}`"
                @click="reorderChild(link.id, 1)"
              >
                ↓
              </button>
              <button :aria-label="`将${link.label}移出文件夹`" @click="extract(link.id)">
                移出
              </button>
            </div>
          </div>
          <button @click="extract()">解散文件夹并保留网站</button>
        </template>
      </section>
    </div>
  </Teleport>
</template>
<style scoped>
.desktop-tools {
  color: #f8fafc;
  font-size: 14px;
  line-height: 1.4;
  color-scheme: dark;
  position: fixed;
  z-index: 100000;
}
.tools-bar,
.folder-dialog {
  background: rgba(21, 29, 43, 0.96);
  border: 1px solid #ffffff26;
  border-radius: 20px;
  box-shadow: 0 14px 56px #0004;
  backdrop-filter: blur(22px);
}
.tools-bar {
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  padding: 10px 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: center;
  width: max-content;
  max-width: 94vw;
}
.tools-bar > span {
  padding: 0 6px;
  white-space: nowrap;
}
.desktop-tools :is(button, input, select) {
  border: 1px solid transparent;
  border-radius: 10px;
  padding: 8px 12px;
  font: inherit;
  color: inherit;
  background: #ffffff10;
  cursor: pointer;
  max-width: 100%;
}
.desktop-tools :is(button, select):disabled {
  opacity: 0.45;
  cursor: default;
}
.desktop-tools :is(button, select):enabled:hover {
  background: #ffffff24;
}
.desktop-tools option {
  background: #1e293b;
  color: white;
}
.desktop-tools .primary {
  background: #2563eb;
}
.desktop-tools .primary:enabled:hover {
  background: #1d4ed8;
}
.desktop-tools .danger {
  color: #fecaca;
}
.folder-transfer {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.folder-backdrop {
  inset: 0;
  background: #0f172a55;
  display: grid;
  place-items: center;
}
.folder-dialog {
  width: min(440px, 92vw);
  max-height: 85dvh;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow: auto;
}
.folder-dialog :is(header, form, .folder-row, .folder-website) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.folder-dialog strong {
  font-size: 18px;
  overflow-wrap: anywhere;
}
.folder-dialog input {
  cursor: text;
  min-width: 0;
  flex: 1;
  border-color: #ffffff30;
}
.folder-list {
  overflow: auto;
  display: grid;
  gap: 6px;
}
.folder-row .folder-website {
  min-width: 0;
  flex: 1;
  justify-content: flex-start;
  background: transparent;
  text-align: left;
}
.folder-website span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.folder-website .child-icon {
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 10px;
}
</style>
