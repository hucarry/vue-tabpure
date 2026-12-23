<script setup lang="ts">
import { rememberWelcome } from './utils/welcome'
import StorageWarning from './components/itab/StorageWarning.vue'

import { isArchivableWidget } from './widgets/registry'
import ClockSearch from './components/itab/ClockSearch.vue'
import SidebarRail from './components/itab/SidebarRail.vue'
import TopActionCluster from './components/itab/TopActionCluster.vue'
import TabGridStage from './components/itab/TabGridStage.vue'
import DesktopContextMenu from './components/itab/DesktopContextMenu.vue'
import WallpaperLayer from './components/itab/WallpaperLayer.vue'
import TabChangeBanner from './components/itab/TabChangeBanner.vue'
import { useResponsive } from './composables/useResponsive'
import { useContextMenu } from './composables/useContextMenu'
import { useGridItems } from './composables/useGridItems'
import { useHomepageEditingExit } from './composables/useHomepageEditingExit'
import { useIconModal } from './composables/useIconModal'
import { useTabBanner } from './composables/useTabBanner'
import { useTabWheelNavigation } from './composables/useTabWheelNavigation'
import { useWallpaper } from './composables/useWallpaper'
import { useGlobalShortcuts } from './composables/useGlobalShortcuts'
import { useLayoutHistory } from './composables/useLayoutHistory'
import { useTheme } from './composables/useTheme'
import { useAppContextActions } from './composables/useAppContextActions'
import { useItabStore } from './stores/itab'
import { storeToRefs } from 'pinia'
import type { DesktopLayout as Layout } from './types/itab'
import type { LayoutSize, TabId, WidgetId } from './types/itab'
import { computed, defineAsyncComponent, shallowRef, watch } from 'vue'

const props = defineProps<{ firstVisit?: boolean }>()
const showWelcome = shallowRef(props.firstVisit ?? false)
const WelcomeGuide = defineAsyncComponent(() => import('./components/itab/WelcomeGuide.vue'))
const DesktopManager = defineAsyncComponent(() => import('./components/itab/DesktopManager.vue'))
const DesktopQuickSearch = defineAsyncComponent(
  () => import('./components/itab/DesktopQuickSearch.vue'),
)
function finishWelcome() {
  rememberWelcome()
  showWelcome.value = false
}
function replayWelcome() {
  isSettingsModalOpen.value = false
  showWelcome.value = true
}
const AddIconModal = defineAsyncComponent(() => import('./components/itab/AddIconModal.vue'))
const SettingsModal = defineAsyncComponent(() => import('./components/itab/SettingsModal.vue'))

const isSettingsModalOpen = shallowRef(false)
const isQuickSearchOpen = shallowRef(false)
const isDesktopManagerOpen = shallowRef(false)
const hasLoadedAddIconModal = shallowRef(false)
const hasLoadedSettingsModal = shallowRef(false)

const itabStore = useItabStore()
const { activeTab, isEditingHomepage } = storeToRefs(itabStore)
useTheme(itabStore)
const {
  isMobile: isMobileViewport,
  colNum,
  iconSize: responsiveIconSize,
  gridSpacing,
  officeGridGap,
} = useResponsive(() => itabStore.settings)
const mobileSidebarOpen = shallowRef(false)
const { contextMenu, desktopMenu, openLayoutMenu, openDesktopMenu, closeLayoutMenu } =
  useContextMenu()
const { getAppLink, getWidgetComponent, getWidgetProps, getLayoutSize } = useGridItems(itabStore)
const {
  isAddModalOpen,
  activeTabChineseName,
  editingLink,
  initialModalTab,
  openAddModal,
  openEditModal,
  closeModal,
  handleAddLink,
  handleUpdateLink,
} = useIconModal(itabStore)
useHomepageEditingExit(itabStore)

watch(isAddModalOpen, (isOpen) => {
  if (isOpen) {
    hasLoadedAddIconModal.value = true
  }
})

watch(isSettingsModalOpen, (isOpen) => {
  if (isOpen) {
    if (isMobileViewport.value) {
      isSettingsModalOpen.value = false
      return
    }
    hasLoadedSettingsModal.value = true
  }
})

// Sync layout grid column adjustments with Pinia store
watch(
  colNum,
  (newCols) => {
    itabStore.updateLayoutCols(newCols)
  },
  { immediate: true },
)

