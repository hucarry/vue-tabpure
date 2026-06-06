<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, shallowRef } from 'vue'
import type { NavItem, TabId } from '../../types/itab'

const props = defineProps<{
  activeTab: TabId
  items: NavItem[]
}>()

const emit = defineEmits<{
  selectTab: [tabId: TabId]
  updateItem: [tabId: TabId, fields: { icon: string; label: string }]
  deleteItem: [tabId: TabId]
  createItem: [fields: { icon: string; label: string }]
  'open-settings': []
}>()

const contextMenu = shallowRef<{ x: number; y: number; item: NavItem } | null>(null)
const editingItem = shallowRef<NavItem | null>(null)
const isAddPanelOpen = shallowRef(false)
const isDonationPanelOpen = shallowRef(false)
const editForm = reactive({
  icon: '',
  label: '',
})
const addForm = reactive({
  icon: 'favorite',
  label: '常用',
})

const addIconOptions = [
  'inbox',
  'favorite',
  'music_note',
  'chat_bubble',
  'business_center',
  'sports_esports',
  'work',
  'category',
  'code',
  'school',
  'menu_book',
  'build',
  'thumb_up',
  'star',
  'toys',
  'flight',
  'public',
  'grid_view',
  'construction',
  'eco',
  'image',
  'workspace_premium',
  'fitness_center',
  'local_parking',
  'near_me',
  'flag',
  'bookmark',
  'shopping_basket',
]

const canDelete = computed(() => props.items.length > 1)

function openContextMenu(event: MouseEvent, item: NavItem) {
  event.preventDefault()
  contextMenu.value = {
    x: Math.min(event.clientX, window.innerWidth - 156),
    y: Math.min(event.clientY, window.innerHeight - 96),
    item,
  }
}

function closeContextMenu() {
  contextMenu.value = null
}

function openAddPanel() {
  closeContextMenu()
  addForm.icon = 'favorite'
  addForm.label = '常用'
  isAddPanelOpen.value = true
}

function closeAddPanel() {
  isAddPanelOpen.value = false
}

function openDonationPanel() {
  closeContextMenu()
  isDonationPanelOpen.value = true
}

function closeDonationPanel() {
  isDonationPanelOpen.value = false
}

function openEditor(item: NavItem) {
  editForm.icon = item.icon
  editForm.label = item.label
  editingItem.value = item
  closeContextMenu()
}

function closeEditor() {
  editingItem.value = null
}

function saveEditor() {
  if (!editingItem.value) {
    return
  }

  emit('updateItem', editingItem.value.id, {
    icon: editForm.icon,
    label: editForm.label,
  })
  closeEditor()
}

function deleteItem(item: NavItem) {
  emit('deleteItem', item.id)
  closeContextMenu()
}

function saveAddPanel() {
  emit('createItem', {
    icon: addForm.icon,
    label: addForm.label,
  })
  closeAddPanel()
}

function handleGlobalPointer(event: MouseEvent) {
  const target = event.target as Element | null
  if (
    target?.closest('.nav-button-with-label') ||
    target?.closest('.sidebar-add-button') ||
    target?.closest('.sidebar-context-menu') ||
    target?.closest('.sidebar-add-panel') ||
    target?.closest('.sidebar-editor')
  ) {
    return
  }

  closeContextMenu()
}

onMounted(() => {
  window.addEventListener('click', handleGlobalPointer)
  window.addEventListener('contextmenu', handleGlobalPointer)
})

onBeforeUnmount(() => {
  window.removeEventListener('click', handleGlobalPointer)
  window.removeEventListener('contextmenu', handleGlobalPointer)
})
</script>

