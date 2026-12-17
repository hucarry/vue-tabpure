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
const showManage = ref(false)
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
    showManage.value = false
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
function commitFolderName() {
  if (!folder.value) return
  const trimmed = name.value.trim()
  if (!trimmed) {
    name.value = folder.value.label
    return
  }
  if (trimmed !== folder.value.label) store.renameFolder(store.activeTab, folder.value.id, trimmed)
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
        v-if="creating"
        ref="dialogRef"
        class="folder-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="新建文件夹"
        tabindex="-1"
      >
        <header>
          <strong>新建文件夹</strong>
          <button aria-label="关闭文件夹" @click="close">关闭</button>
        </header>
        <form @submit.prevent="saveFolder">
          <input
            v-model="name"
            data-dialog-initial-focus
            maxlength="40"
            aria-label="文件夹名称"
            placeholder="输入文件夹名称"
          />
          <button class="primary" :disabled="!name.trim()">创建</button>
        </form>
      </section>
      <section
        v-else-if="folder"
        ref="dialogRef"
        data-dialog-initial-focus
        class="ios-folder-stage"
        role="dialog"
        aria-modal="true"
        :aria-label="folder.label"
        tabindex="-1"
        @click.self="close"
      >
        <input
          v-model="name"
          class="ios-folder-title"
          maxlength="40"
          aria-label="文件夹名称"
          placeholder="文件夹"
          @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
          @blur="commitFolderName"
        />
        <div class="ios-folder-card">
          <button
            type="button"
            class="ios-folder-more"
            :aria-expanded="showManage"
            aria-label="管理文件夹"
            title="搜索、移动或解散文件夹"
            @click="showManage = !showManage"
          >
            <span class="material-symbols-outlined" aria-hidden="true">more_horiz</span>
          </button>
          <div v-if="showManage" class="ios-folder-manage">
            <input
              v-model="folderQuery"
              aria-label="搜索文件夹内网站"
              placeholder="搜索名称或网址"
            />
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
              <button type="button" class="danger" @click="extract()">解散文件夹并保留网站</button>
            </div>
          </div>
          <p v-if="!folderChildren.length" class="ios-folder-empty">没有匹配的网站</p>
          <div v-else class="ios-folder-grid">
            <div v-for="(link, index) in folderChildren" :key="link.id" class="ios-folder-item">
              <button
                type="button"
                class="ios-folder-tile"
                :title="websiteUrl(link)"
                @click="
                  safeOpenUrl(websiteUrl(link), store.settings.newTabIcon ? '_blank' : '_self')
                "
              >
                <WebsiteIcon
                  class="ios-folder-icon"
                  :image="link.image"
                  :image-fit="link.imageFit"
                  :image-bg-color="link.imageBgColor || '#526387'"
                  :label="link.label"
                  :symbol="link.symbol"
                  :icon-text="link.iconText"
                />
                <span class="ios-folder-label">{{ link.label }}</span>
              </button>
              <button
                type="button"
                class="ios-folder-remove"
                :aria-label="`将${link.label}移出文件夹`"
                title="移出文件夹"
                @click.stop="extract(link.id)"
              >
                <span class="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
              <div v-if="showManage && !folderQuery" class="ios-folder-order">
                <button
                  type="button"
                  :disabled="index === 0"
                  :aria-label="`前移${link.label}`"
                  @click.stop="reorderChild(link.id, -1)"
                >
                  ←
                </button>
                <button
                  type="button"
                  :disabled="index === folderChildren.length - 1"
                  :aria-label="`后移${link.label}`"
                  @click.stop="reorderChild(link.id, 1)"
                >
                  →
                </button>
              </div>
            </div>
          </div>
        </div>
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
  background: rgba(15, 23, 42, 0.34);
  backdrop-filter: blur(28px);
  -webkit-backdrop-filter: blur(28px);
  display: grid;
  place-items: center;
  animation: folder-fade-in 180ms ease-out;
}
@keyframes folder-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes folder-pop-in {
  from {
    opacity: 0;
    transform: scale(0.94);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
.ios-folder-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  max-width: 92vw;
  outline: none;
  animation: folder-pop-in 200ms cubic-bezier(0.16, 1, 0.3, 1);
}
.desktop-tools .ios-folder-title {
  width: min(420px, 80vw);
  text-align: center;
  font-size: 26px;
  font-weight: 500;
  color: #ffffff;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.25);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 14px;
  padding: 6px 14px;
  cursor: text;
  transition:
    background-color 150ms ease,
    border-color 150ms ease;
}
.desktop-tools .ios-folder-title:hover {
  background: rgba(255, 255, 255, 0.12);
}
.desktop-tools .ios-folder-title:focus,
.desktop-tools .ios-folder-title:focus-visible {
  outline: none !important;
  box-shadow: none;
  background: rgba(255, 255, 255, 0.16);
  border-color: rgba(255, 255, 255, 0.28);
}
.ios-folder-card {
  position: relative;
  width: min(820px, 88vw);
  min-height: 240px;
  max-height: 68dvh;
  padding: 34px 38px;
  border-radius: 36px;
  background: rgba(255, 255, 255, 0.56);
  backdrop-filter: blur(36px) saturate(150%);
  -webkit-backdrop-filter: blur(36px) saturate(150%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.45),
    0 24px 64px rgba(0, 0, 0, 0.24);
  overflow-y: auto;
  scrollbar-width: none;
}
.ios-folder-card::-webkit-scrollbar {
  display: none;
}
.desktop-tools .ios-folder-more {
  position: absolute;
  top: 14px;
  right: 16px;
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: rgba(15, 23, 42, 0.08);
  color: rgba(15, 23, 42, 0.65);
  opacity: 0.45;
  transition:
    opacity 150ms ease,
    background-color 150ms ease;
}
.ios-folder-card:hover .ios-folder-more,
.desktop-tools .ios-folder-more[aria-expanded='true'],
.desktop-tools .ios-folder-more:focus-visible {
  opacity: 1;
}
.desktop-tools .ios-folder-more:hover {
  background: rgba(15, 23, 42, 0.16);
}
.ios-folder-manage {
  margin-bottom: 22px;
  padding: 12px 14px;
  border-radius: 18px;
  background: rgba(15, 23, 42, 0.68);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ios-folder-manage input {
  cursor: text;
  border-color: rgba(255, 255, 255, 0.2);
}
.ios-folder-empty {
  text-align: center;
  color: rgba(15, 23, 42, 0.7);
  padding: 48px 0;
  margin: 0;
}
.ios-folder-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
  gap: 24px 26px;
  align-items: start;
}
.ios-folder-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.desktop-tools .ios-folder-tile {
  width: 100%;
  padding: 0;
  background: transparent;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  border: 0;
}
.desktop-tools .ios-folder-tile:hover {
  background: transparent;
}
.desktop-tools .ios-folder-tile:hover .ios-folder-icon {
  transform: scale(1.06);
}
.ios-folder-icon {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.16);
  transition: transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.ios-folder-label {
  max-width: 100%;
  font-size: 12px;
  font-weight: 600;
  color: rgba(15, 23, 42, 0.92);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.desktop-tools .ios-folder-remove {
  position: absolute;
  top: -6px;
  right: 4px;
  width: 20px;
  height: 20px;
  padding: 0;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.72);
  color: #ffffff;
  display: grid;
  place-items: center;
  opacity: 0;
  transform: scale(0.85);
  transition:
    opacity 140ms ease,
    transform 140ms ease,
    background-color 140ms ease;
}
.desktop-tools .ios-folder-remove .material-symbols-outlined {
  font-size: 13px;
}
.ios-folder-item:hover .ios-folder-remove,
.ios-folder-remove:focus-visible {
  opacity: 1;
  transform: scale(1);
}
.desktop-tools .ios-folder-remove:hover {
  background: #ef4444;
}
.ios-folder-order {
  display: flex;
  gap: 4px;
}
.desktop-tools .ios-folder-order button {
  padding: 2px 8px;
  font-size: 12px;
  border-radius: 6px;
  background: rgba(15, 23, 42, 0.65);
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