const currentLayout = computed<Layout>({
  get() {
    return itabStore.layouts[itabStore.activeTab] ?? []
  },
  set(val) {
    itabStore.updateLayout(itabStore.activeTab, val)
  },
})
const layoutHistory = useLayoutHistory(activeTab, currentLayout, colNum)
useGlobalShortcuts({
  itabStore,
  isSettingsModalOpen,
  isAddModalOpen,
  isQuickSearchOpen,
  openQuickSearch: () => (isQuickSearchOpen.value = true),
  isDesktopManagerOpen,
  openDesktopManager: () => (isDesktopManagerOpen.value = true),
  undoLayout: () => !itabStore.layoutLocked && layoutHistory.undo(),
  redoLayout: () => !itabStore.layoutLocked && layoutHistory.redo(),
  closeContextMenu: closeLayoutMenu,
})

const sidebarNavItems = computed(() => itabStore.sidebarNavItems)
const { showTabBanner, bannerTabName, bannerTabIcon, triggerTabBanner } =
  useTabBanner(sidebarNavItems)

const { isSwitchingWallpaper, wallpaperBackgroundStyle, switchOnlineWallpaper } =
  useWallpaper(itabStore)

watch(
  () => itabStore.activeTab,
  (newTab) => {
    closeLayoutMenu()
    triggerTabBanner(newTab)
  },
)

const tabOrder = computed(() => sidebarNavItems.value.map((item) => item.id))

function selectTab(tabId: TabId) {
  itabStore.activeTab = tabId
  mobileSidebarOpen.value = false
}

function openSettingsFromSidebar() {
  mobileSidebarOpen.value = false
  if (isMobileViewport.value) return
  isSettingsModalOpen.value = true
}

function openQuickSearchFromSidebar() {
  isQuickSearchOpen.value = true
  mobileSidebarOpen.value = false
}

function openDesktopManagerFromSidebar() {
  isDesktopManagerOpen.value = true
  mobileSidebarOpen.value = false
}

function selectAdjacentTab(direction: 1 | -1) {
  const currentIndex = tabOrder.value.indexOf(itabStore.activeTab)
  if (currentIndex === -1) return

  const nextIndex = currentIndex + direction
  const nextTab = tabOrder.value[nextIndex]
  if (nextTab) {
    itabStore.activeTab = nextTab
  }
}

const { handleTabStageWheel } = useTabWheelNavigation({
  onSwitchTab: selectAdjacentTab,
})

function handleAddComponent(widgetId: WidgetId, size?: LayoutSize) {
  itabStore.addWidgetToTab(itabStore.activeTab, widgetId, size)
}

function startEditing() {
  itabStore.isEditingHomepage = true
  closeLayoutMenu()
}

function toggleSimpleMode() {
  itabStore.settings.layoutMode = itabStore.settings.layoutMode === 'simple' ? 'widget' : 'simple'
}

const {
  activeLayoutSize,
  handleSetLayoutSize,
  handleOpenTab,
  handleEditIcon,
  handleDeleteItem,
  handleDesktopContextMenu,
  handleDesktopAddItem,
  handleDesktopSwitchWallpaper,
  handleDesktopToggleEdit,
  handleDesktopToggleSimpleMode,
  handleDesktopOpenSettings,
} = useAppContextActions({
  activeTab,
  currentLayout,
  contextMenu,
  isEditingHomepage,
  isSettingsModalOpen,
  getAppLink,
  getLayoutSize,
  setItemSize: itabStore.setItemSize,
  removeItem(tab, itemId) {
    if (
      isArchivableWidget(itemId) &&
      !window.confirm('从桌面移除此组件？数据将保留，可在添加组件时恢复。')
    )
      return
    const item = getAppLink(itemId)
    if (
      item?.children &&
      !window.confirm(`删除“${item.label}”及其中的 ${item.children.length} 个网站？`)
    )
      return
    itabStore.removeItem(tab, itemId)
  },
  openEditModal,
  openAddModal,
  openDesktopMenu,
  closeLayoutMenu,
  switchOnlineWallpaper,
  toggleSimpleMode,
})

const pageStyle = computed(() => {
  const s = itabStore.settings
  const isCircle = s.iconStyle === 'circle'
  return {
    gridTemplateColumns:
      s.sidebarAutoHide || isMobileViewport.value
        ? 'minmax(0, 1fr)'
        : s.sidebarPosition === 'right'
          ? 'minmax(0, 1fr) var(--app-sidebar-width)'
          : 'var(--app-sidebar-width) minmax(0, 1fr)',
    '--app-sidebar-width': `${s.sidebarWidth}px`,
    '--widget-radius-1x1': isCircle ? '50%' : `${s.iconRadius}px`,
    '--widget-radius-1x2': isCircle ? '20px' : `${Math.round(s.iconRadius * 1.2)}px`,
    '--widget-radius-2x1': isCircle ? '22px' : `${Math.round(s.iconRadius * 1.3)}px`,
    '--widget-radius-2x2': isCircle ? '24px' : `${Math.round(s.iconRadius * 1.4)}px`,
    '--widget-radius-2x4': isCircle ? '24px' : `${Math.round(s.iconRadius * 1.4)}px`,
  }
})