<template>
  <aside class="sidebar-rail" @click="closeContextMenu">
    <button class="avatar-button" aria-label="用户资料" type="button">
      <span class="avatar-screen"></span>
    </button>

    <nav class="nav-list" aria-label="内容区导航" role="tablist">
      <button
        v-for="item in items"
        :key="item.id"
        class="nav-button nav-button-with-label"
        :class="{ 'nav-button-active': item.id === activeTab }"
        :aria-label="`切换到 ${item.label} 内容区`"
        :aria-selected="item.id === activeTab"
        role="tab"
        type="button"
        @click="emit('selectTab', item.id)"
        @contextmenu.stop="openContextMenu($event, item)"
      >
        <span class="material-symbols-outlined" aria-hidden="true">{{ item.icon }}</span>
        <span class="nav-label">{{ item.label }}</span>
      </button>

      <button
        class="nav-button nav-button-with-label sidebar-add-button"
        aria-label="添加侧栏频道区"
        type="button"
        @click.stop="openAddPanel"
      >
        <span class="material-symbols-outlined" aria-hidden="true">add</span>
        <span class="nav-label">添加</span>
      </button>
    </nav>

    <div class="bottom-actions">
      <button class="nav-button" aria-label="请作者喝杯咖啡" type="button" @click="openDonationPanel">
        <span class="material-symbols-outlined" aria-hidden="true">coffee</span>
      </button>
      <button class="nav-button" aria-label="璁剧疆" type="button" @click="emit('open-settings')">
        <span class="material-symbols-outlined" aria-hidden="true">settings</span>
      </button>
    </div>
  </aside>

  <Teleport to="body">
    <div
      v-if="contextMenu"
      class="sidebar-context-menu"
      :style="{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }"
      role="menu"
      @click.stop
      @contextmenu.prevent
    >
      <button class="sidebar-menu-item" type="button" @click="openEditor(contextMenu.item)">
        <span class="material-symbols-outlined">edit</span>
        <span>编辑图标</span>
      </button>
      <button
        class="sidebar-menu-item sidebar-menu-item-delete"
        :disabled="!canDelete"
        type="button"
        @click="deleteItem(contextMenu.item)"
      >
        <span class="material-symbols-outlined">delete</span>
        <span>删除</span>
      </button>
    </div>

    <div v-if="editingItem" class="sidebar-editor-backdrop" @click.self="closeEditor">
      <form class="sidebar-editor" @submit.prevent="saveEditor">
        <header class="sidebar-editor-header">
          <h2>编辑侧栏</h2>
          <button class="sidebar-editor-close" aria-label="关闭" type="button" @click="closeEditor">
            <span class="material-symbols-outlined">close</span>
          </button>
        </header>

        <label class="sidebar-editor-field">
          <span>标签</span>
          <input v-model.trim="editForm.label" maxlength="8" required />
        </label>

        <label class="sidebar-editor-field">
          <span>图标</span>
          <input v-model.trim="editForm.icon" maxlength="32" required placeholder="home" />
        </label>

        <div class="sidebar-editor-preview">
          <span class="material-symbols-outlined">{{ editForm.icon || 'apps' }}</span>
          <span>{{ editForm.label || '标签' }}</span>
        </div>

        <footer class="sidebar-editor-actions">
          <button class="sidebar-editor-secondary" type="button" @click="closeEditor">取消</button>
          <button class="sidebar-editor-primary" type="submit">保存</button>
        </footer>
      </form>
    </div>

    <div v-if="isAddPanelOpen" class="sidebar-editor-backdrop" @click.self="closeAddPanel">
      <form class="sidebar-add-panel" @submit.prevent="saveAddPanel">
        <header class="sidebar-editor-header">
          <h2>添加分组</h2>
          <button class="sidebar-editor-close" aria-label="关闭" type="button" @click="closeAddPanel">
            <span class="material-symbols-outlined">close</span>
          </button>
        </header>

        <div class="sidebar-icon-grid" aria-label="选择图标">
          <button
            v-for="icon in addIconOptions"
            :key="icon"
            class="sidebar-icon-option"
            :class="{ 'sidebar-icon-option-active': addForm.icon === icon }"
            type="button"
            @click="addForm.icon = icon"
          >
            <span class="material-symbols-outlined">{{ icon }}</span>
          </button>
        </div>

        <label class="sidebar-editor-field">
          <span>名称</span>
          <input v-model.trim="addForm.label" maxlength="8" required />
        </label>

        <footer class="sidebar-editor-actions">
          <button class="sidebar-editor-primary" type="submit">保存</button>
          <button class="sidebar-editor-secondary" type="button" @click="closeAddPanel">取消</button>
        </footer>
      </form>
    </div>

    <div v-if="isDonationPanelOpen" class="sidebar-editor-backdrop" @click.self="closeDonationPanel">
      <section class="donation-panel">
        <header class="sidebar-editor-header">
          <div>
            <h2>请作者喝杯咖啡</h2>
            <p>感谢你的支持，可以使用支付宝或微信打赏。</p>
          </div>
          <button class="sidebar-editor-close" aria-label="关闭" type="button" @click="closeDonationPanel">
            <span class="material-symbols-outlined">close</span>
          </button>
        </header>

        <div class="donation-methods">
          <article class="donation-card donation-card-alipay">
            <div class="donation-qr" aria-label="支付宝收款码占位">
              <span class="material-symbols-outlined">qr_code_2</span>
            </div>
            <h3>支付宝</h3>
            <p>扫码打赏</p>
          </article>

          <article class="donation-card donation-card-wechat">
            <div class="donation-qr" aria-label="微信收款码占位">
              <span class="material-symbols-outlined">qr_code_2</span>
            </div>
            <h3>微信</h3>
            <p>扫码打赏</p>
          </article>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.sidebar-rail {
  position: relative;
  z-index: 20;
  display: flex;
  width: var(--app-sidebar-width);
  height: 100dvh;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 22px 0;
  border-right: var(--sidebar-border-right, 1px solid rgba(255, 255, 255, 0.08));
  border-left: var(--sidebar-border-left, 0);
  background: rgba(255, 255, 255, var(--sidebar-opacity, 0.13));
  backdrop-filter: blur(40px);
  overflow: hidden;
}

