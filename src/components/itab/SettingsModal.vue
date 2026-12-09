<script setup lang="ts">
import { defineAsyncComponent, ref, computed, watch, toRef } from 'vue'
import { settingsTabMetaMap, type SettingsTab } from './settingsTabs'
import SettingsSidebar from './SettingsSidebar.vue'
import ClearChannelsPanel from './ClearChannelsPanel.vue'
import { useDialogFocus } from './useDialogFocus'

const UserProfilePanel = defineAsyncComponent(() => import('./UserProfilePanel.vue'))
const BackupPanel = defineAsyncComponent(() => import('./BackupPanel.vue'))
const SubscribePanel = defineAsyncComponent(() => import('./SubscribePanel.vue'))
const OpenMethodPanel = defineAsyncComponent(() => import('./OpenMethodPanel.vue'))
const SearchBarPanel = defineAsyncComponent(() => import('./SearchBarPanel.vue'))
const IconSettingsPanel = defineAsyncComponent(() => import('./IconSettingsPanel.vue'))
const DateTimePanel = defineAsyncComponent(() => import('./DateTimePanel.vue'))
const ThemeWallpaperPanel = defineAsyncComponent(() => import('./ThemeWallpaperPanel.vue'))
const LayoutPanel = defineAsyncComponent(() => import('./LayoutPanel.vue'))
const SidebarSettingsPanel = defineAsyncComponent(() => import('./SidebarSettingsPanel.vue'))
const ResetPanel = defineAsyncComponent(() => import('./ResetPanel.vue'))
const AboutPanel = defineAsyncComponent(() => import('./AboutPanel.vue'))

interface ClearChannelsPanelExpose {
  open: () => void
}

const props = defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const activeSidebarTab = ref<SettingsTab>('subscribe')
const clearChannelsPanelRef = ref<ClearChannelsPanelExpose | null>(null)
const { dialogRef, handleDialogKeydown } = useDialogFocus(toRef(props, 'isOpen'))

const currentTabMeta = computed(() => settingsTabMetaMap[activeSidebarTab.value])

const openedAt = ref(0)
watch(
  () => props.isOpen,
  (newVal) => {
    if (newVal) {
      openedAt.value = Date.now()
    }
  },
  { immediate: true },
)

function handleClose(event?: MouseEvent) {
  if (event && event.detail > 1) {
    return
  }
  if (Date.now() - openedAt.value < 500) {
    return
  }
  emit('close')
}

function selectSettingsTab(tab: SettingsTab) {
  activeSidebarTab.value = tab
}

function openClearPanel() {
  clearChannelsPanelRef.value?.open()
}
</script>

<template>
  <Transition name="drawer">
    <div
      v-if="isOpen"
      class="modal-overlay"
      @click.self="handleClose"
      @keydown="handleDialogKeydown"
    >
      <!-- Left overlay close button -->
      <button
        class="overlay-close-btn"
        type="button"
        aria-label="关闭设置"
        data-dialog-initial-focus
        @click="handleClose"
      >
        <span class="material-symbols-outlined">close</span>
      </button>

      <div
        ref="dialogRef"
        class="modal-container"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-panel-title"
        tabindex="-1"
      >
        <SettingsSidebar :active-tab="activeSidebarTab" @select="selectSettingsTab" />

        <!-- Right Content Layout -->
        <div class="modal-right-layout">
          <!-- Top Header Section -->
          <header class="modal-top-header">
            <div class="header-titles">
              <h2 id="settings-panel-title" class="settings-panel-title">
                {{ currentTabMeta.title }}
              </h2>
              <p class="settings-panel-subtitle">
                {{ currentTabMeta.subtitle }}
              </p>
            </div>
            <!-- Close Button -->
            <button
              class="modal-close-btn"
              type="button"
              aria-label="关闭设置"
              @click="handleClose"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </header>

          <!-- Main Scroll Content Area -->
          <main class="modal-content-area">
            <UserProfilePanel
              v-if="activeSidebarTab === 'user'"
              @open-backup="selectSettingsTab('backup')"
            />

            <BackupPanel v-else-if="activeSidebarTab === 'backup'" />

            <SubscribePanel v-else-if="activeSidebarTab === 'subscribe'" />

            <OpenMethodPanel v-else-if="activeSidebarTab === 'openMethod'" />

            <SearchBarPanel v-else-if="activeSidebarTab === 'searchBar'" />

            <IconSettingsPanel v-else-if="activeSidebarTab === 'icon'" />

            <DateTimePanel v-else-if="activeSidebarTab === 'dateTime'" />

            <ThemeWallpaperPanel v-else-if="activeSidebarTab === 'themeWallpaper'" />

            <LayoutPanel v-else-if="activeSidebarTab === 'layout'" />

            <SidebarSettingsPanel v-else-if="activeSidebarTab === 'sidebar'" />

            <ResetPanel
              v-else-if="activeSidebarTab === 'reset'"
              @open-clear-panel="openClearPanel"
            />

            <AboutPanel v-else-if="activeSidebarTab === 'about'" />

            <div v-else class="fallback-card">
              <span class="material-symbols-outlined text-[48px] opacity-30">construction</span>
              <p class="mt-4 text-[14px]">该面板正在建设中...</p>
            </div>
          </main>
        </div>
      </div>
      <ClearChannelsPanel ref="clearChannelsPanelRef" />
    </div>
  </Transition>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.15);
  z-index: 9999;
  display: flex;
  justify-content: flex-end;
  align-items: stretch;
}