const effectiveGridSpacing = gridSpacing

const effectiveRowSpacing = computed(() =>
  itabStore.settings.syncSpacing
    ? effectiveGridSpacing.value
    : isMobileViewport.value
      ? Math.max(officeGridGap.value, itabStore.settings.iconTextSize + 4)
      : Math.max(officeGridGap.value, itabStore.settings.iconTextSize + 12),
)

const effectiveRowHeight = computed(() => {
  const s = itabStore.settings
  return (
    Math.round(responsiveIconSize.value * 0.9) +
    (s.showIconName ? s.iconTextSize + s.iconLabelGap + 4 : 0)
  )
})
</script>

<template>
  <div class="itab-page grid h-dvh w-screen overflow-hidden relative z-10" :style="pageStyle">
    <a class="skip-desktop" href="#desktop-main">跳到桌面</a>
    <StorageWarning />
    <WallpaperLayer
      :wallpaper-background-style="wallpaperBackgroundStyle"
      :wallpaper-mask="itabStore.settings.wallpaperMask"
    />

    <div
      v-if="isMobileViewport && mobileSidebarOpen"
      class="mobile-sidebar-backdrop"
      aria-hidden="true"
      @click="mobileSidebarOpen = false"
    />

    <SidebarRail
      :active-tab="itabStore.activeTab"
      :items="sidebarNavItems"
      :auto-hide="itabStore.settings.sidebarAutoHide || isMobileViewport"
      :force-revealed="isMobileViewport && mobileSidebarOpen"
      :position="itabStore.settings.sidebarPosition"
      @select-tab="selectTab"
      @update-item="itabStore.updateSidebarNavItem"
      @delete-item="itabStore.deleteSidebarNavItem"
      @move-item="itabStore.moveChannel"
      @create-item="itabStore.createSidebarNavItem"
      @open-settings="openSettingsFromSidebar"
      @open-quick-search="openQuickSearchFromSidebar"
      @open-desktop-manager="openDesktopManagerFromSidebar"
      :style="{
        order: itabStore.settings.sidebarPosition === 'right' ? 1 : 0,
        '--sidebar-opacity': itabStore.settings.sidebarOpacity,
        '--sidebar-border-right':
          itabStore.settings.sidebarPosition === 'right' ? '0' : '1px solid var(--app-border)',
        '--sidebar-border-left':
          itabStore.settings.sidebarPosition === 'right' ? '1px solid var(--app-border)' : '0',
      }"
    />

    <main
      id="desktop-main"
      tabindex="-1"
      aria-label="桌面"
      class="main-canvas relative grid min-h-0 overflow-hidden"
      @contextmenu="handleDesktopContextMenu"
    >
      <button
        v-if="isMobileViewport"
        class="mobile-menu-btn"
        type="button"
        aria-label="打开导航菜单"
        @click="mobileSidebarOpen = true"
      >
        <span class="material-symbols-outlined">menu</span>
      </button>
      <TopActionCluster
        :is-simple-mode="itabStore.settings.layoutMode === 'simple'"
        :show-wallpaper-switch="itabStore.settings.showWallpaperSwitch"
        :is-switching-wallpaper="isSwitchingWallpaper"
        @toggle-simple-mode="toggleSimpleMode"
        @switch-wallpaper="switchOnlineWallpaper"
      />
      <ClockSearch />

      <TabChangeBanner :show="showTabBanner" :icon="bannerTabIcon" :name="bannerTabName" />

      <TabGridStage
        v-if="itabStore.settings.layoutMode === 'widget'"
        :layout="currentLayout"
        @update:layout="layoutHistory.recordDrop"
        :active-tab="itabStore.activeTab"
        :col-num="colNum"
        :row-height="effectiveRowHeight"
        :spacing="effectiveGridSpacing"
        :row-gap="effectiveRowSpacing"
        :sync-spacing="itabStore.settings.syncSpacing"
        :icon-size="responsiveIconSize"
        :icon-name-color="itabStore.settings.iconNameColor"
        :icon-text-size="itabStore.settings.iconTextSize"
        :icon-label-gap="itabStore.settings.iconLabelGap"
        :icon-max-width="itabStore.settings.iconMaxWidth"
        :icon-unit="itabStore.settings.iconUnit"
        :is-editing-homepage="itabStore.isEditingHomepage"
        :can-undo-layout="layoutHistory.canUndo.value"
        :can-redo-layout="layoutHistory.canRedo.value"
        :context-menu="contextMenu"
        :active-layout-size="activeLayoutSize"
        :get-widget-component="getWidgetComponent"
        :get-widget-props="getWidgetProps"
        :get-layout-size="getLayoutSize"
        @wheel="handleTabStageWheel"
        @open-layout-menu="openLayoutMenu"
        @delete-item="handleDeleteItem"
        @add-url="openAddModal('custom')"
        @add-component="openAddModal('widget')"
        @select-size="handleSetLayoutSize"
        @open-tab="handleOpenTab"
        @edit-icon="handleEditIcon"
        @close-menu="closeLayoutMenu"
        @edit-homepage="startEditing"
        @undo-layout="!itabStore.layoutLocked && layoutHistory.undo()"
        @redo-layout="!itabStore.layoutLocked && layoutHistory.redo()"
      />

      <footer v-if="itabStore.settings.showQuote" class="footer-quote">
        <p>
          「 努力的意义从来不在于它一定要带来什么结果，而在于那个主动自发地发挥与实践潜能的过程。 」
        </p>
      </footer>

      <DesktopContextMenu
        v-if="desktopMenu"
        :x="desktopMenu.x"
        :y="desktopMenu.y"
        :is-editing-homepage="itabStore.isEditingHomepage"
        :is-simple-mode="itabStore.settings.layoutMode === 'simple'"
        :is-switching-wallpaper="isSwitchingWallpaper"
        @add-item="handleDesktopAddItem"
        @switch-wallpaper="handleDesktopSwitchWallpaper"
        @toggle-edit-homepage="handleDesktopToggleEdit"
        @toggle-simple-mode="handleDesktopToggleSimpleMode"
        @open-settings="handleDesktopOpenSettings"
      />
    </main>

    <AddIconModal
      v-if="hasLoadedAddIconModal"
      :is-open="isAddModalOpen"
      :active-tab-name="activeTabChineseName"
      :editing-link="editingLink"
      :initial-tab="initialModalTab"
      @close="closeModal"
      @add-link="handleAddLink"
      @update-link="handleUpdateLink"
      @add-component="handleAddComponent"
    />

    <WelcomeGuide v-if="showWelcome" @done="finishWelcome" />
    <DesktopManager
      v-if="isDesktopManagerOpen"
      :open="isDesktopManagerOpen"
      @close="isDesktopManagerOpen = false"
      @edit="startEditing"
    />

    <DesktopQuickSearch
      v-if="isQuickSearchOpen"
      :open="isQuickSearchOpen"
      @close="isQuickSearchOpen = false"
    />

    <SettingsModal
      @welcome="replayWelcome"
      v-if="hasLoadedSettingsModal"
      :is-open="isSettingsModalOpen"
      @close="isSettingsModalOpen = false"
    />
  </div>