.avatar-button,
.nav-button {
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.62);
  cursor: pointer;
}

.avatar-button {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  overflow: hidden;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: #07111b;
  transition: transform 260ms ease;
}

.avatar-screen {
  width: 20px;
  height: 26px;
  border-radius: 5px;
  background:
    linear-gradient(90deg, rgba(160, 208, 203, 0.25) 1px, transparent 1px) 0 0 / 7px 7px,
    linear-gradient(rgba(160, 208, 203, 0.22) 1px, transparent 1px) 0 0 / 7px 7px,
    linear-gradient(180deg, #182638, #05080d);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14);
}

.nav-list,
.bottom-actions {
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: stretch;
  gap: 14px;
}

.bottom-actions {
  margin-top: auto;
}

.nav-button {
  position: relative;
  display: grid;
  width: 36px;
  height: 34px;
  box-sizing: border-box;
  place-items: center;
  opacity: 0.68;
  border: 1px solid transparent;
  border-radius: 10px;
  transition:
    color 240ms ease,
    opacity 240ms ease,
    transform 240ms ease,
    background-color 240ms ease,
    border-color 240ms ease,
    box-shadow 240ms ease;
}

.nav-button-with-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: 100% !important;
  height: 48px;
  border-radius: 0 !important;
  border: none !important;
}

.nav-label {
  position: relative;
  z-index: 1;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.1;
  opacity: 0.82;
}

.nav-button:hover,
.avatar-button:hover {
  opacity: 1;
  transform: scale(1.08);
}

.nav-button-with-label:hover {
  transform: none !important;
}

.avatar-button:focus-visible,
.nav-button:focus-visible {
  outline: 1px solid rgba(255, 255, 255, 0.52);
  outline-offset: 3px;
}

.nav-button-active {
  color: #fff;
  opacity: 1;
  background-color: transparent;
  border-color: transparent;
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.06);
}

.nav-button-active::before {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: rgba(0, 0, 0, 0.32);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.45);
  content: '';
}

.nav-button-active .nav-label {
  opacity: 1;
}

.sidebar-add-button {
  color: rgba(255, 255, 255, 0.72);
}

.sidebar-add-button .material-symbols-outlined {
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
}

.sidebar-add-button-disabled {
  cursor: not-allowed;
  opacity: 0.28;
}

.material-symbols-outlined {
  position: relative;
  z-index: 1;
  font-size: 21px;
  font-variation-settings: 'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24;
}

.sidebar-context-menu {
  position: fixed;
  z-index: 100000;
  display: flex;
  width: 132px;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  background: rgba(23, 23, 23, 0.9);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(20px);
}

.sidebar-menu-item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 8px;
  border: 0;
  border-radius: 8px;
  padding: 7px 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.9);
  cursor: pointer;
  font-size: 12px;
  text-align: left;
}

.sidebar-menu-item:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.08);
}

.sidebar-menu-item:disabled {
  cursor: not-allowed;
  opacity: 0.35;
}

.sidebar-menu-item .material-symbols-outlined {
  font-size: 16px;
}

.sidebar-menu-item-delete {
  color: #f87171;
}

.sidebar-editor-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100001;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.52);
  backdrop-filter: blur(10px);
}

.sidebar-editor {
  display: grid;
  width: min(340px, calc(100vw - 32px));
  gap: 16px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 18px;
  padding: 18px;
  background: rgba(22, 28, 34, 0.94);
  color: #fff;
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.42);
}

.sidebar-add-panel {
  display: grid;
  width: min(386px, calc(100vw - 24px));
  gap: 14px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  padding: 18px 18px 20px;
  background: #1f2937;
  color: #fff;
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.42);
}

