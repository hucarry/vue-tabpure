<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useAttrs,
} from 'vue'
import type { NavItem, TabId } from '../../types/itab'
import { isKnownMaterialIcon } from '../../data/materialIconNames'
import { useAuthSession } from '../../composables/useAuthSession'
import SidebarRailContextMenu from './sidebar/SidebarRailContextMenu.vue'
import SidebarGroupEditorModal from './sidebar/SidebarGroupEditorModal.vue'
import SidebarDonationModal from './sidebar/SidebarDonationModal.vue'

const AuthModal = defineAsyncComponent(() => import('./AuthModal.vue'))

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<{
    activeTab: TabId
    items: NavItem[]
    autoHide?: boolean
    position?: 'left' | 'right'
    forceRevealed?: boolean
  }>(),
  {
    autoHide: false,
    position: 'left',
    forceRevealed: false,
  },
)

const emit = defineEmits<{
  selectTab: [tabId: TabId]
  updateItem: [tabId: TabId, fields: { icon: string; label: string }]
  deleteItem: [tabId: TabId]
  moveItem: [tabId: TabId, direction: -1 | 1]
  createItem: [fields: { icon: string; label: string }]
  'open-quick-search': []
  'open-desktop-manager': []
  'open-settings': []
}>()

const attrs = useAttrs()
const contextMenu = shallowRef<{ x: number; y: number; item: NavItem } | null>(null)
const editingItem = shallowRef<NavItem | null>(null)
const isAddPanelOpen = shallowRef(false)
const isDonationPanelOpen = shallowRef(false)
const isAuthModalOpen = shallowRef(false)
const hasLoadedAuthModal = shallowRef(false)
const { activeSession } = useAuthSession()

const isHovered = shallowRef(false)
const isFocusedInside = shallowRef(false)

const isAutoHideRevealed = computed(() => {
  if (!props.autoHide) return true
  return (
    props.forceRevealed ||
    isHovered.value ||
    isFocusedInside.value ||
    Boolean(
      contextMenu.value ||
      editingItem.value ||
      isAddPanelOpen.value ||
      isDonationPanelOpen.value ||
      isAuthModalOpen.value,
    )
  )
})

function handleSidebarFocusOut(event: FocusEvent) {
  const currentTarget = event.currentTarget as HTMLElement | null
  const nextTarget = event.relatedTarget as Node | null
  if (currentTarget && nextTarget && currentTarget.contains(nextTarget)) {
    return
  }
  isFocusedInside.value = false
}

function openAuthModal() {
  hasLoadedAuthModal.value = true
  isAuthModalOpen.value = true
}

const canDelete = computed(() => props.items.length > 1)

function openContextMenu(event: MouseEvent, item: NavItem) {
  event.preventDefault()
  contextMenu.value = {
    x: Math.min(event.clientX, window.innerWidth - 156),
    y: Math.min(event.clientY, window.innerHeight - 192),
    item,
  }
}

function closeContextMenu() {
  contextMenu.value = null
}

function openAddPanel() {
  if (typeof window !== 'undefined' && window.innerWidth <= 720) return
  closeContextMenu()
  isAddPanelOpen.value = true
}

function openDonationPanel() {
  closeContextMenu()
  isDonationPanelOpen.value = true
}

function openEditor(item: NavItem) {
  editingItem.value = item
  closeContextMenu()
}

function handleTabKeydown(event: KeyboardEvent) {
  const tabs = Array.from(
    (event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="tab"]'),
  )
  const currentIndex = tabs.indexOf(event.target as HTMLButtonElement)
  if (currentIndex < 0 || tabs.length === 0) return

  let nextIndex: number | null = null
  if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
    nextIndex = (currentIndex + 1) % tabs.length
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
    nextIndex = (currentIndex - 1 + tabs.length) % tabs.length
  } else if (event.key === 'Home') {
    nextIndex = 0
  } else if (event.key === 'End') {
    nextIndex = tabs.length - 1
  }

  if (nextIndex === null) return

  event.preventDefault()
  const nextTab = tabs[nextIndex]
  nextTab?.focus()
  const item = props.items[nextIndex]
  if (item) emit('selectTab', item.id)
}

function handleSaveEditor(data: { icon: string; label: string }) {
  if (editingItem.value) {
    emit('updateItem', editingItem.value.id, data)
    editingItem.value = null
  }
}

