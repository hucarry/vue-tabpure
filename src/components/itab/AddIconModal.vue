<script setup lang="ts">
import { ref, watch, onUnmounted, toRef } from 'vue'
import { findCuratedSiteIcon } from '../../data/curatedSiteIcons'
import type { AppLink, WidgetId, TabId } from '../../types/itab'
import type { LinkPayload } from '../../composables/useCustomIconForm'
import { useItabStore } from '../../stores/itab'
import WebsitePickerTab from './add-icon/WebsitePickerTab.vue'
import CustomIconTab from './add-icon/CustomIconTab.vue'
import WidgetPickerTab from './add-icon/WidgetPickerTab.vue'
import type { RecommendedWebsite } from './addIconModalData'
import { useDialogFocus } from './useDialogFocus'

const props = defineProps<{
  isOpen: boolean
  activeTabName: string
  editingLink?: AppLink | null
}>()

const emit = defineEmits<{
  close: []
  'add-link': [payload: LinkPayload]
  'update-link': [payload: LinkPayload & { id: string }]
  'add-component': [widgetId: WidgetId]
}>()

const itabStore = useItabStore()
const isDestDropdownOpen = ref(false)
const activeSidebarTab = ref<'widget' | 'nav' | 'custom'>('widget')
const searchQuery = ref('')
const { dialogRef, handleDialogKeydown } = useDialogFocus(toRef(props, 'isOpen'))

function changeDestTab(tabId: TabId) {
  itabStore.activeTab = tabId
  isDestDropdownOpen.value = false
}

function closeDropdown(e: Event) {
  const target = e.target as HTMLElement
  if (!target.closest('.dest-selector')) {
    isDestDropdownOpen.value = false
  }
}

watch(isDestDropdownOpen, (val) => {
  if (val) {
    document.addEventListener('click', closeDropdown)
  } else {
    document.removeEventListener('click', closeDropdown)
  }
})

watch(
  () => props.isOpen,
  (newVal) => {
    if (newVal) {
      searchQuery.value = ''
      if (props.editingLink) {
        activeSidebarTab.value = 'custom'
      } else {
        activeSidebarTab.value = 'widget'
      }
    } else {
      isDestDropdownOpen.value = false
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  document.removeEventListener('click', closeDropdown)
})

function handleAddWebsite(item: RecommendedWebsite) {
  if (!item.url) return
  let curatedIconUrl: string | undefined
  let curatedBg: string | undefined
  if (/^https?:\/\//i.test(item.url)) {
    try {
      const curated = findCuratedSiteIcon(new URL(item.url).hostname)
      if (curated) {
        curatedIconUrl = curated.iconUrl
        curatedBg = curated.backgroundColor
      }
    } catch {
      // Ignore invalid URL
    }
  }
  emit('add-link', {
    label: item.name,
    url: item.url,
    iconText: item.iconText,
    symbol: item.symbol,
    image: curatedIconUrl,
    imageBgColor: curatedBg,
    imageFit: curatedIconUrl ? 'contain' : undefined,
  })
}

function handleAddCustom(payload: LinkPayload, keepOpen: boolean) {
  emit('add-link', payload)
  if (!keepOpen) {
    emit('close')
  }
}

function handleUpdateCustom(payload: LinkPayload & { id: string }) {
  emit('update-link', payload)
  emit('close')
}

function handleAddWidget(widgetId: WidgetId) {
  emit('add-component', widgetId)
  emit('close')
}
</script>

<template>
  <Transition name="fade">
    <div
      v-if="isOpen"
      class="modal-overlay"
      @click.self="emit('close')"
      @keydown="handleDialogKeydown"
    >
      <div
        ref="dialogRef"
        class="modal-container"
        role="dialog"
        aria-modal="true"
        aria-label="添加内容"
        tabindex="-1"
      >
        <div class="modal-body-layout">
          <!-- Left Sidebar Navigation -->
          <aside class="modal-sidebar">
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'widget' }"
              type="button"
              @click="activeSidebarTab = 'widget'"
            >
              <span class="material-symbols-outlined">widgets</span>
              <span>小组件</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'nav' }"
              type="button"
              @click="activeSidebarTab = 'nav'"
            >
              <span class="material-symbols-outlined">explore</span>
              <span>网址导航</span>
            </button>
            <button
              class="sidebar-item"
              :class="{ active: activeSidebarTab === 'custom' }"
              type="button"
              @click="activeSidebarTab = 'custom'"
            >
              <span class="material-symbols-outlined">edit</span>
              <span>自定义图标</span>
            </button>
          </aside>

          <!-- Right Content Area -->
          <div class="modal-right-layout">
            <!-- Header -->
            <header class="modal-top-header">
              <div v-if="activeSidebarTab !== 'custom'" class="search-box-wrapper">
                <span class="material-symbols-outlined search-icon">search</span>
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="输入并搜索"
                  class="modal-search-input"
                  data-dialog-initial-focus
                />
              </div>
              <div v-else class="text-[15px] font-semibold text-white/90 tracking-wide">
                {{ editingLink ? '编辑图标' : '自定义图标' }}
              </div>

              <div class="dest-selector">
                <span>添加到：</span>
                <button
                  class="dest-select-btn"
                  type="button"
                  aria-haspopup="menu"
                  :aria-expanded="isDestDropdownOpen"
                  @click.stop="isDestDropdownOpen = !isDestDropdownOpen"
                >
                  <span>{{ activeTabName }}</span>
                  <span class="material-symbols-outlined expand-icon">expand_more</span>
                </button>

                <!-- Dropdown list -->
                <ul v-if="isDestDropdownOpen" class="dest-dropdown-menu" role="menu">
                  <li v-for="item in itabStore.sidebarNavItems" :key="item.id">
                    <button
                      class="dest-dropdown-item"
                      :class="{ active: item.id === itabStore.activeTab }"
                      type="button"
                      role="menuitem"
                      @click.stop="changeDestTab(item.id)"
                    >
                      <span class="material-symbols-outlined dropdown-item-icon">{{
                        item.icon
                      }}</span>
                      <span class="dropdown-item-label">{{ item.label }}</span>
                    </button>
                  </li>
                </ul>
              </div>

              <!-- Close button -->
              <button
                class="modal-close-btn"
                type="button"
                aria-label="关闭"
                @click="emit('close')"
              >
                <span class="material-symbols-outlined">close</span>
              </button>
            </header>

            <!-- Dynamic Tab Content -->
            <div class="tab-content-container">
              <WidgetPickerTab
                v-if="activeSidebarTab === 'widget'"
                :search-query="searchQuery"
                @add-widget="handleAddWidget"
              />

              <WebsitePickerTab
                v-else-if="activeSidebarTab === 'nav'"
                :search-query="searchQuery"
                @add-website="handleAddWebsite"
              />

              <CustomIconTab
                v-else-if="activeSidebarTab === 'custom'"
                :is-open="isOpen"
                :editing-link="editingLink"
                @add-custom="handleAddCustom"
                @update-custom="handleUpdateCustom"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(20px);
  z-index: 9999;
  display: flex;
  justify-content: center;
  align-items: center;
}