/* Overlay close button on the left of the drawer */
.overlay-close-btn {
  position: absolute;
  left: calc(100vw - 520px - 64px);
  top: 24px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #fff;
  cursor: pointer;
  border-radius: 50%;
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    background-color 200ms ease,
    transform 200ms ease;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.overlay-close-btn:hover {
  background: rgba(255, 255, 255, 0.22);
  transform: scale(1.08);
}

.overlay-close-btn .material-symbols-outlined {
  font-size: 22px;
}

@media (max-width: 640px) {
  .overlay-close-btn {
    left: 16px;
    top: 16px;
    background: rgba(0, 0, 0, 0.4);
    z-index: 10001;
  }
}

.modal-container {
  position: relative;
  width: 520px;
  max-width: 100%;
  height: 100vh;
  background: rgba(243, 244, 246, 0.96);
  backdrop-filter: blur(40px);
  border-left: 1px solid rgba(0, 0, 0, 0.08);
  border-top-left-radius: 28px;
  border-bottom-left-radius: 28px;
  box-shadow: -12px 0 48px rgba(0, 0, 0, 0.15);
  display: flex;
  overflow: hidden;
  color: #1f2937;
  font-family:
    system-ui,
    -apple-system,
    sans-serif;
}

/* Right content layouts */
.modal-right-layout {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
}

.modal-top-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 24px 16px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.header-titles {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.settings-panel-title {
  font-size: 16px;
  font-weight: 600;
  color: #111827;
}

.settings-panel-subtitle {
  font-size: 11px;
  color: rgba(17, 24, 39, 0.45);
}

.modal-close-btn {
  background: transparent;
  border: 0;
  color: rgba(0, 0, 0, 0.4);
  cursor: pointer;
  border-radius: 50%;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    background-color 150ms ease,
    color 150ms ease;
  display: none;
}

@media (max-width: 640px) {
  .modal-close-btn {
    display: flex;
    width: 44px;
    height: 44px;
  }

  .modal-top-header {
    padding: 16px 16px 10px;
  }

  .modal-content-area {
    padding: 16px;
  }
}

.modal-content-area {
  flex: 1;
  padding: 20px 24px;
  overflow-y: auto;
  background: rgba(235, 237, 241, 0.45);
}

.modal-content-area::-webkit-scrollbar {
  width: 5px;
}

.modal-content-area::-webkit-scrollbar-track {
  background: transparent;
}

.modal-content-area::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 10px;
}

.modal-content-area::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.2);
}

.fallback-card {
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
  color: #9ca3af;
  padding: 32px;
  text-align: center;
}
/* Drawer Transitions */
.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 300ms ease;
  pointer-events: none;
}

.drawer-enter-active .modal-container,
.drawer-leave-active .modal-container {
  transition: transform 300ms cubic-bezier(0.16, 1, 0.3, 1);
}

.drawer-enter-from {
  opacity: 0;
}
.drawer-enter-from .modal-container {
  transform: translateX(100%);
}

.drawer-leave-to {
  opacity: 0;
}
.drawer-leave-to .modal-container {
  transform: translateX(100%);
}
</style>