</template>

<style scoped>
.skip-desktop {
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 200000;
  padding: 10px 18px;
  background: var(--app-surface-strong);
  color: var(--app-text-primary);
  border-radius: 12px;
  transform: translateY(-160%);
}
.skip-desktop:focus {
  transform: none;
}
.itab-page {
  font-family:
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
  position: relative;
}

.main-canvas {
  position: relative;
  z-index: 3;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows:
    4dvh
    28dvh
    var(--main-content-row)
    2dvh
    5dvh;
  justify-items: center;
  padding: var(--app-main-padding-top) var(--app-main-padding-x) 0;
}

.footer-quote {
  grid-row: 5;
  display: flex;
  width: min(var(--app-content-max-width), 100%);
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.footer-quote p {
  margin: 0;
  max-width: 760px;
  border-radius: 999px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  padding: 4px 24px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  backdrop-filter: blur(28px);
  color: rgba(255, 255, 255, 0.68);
  font-size: 12px;
  font-style: italic;
  font-weight: 300;
  line-height: 16px;
}

@media (max-width: 1120px) {
  .footer-quote {
    padding-left: 0;
  }
}

@media (max-width: 720px) {
  .main-canvas {
    grid-template-rows:
      44px
      auto
      minmax(0, 1fr);
    gap: 6px;
  }

  .footer-quote {
    display: none;
  }
}

.mobile-sidebar-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(0, 0, 0, 0.36);
  backdrop-filter: blur(2px);
}

.mobile-menu-btn {
  grid-row: 1;
  grid-column: 1;
  justify-self: start;
  position: relative;
  z-index: 20;
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.88);
  cursor: pointer;
  backdrop-filter: blur(28px);
}

.mobile-menu-btn .material-symbols-outlined {
  font-size: 20px;
}

@media (max-height: 820px) and (min-width: 900px) {
  .footer-quote p {
    padding-block: 3px;
  }
}
</style>