.modal-container {
  position: relative;
  width: min(1100px, 96vw);
  height: min(720px, 90vh);
  background: rgba(30, 35, 45, 0.65);
  backdrop-filter: blur(50px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 28px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.15),
    0 30px 70px rgba(0, 0, 0, 0.55);
  color: #f3f4f6;
  overflow: hidden;
}

.modal-body-layout {
  display: flex;
  width: 100%;
  height: 100%;
}

.modal-right-layout {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
}

.modal-sidebar {
  width: 160px;
  background: rgba(255, 255, 255, 0.02);
  border-right: 1px solid rgba(255, 255, 255, 0.04);
  padding: 24px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px 14px;
  background: transparent;
  border: 0;
  border-radius: 12px;
  color: rgba(255, 255, 255, 0.65);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color 200ms ease,
    color 200ms ease,
    box-shadow 200ms ease;
}

.sidebar-item:hover {
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.9);
}

.sidebar-item.active {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

/* Header styling */
.modal-top-header {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 24px 32px 12px;
}

.search-box-wrapper {
  position: relative;
  flex: 1;
  max-width: 380px;
}

.search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.4);
  font-size: 20px;
}

.modal-search-input {
  width: 100%;
  height: 42px;
  padding: 8px 12px 8px 42px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 999px;
  color: #fff;
  outline: none;
  font-size: 14px;
  transition:
    background-color 180ms ease,
    border-color 180ms ease;
}

.modal-search-input:focus {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.25);
}

.dest-selector {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.6);
  position: relative;
}

.dest-select-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  padding: 6px 14px;
  border-radius: 10px;
  color: #fff;
  cursor: pointer;
  font: inherit;
}

.expand-icon {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.5);
}

.modal-close-btn {
  margin-left: auto;
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.45);
  cursor: pointer;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.modal-close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.dest-dropdown-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  background: rgba(30, 35, 45, 0.95);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 6px;
  min-width: 140px;
  list-style: none;
  z-index: 100;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dest-dropdown-menu > li {
  display: contents;
}

.dest-dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 13px;
  cursor: pointer;
  width: 100%;
  border: 0;
  background: transparent;
  font: inherit;
  text-align: left;
  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.dest-dropdown-item:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.dest-dropdown-item.active {
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
  font-weight: 500;
}

.dropdown-item-icon {
  font-size: 18px !important;
}

.dropdown-item-label {
  white-space: nowrap;
}

.tab-content-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 720px) {
  .modal-container {
    width: 100vw;
    height: 100dvh;
    border: 0;
    border-radius: 0;
  }

  .modal-body-layout {
    flex-direction: column;
  }

  .modal-sidebar {
    width: 100%;
    flex-direction: row;
    gap: 4px;
    padding: 8px;
    overflow-x: auto;
    border-right: 0;
    border-bottom: 1px solid var(--app-border);
  }

  .sidebar-item {
    min-width: max-content;
    min-height: 44px;
    padding: 10px 12px;
  }

  .modal-top-header {
    flex-wrap: wrap;
    gap: 10px;
    padding: 12px 14px 8px;
  }

  .search-box-wrapper {
    order: 2;
    flex-basis: 100%;
    max-width: none;
  }

  .dest-selector {
    flex: 1;
  }

  .dest-select-btn,
  .modal-close-btn {
    min-height: 44px;
  }

  .modal-close-btn {
    width: 44px;
    height: 44px;
  }
}
</style>