function handleCreateGroup(data: { icon: string; label: string }) {
  emit('createItem', data)
  isAddPanelOpen.value = false
}

function handleDeleteItem(item: NavItem) {
  if (window.confirm(`删除频道“${item.label}”和其中的图标、文件夹与小组件？`))
    emit('deleteItem', item.id)
  closeContextMenu()
}

function handleGlobalPointer(event: MouseEvent) {
  const target = event.target as Element | null
  if (
    target?.closest('.nav-button-with-label') ||
    target?.closest('.sidebar-add-button') ||
    target?.closest('.sidebar-context-menu') ||
    target?.closest('.sidebar-editor-card') ||
    target?.closest('.donation-panel')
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
  <div
    v-if="autoHide"
    class="sidebar-edge-hotspot"
    :class="position === 'right' ? 'is-right' : 'is-left'"
    aria-hidden="true"
    @mouseenter="isHovered = true"
  />
  <aside
    class="sidebar-rail"
    :class="[
      {
        'sidebar-auto-hide': autoHide,
        'is-revealed': isAutoHideRevealed,
      },
      position === 'right' ? 'sidebar-side-right' : 'sidebar-side-left',
    ]"
    v-bind="attrs"
    @click="closeContextMenu"
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
    @focusin="isFocusedInside = true"
    @focusout="handleSidebarFocusOut"
  >
    <button
      class="avatar-button"
      :aria-label="
        activeSession.mode === 'guest' ? '设置本地资料' : `当前身份：${activeSession.displayName}`
      "
      :title="
        activeSession.mode === 'guest'
          ? '设置本地昵称，无需注册'
          : `${activeSession.displayName}（${activeSession.badge}）`
      "
      type="button"
      @click="openAuthModal"
    >
      <span v-if="activeSession.mode === 'guest'" class="avatar-screen"></span>
      <span v-else class="avatar-initials">{{ activeSession.initials }}</span>
      <span v-if="activeSession.mode !== 'guest'" class="avatar-online-dot"></span>
    </button>

    <nav
      class="nav-list"
      aria-label="内容区导航"
      aria-orientation="vertical"
      role="tablist"
      @keydown="handleTabKeydown"
    >
      <button
        v-for="item in items"
        :key="item.id"
        :data-desktop-channel="item.id"
        class="nav-button nav-button-with-label"
        :class="{ 'nav-button-active': item.id === activeTab }"
        :aria-label="`切换到 ${item.label} 内容区`"
        :aria-selected="item.id === activeTab"
        :tabindex="item.id === activeTab ? 0 : -1"
        role="tab"
        type="button"
        @click="emit('selectTab', item.id)"
        @contextmenu.stop="openContextMenu($event, item)"
      >
        <span class="material-symbols-outlined" aria-hidden="true">{{
          isKnownMaterialIcon(item.icon) ? item.icon : 'apps'
        }}</span>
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
      <button
        class="nav-button"
        aria-label="桌面管理与快捷键"
        title="桌面管理与快捷键（?）"
        type="button"
        @click="emit('open-desktop-manager')"
      >
        <span class="material-symbols-outlined" aria-hidden="true">dashboard_customize</span>
      </button>
      <button
        class="nav-button"
        aria-label="快速搜索"
        title="快速搜索（Ctrl/⌘ + Shift + K）"
        type="button"
        @click="emit('open-quick-search')"
      >
        <span class="material-symbols-outlined" aria-hidden="true">search</span>
      </button>
      <button
        class="nav-button"
        aria-label="请作者喝杯咖啡"
        type="button"
        @click="openDonationPanel"
      >
        <span class="material-symbols-outlined" aria-hidden="true">coffee</span>
      </button>
      <button
        class="nav-button sidebar-settings-button"
        aria-label="设置"
        type="button"
        @click="emit('open-settings')"
      >
        <span class="material-symbols-outlined" aria-hidden="true">settings</span>
      </button>
    </div>
  </aside>

  <!-- Context Menu Subcomponent -->
  <SidebarRailContextMenu
    :menu="contextMenu"
    :can-delete="canDelete"
    :can-move-up="contextMenu?.item.id !== items[0]?.id"
    :can-move-down="contextMenu?.item.id !== items[items.length - 1]?.id"
    @move="
      (item, direction) => {
        emit('moveItem', item.id, direction)
        closeContextMenu()
      }
    "
    @edit="openEditor"
    @delete="handleDeleteItem"
  />

  <!-- Edit Group Modal -->
  <SidebarGroupEditorModal
    :show="!!editingItem"
    mode="edit"
    :item="editingItem"
    @update:show="
      (val) => {
        if (!val) editingItem = null
      }
    "
    @save="handleSaveEditor"
  />

  <!-- Add Group Modal -->
  <SidebarGroupEditorModal v-model:show="isAddPanelOpen" mode="create" @save="handleCreateGroup" />

  <!-- Donation Modal -->
  <SidebarDonationModal v-model:show="isDonationPanelOpen" />

  <!-- Auth Modal -->
  <AuthModal v-if="hasLoadedAuthModal" v-model:show="isAuthModalOpen" />
</template>

<style scoped>
[data-desktop-drop-active='true'] {
  outline: 2px solid var(--theme-accent);
  background: rgb(var(--theme-accent-rgb) / 0.3) !important;
}
.sidebar-rail {
  position: relative;
  z-index: 20;
  display: flex;
  width: var(--app-sidebar-width);
  height: 100dvh;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 18px 0;
  border-right: var(--sidebar-border-right, 1px solid var(--app-border));
  border-left: var(--sidebar-border-left, 0);
  background: rgba(255, 255, 255, var(--sidebar-opacity, 0.13));
  backdrop-filter: blur(40px);
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
  transition:
    transform 240ms cubic-bezier(0.16, 1, 0.3, 1),
    opacity 200ms ease;
}

.sidebar-edge-hotspot {
  position: fixed;
  top: 0;
  bottom: 0;
  width: 12px;
  z-index: 24;
  background: transparent;
}
.sidebar-edge-hotspot.is-left {
  left: 0;
}
.sidebar-edge-hotspot.is-right {
  right: 0;
}

.sidebar-rail.sidebar-auto-hide {
  position: fixed;
  top: 0;
  z-index: 60;
}
.sidebar-rail.sidebar-auto-hide.sidebar-side-left {
  left: 0;
  transform: translateX(-100%);
  opacity: 0;
  pointer-events: none;
}
.sidebar-rail.sidebar-auto-hide.sidebar-side-right {
  right: 0;
  transform: translateX(100%);
  opacity: 0;
  pointer-events: none;
}
.sidebar-rail.sidebar-auto-hide.is-revealed {
  transform: translateX(0);
  opacity: 1;
  pointer-events: auto;
}

.sidebar-rail::-webkit-scrollbar {
  display: none;
}

.avatar-button,
.nav-button {
  border: 0;
  background: transparent;
  color: var(--chrome-text-muted);
  cursor: pointer;
}

.avatar-button {
  position: relative;
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: #07111b;
  transition: transform 260ms ease;
}

.avatar-initials {
  font-size: 13px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 0.02em;
}

.avatar-online-dot {
  position: absolute;
  right: 1px;
  bottom: 1px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #22c55e;
  border: 2px solid #07111b;
}

.avatar-screen {
  width: 22px;
  height: 28px;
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
  align-items: center;
  gap: 8px;
}

.nav-list {
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: none;
}
.nav-list > button,
.bottom-actions,
.avatar-button {
  flex-shrink: 0;
}
.bottom-actions {
  margin-top: auto;
}

.nav-button {
  position: relative;
  display: grid;
  width: 42px;
  height: 40px;
  box-sizing: border-box;
  place-items: center;
  opacity: 0.78;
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

.nav-button .material-symbols-outlined {
  font-size: 22px;
}

.nav-button-with-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100% !important;
  height: 54px;
  border-radius: 0 !important;
  border: none !important;
}

.nav-label {
  position: relative;
  z-index: 1;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
  opacity: 0.9;
}

.nav-button:hover,
.avatar-button:hover {
  opacity: 1;
  transform: translateY(-1px);
}

.nav-button:hover {
  color: var(--chrome-text);
}

.nav-button:focus-visible,
.avatar-button:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.45);
  outline-offset: 2px;
}

.nav-button-active {
  opacity: 1;
  color: var(--chrome-text);
  background: var(--sidebar-item-active-bg, rgba(255, 255, 255, 0.18));
}

.sidebar-add-button {
  color: var(--chrome-text-muted);
  opacity: 0.6;
}

.sidebar-add-button:hover {
  color: var(--chrome-text);
  opacity: 0.9;
}
@media (max-width: 720px) {
  .sidebar-add-button,
  .sidebar-settings-button {
    display: none;
  }
}
</style>