.sidebar-add-panel .sidebar-editor-header h2 {
  color: rgba(255, 255, 255, 0.74);
  font-size: 20px;
}

.sidebar-icon-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 14px 18px;
  padding: 8px 0 2px;
}

.sidebar-icon-option {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: rgba(255, 255, 255, 0.64);
  cursor: pointer;
  transition: background 160ms, color 160ms;
}

.sidebar-icon-option:hover,
.sidebar-icon-option-active {
  background: rgba(255, 255, 255, 0.16);
  color: rgba(255, 255, 255, 0.9);
}

.sidebar-icon-option .material-symbols-outlined {
  font-size: 27px;
}

.sidebar-add-panel .sidebar-editor-field {
  gap: 8px;
  color: rgba(255, 255, 255, 0.72);
  font-size: 15px;
  font-weight: 700;
}

.sidebar-add-panel .sidebar-editor-field input {
  height: 36px;
  border: 0;
  border-radius: 18px;
  background: rgba(148, 163, 184, 0.24);
  color: #fff;
  font-size: 14px;
  font-weight: 700;
}

.sidebar-add-panel .sidebar-editor-actions {
  justify-content: flex-start;
  gap: 12px;
}

.sidebar-add-panel .sidebar-editor-primary,
.sidebar-add-panel .sidebar-editor-secondary {
  min-width: 68px;
  height: 36px;
  border-radius: 8px;
  font-size: 16px;
}

.donation-panel {
  display: grid;
  width: min(440px, calc(100vw - 24px));
  gap: 18px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 18px;
  padding: 20px;
  background: rgba(25, 34, 46, 0.96);
  color: #fff;
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.44);
}

.donation-panel .sidebar-editor-header {
  align-items: flex-start;
}

.donation-panel h2 {
  margin: 0;
  font-size: 20px;
  line-height: 1.2;
}

.donation-panel p {
  margin: 6px 0 0;
  color: rgba(255, 255, 255, 0.62);
  font-size: 13px;
  line-height: 1.45;
}

.donation-methods {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.donation-card {
  display: grid;
  justify-items: center;
  gap: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  padding: 14px 12px;
  background: rgba(255, 255, 255, 0.06);
}

.donation-card h3 {
  margin: 0;
  font-size: 15px;
  line-height: 1.2;
}

.donation-card p {
  margin: 0;
  font-size: 12px;
}

.donation-qr {
  display: grid;
  width: 132px;
  aspect-ratio: 1;
  place-items: center;
  border-radius: 12px;
  background:
    linear-gradient(90deg, rgba(17, 24, 39, 0.12) 50%, transparent 0) 0 0 / 12px 12px,
    linear-gradient(rgba(17, 24, 39, 0.12) 50%, transparent 0) 0 0 / 12px 12px,
    #fff;
  box-shadow: inset 0 0 0 8px #fff;
}

.donation-qr .material-symbols-outlined {
  color: #1f2937;
  font-size: 74px;
}

.donation-card-alipay {
  border-color: rgba(37, 99, 235, 0.32);
}

.donation-card-alipay h3 {
  color: #60a5fa;
}

.donation-card-wechat {
  border-color: rgba(34, 197, 94, 0.32);
}

.donation-card-wechat h3 {
  color: #4ade80;
}

@media (max-width: 430px) {
  .donation-methods {
    grid-template-columns: 1fr;
  }

  .donation-qr {
    width: 150px;
  }
}

.sidebar-editor-header,
.sidebar-editor-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sidebar-editor-header h2 {
  margin: 0;
  font-size: 18px;
  line-height: 1.2;
}

.sidebar-editor-close {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  cursor: pointer;
}

.sidebar-editor-field {
  display: grid;
  gap: 8px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
}

.sidebar-editor-field input {
  width: 100%;
  height: 38px;
  box-sizing: border-box;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  outline: none;
  padding: 0 12px;
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.sidebar-editor-field input:focus {
  border-color: rgba(160, 208, 203, 0.72);
}

.sidebar-editor-preview {
  display: grid;
  width: 64px;
  height: 64px;
  place-items: center;
  justify-self: center;
  gap: 4px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.9);
  font-size: 11px;
}

.sidebar-editor-actions {
  justify-content: flex-end;
  gap: 10px;
}

.sidebar-editor-primary,
.sidebar-editor-secondary {
  height: 34px;
  border: 0;
  border-radius: 10px;
  padding: 0 14px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
}

.sidebar-editor-primary {
  background: #a0d0cb;
  color: #10201f;
}

.sidebar-editor-secondary {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.82);
}
</style>
