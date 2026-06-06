<script setup lang="ts">
import ClockSearch from './components/itab/ClockSearch.vue'
import SidebarRail from './components/itab/SidebarRail.vue'
import StatusButton from './components/itab/StatusButton.vue'
import ContextMenu from './components/itab/ContextMenu.vue'
import { useClock } from './composables/useClock'
import { useResponsive } from './composables/useResponsive'
import { useContextMenu } from './composables/useContextMenu'
import { useGridItems } from './composables/useGridItems'
import { useHomepageEditingExit } from './composables/useHomepageEditingExit'
import { useIconModal } from './composables/useIconModal'
import { useTabBanner } from './composables/useTabBanner'
import { useTabWheelNavigation } from './composables/useTabWheelNavigation'
import { useItabStore } from './stores/itab'
import { GridItem, GridLayout, type Layout } from 'grid-layout-plus'
import type { LayoutSize, TabId } from './types/itab'
import type { WidgetId } from './types/itab'
import { computed, onMounted, shallowRef, watch } from 'vue'
import AddIconModal from './components/itab/AddIconModal.vue'
import SettingsModal from './components/itab/SettingsModal.vue'

const officeGridRowHeight = 88
const isSettingsModalOpen = shallowRef(false)

const itabStore = useItabStore()
const { colNum, officeGridGap } = useResponsive()
const { contextMenu, openLayoutMenu, closeLayoutMenu } = useContextMenu()
const { getAppLink, getWidgetComponent, getWidgetProps, getLayoutSize } = useGridItems(itabStore)
const {
  isAddModalOpen,
  activeTabChineseName,
  editingLink,
  openAddModal,
  openEditModal,
  closeModal,
  handleAddLink,
  handleUpdateLink,
} = useIconModal(itabStore)
useHomepageEditingExit(itabStore)

// Sync layout grid column adjustments with Pinia store
watch(colNum, (newCols) => {
  itabStore.updateLayoutCols(newCols)
}, { immediate: true })

const currentLayout = computed<Layout>({
  get() {
    return itabStore.layouts[itabStore.activeTab] ?? []
  },
  set(val) {
    itabStore.updateLayout(itabStore.activeTab, val)
  },
})

const sidebarNavItems = computed(() => itabStore.sidebarNavItems)
const { showTabBanner, bannerTabName, bannerTabIcon, triggerTabBanner } = useTabBanner(sidebarNavItems)

const tabStageRef = shallowRef<HTMLElement | null>(null)
const isSwitchingWallpaper = shallowRef(false)
const wallpaperLastSwitchKey = 'itab-wallpaper-last-switch'
const pexelsApiKey = ((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_PEXELS_API_KEY || '').trim()
const wallpaperBackgroundStyle = computed(() => ({
  backgroundImage: itabStore.settings.wallpaperUrl ? `url("${itabStore.settings.wallpaperUrl}")` : undefined,
  backgroundSize: itabStore.settings.wallpaperUrl ? 'cover' : undefined,
  backgroundPosition: itabStore.settings.wallpaperUrl ? 'center' : undefined,
  filter: `blur(${itabStore.settings.wallpaperBlur}px)`,
  transform: `scale(${1 + itabStore.settings.wallpaperBlur / 150})`,
}))

interface PexelsPhoto {
  photographer: string
  photographer_url: string
  url: string
  src: {
    landscape: string
    large2x: string
    original: string
  }
}

interface PexelsSearchResponse {
  photos: PexelsPhoto[]
}

const fallbackWallpapers = [
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1472214222541-d510753a4707?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1475924156734-496f6cac6ec1?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1433832597046-4f10e10ac764?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&w=1920&q=80'
]

async function switchOnlineWallpaper() {
  if (isSwitchingWallpaper.value) {
    return
  }

  isSwitchingWallpaper.value = true
  try {
    if (!pexelsApiKey) {
      // Switch using fallback wallpapers list
      const currentUrl = itabStore.settings.wallpaperUrl
      const available = fallbackWallpapers.filter(url => url !== currentUrl)
      const randomUrl = (available[Math.floor(Math.random() * available.length)] || fallbackWallpapers[0]) as string
      
      itabStore.settings.wallpaperUrl = randomUrl
      itabStore.settings.wallpaperSource = 'default'
      itabStore.settings.wallpaperAuthor = 'Unsplash Curated'
      itabStore.settings.wallpaperAuthorUrl = 'https://unsplash.com'
      itabStore.settings.wallpaperDownloadUrl = randomUrl
      localStorage.setItem(wallpaperLastSwitchKey, String(Date.now()))
      return
    }

    const page = Math.max(1, Math.floor(Math.random() * 30))
    const response = await fetch(`https://api.pexels.com/v1/search?query=nature%20wallpaper&orientation=landscape&per_page=1&page=${page}`, {
      headers: {
        Authorization: pexelsApiKey,
      },
    })

    if (!response.ok) {
      return
    }

    const data = await response.json() as PexelsSearchResponse
    const photo = data.photos[0]
    if (!photo) {
      return
    }

    itabStore.settings.wallpaperUrl = photo.src.large2x || photo.src.landscape || photo.src.original
    itabStore.settings.wallpaperSource = 'pexels'
    itabStore.settings.wallpaperAuthor = photo.photographer
    itabStore.settings.wallpaperAuthorUrl = photo.photographer_url
    itabStore.settings.wallpaperDownloadUrl = photo.src.original || photo.url
    localStorage.setItem(wallpaperLastSwitchKey, String(Date.now()))
  } finally {
    isSwitchingWallpaper.value = false
  }
}

function refreshAutoWallpaperIfNeeded() {
  if (itabStore.settings.autoWallpaper === 'none' || !pexelsApiKey) {
    return
  }

  const lastSwitch = Number(localStorage.getItem(wallpaperLastSwitchKey) || 0)
  const interval = itabStore.settings.autoWallpaper === 'hourly' ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000
  if (Date.now() - lastSwitch >= interval) {
    void switchOnlineWallpaper()
  }
}

onMounted(refreshAutoWallpaperIfNeeded)

watch(
  () => itabStore.settings.autoWallpaper,
  refreshAutoWallpaperIfNeeded
)

watch(() => itabStore.activeTab, (newTab) => {
  triggerTabBanner(newTab)
  if (tabStageRef.value) {
    tabStageRef.value.scrollTop = 0
  }
})

// Clock composable
const { clockLabel, dateLabel } = useClock()
const tabOrder = computed(() => sidebarNavItems.value.map((item) => item.id))

function selectTab(tabId: TabId) {
  itabStore.activeTab = tabId
}

function selectAdjacentTab(direction: 1 | -1) {
  const currentIndex = tabOrder.value.indexOf(itabStore.activeTab)
  if (currentIndex === -1) {
    return
  }

  const nextIndex = currentIndex + direction
  const nextTab = tabOrder.value[nextIndex]
  if (nextTab) {
    itabStore.activeTab = nextTab
  }
}

const { handleTabStageWheel } = useTabWheelNavigation({
  onSwitchTab: selectAdjacentTab,
})

const activeLayoutSize = computed(() => {
  const item = currentLayout.value.find((layoutItem) => layoutItem.i === contextMenu.value?.itemId)
  return item ? getLayoutSize(item) : '1x1'
})

function handleSetLayoutSize(size: LayoutSize) {
  if (!contextMenu.value) return
  itabStore.setItemSize(itabStore.activeTab, contextMenu.value.itemId, size)
  closeLayoutMenu()
}

function handleOpenTab() {
  if (!contextMenu.value) return
  const link = getAppLink(contextMenu.value.itemId)
  if (link && link.url) {
    window.open(link.url, '_blank', 'noopener,noreferrer')
  }
  closeLayoutMenu()
}

function handleEditIcon() {
  if (!contextMenu.value) return
  const link = getAppLink(contextMenu.value.itemId)
  if (link) {
    openEditModal(link)
  }
  closeLayoutMenu()
}

function handleDeleteItem(itemId?: string) {
  const targetId = itemId || contextMenu.value?.itemId
  if (!targetId) return
  itabStore.removeItem(itabStore.activeTab, targetId)
  closeLayoutMenu()
}

function handleAddComponent(widgetId: WidgetId) {
  itabStore.addWidgetToTab(itabStore.activeTab, widgetId)
}

</script>

<template>
  <div 
    class="itab-page grid h-dvh w-screen overflow-hidden text-white relative z-10"
    :style="{
      gridTemplateColumns: itabStore.settings.sidebarPosition === 'right' ? 'minmax(0, 1fr) var(--app-sidebar-width)' : 'var(--app-sidebar-width) minmax(0, 1fr)',
      '--app-sidebar-width': `${itabStore.settings.sidebarWidth}px`,
      '--widget-radius-1x1': itabStore.settings.iconStyle === 'circle' ? '50%' : `${itabStore.settings.iconRadius}px`,
      '--widget-radius-1x2': itabStore.settings.iconStyle === 'circle' ? '20px' : `${Math.round(itabStore.settings.iconRadius * 1.2)}px`,
      '--widget-radius-2x1': itabStore.settings.iconStyle === 'circle' ? '22px' : `${Math.round(itabStore.settings.iconRadius * 1.3)}px`,
      '--widget-radius-2x2': itabStore.settings.iconStyle === 'circle' ? '24px' : `${Math.round(itabStore.settings.iconRadius * 1.4)}px`,
      '--widget-radius-2x4': itabStore.settings.iconStyle === 'circle' ? '24px' : `${Math.round(itabStore.settings.iconRadius * 1.4)}px`
    }"
  >
    <!-- Wallpaper & mask layer -->
    <div 
      class="wallpaper-background" 
      :style="wallpaperBackgroundStyle"
    ></div>
    <div 
      class="wallpaper-mask" 
      :style="{
        backgroundColor: `rgba(0, 0, 0, ${itabStore.settings.wallpaperMask})`
      }"
    ></div>

    <SidebarRail 
      :active-tab="itabStore.activeTab" 
      :items="sidebarNavItems" 
      @select-tab="selectTab" 
      @update-item="itabStore.updateSidebarNavItem"
      @delete-item="itabStore.deleteSidebarNavItem"
      @create-item="itabStore.createSidebarNavItem"
      @open-settings="isSettingsModalOpen = true"
      :style="{
        order: itabStore.settings.sidebarPosition === 'right' ? 1 : 0,
        '--sidebar-opacity': itabStore.settings.sidebarOpacity,
        '--sidebar-border-right': itabStore.settings.sidebarPosition === 'right' ? '0' : '1px solid rgba(255, 255, 255, 0.08)',
        '--sidebar-border-left': itabStore.settings.sidebarPosition === 'right' ? '1px solid rgba(255, 255, 255, 0.08)' : '0'
      }"
    />

    <main class="main-canvas relative grid min-h-0 overflow-hidden">
      <div class="top-action-cluster">
        <StatusButton />
        <button
          class="wallpaper-switch-btn"
          type="button"
          :disabled="isSwitchingWallpaper"
          title="切换壁纸"
          @click="switchOnlineWallpaper"
        >
          <span class="material-symbols-outlined">wallpaper</span>
        </button>
      </div>
      <ClockSearch />

      <!-- Tab Change Banner -->
      <Transition name="banner-fade">
        <div v-if="showTabBanner" class="tab-change-banner">
          <span class="material-symbols-outlined banner-icon">{{ bannerTabIcon }}</span>
          <span class="banner-text">{{ bannerTabName }}</span>
        </div>
      </Transition>

      <section 
        v-if="itabStore.settings.layoutMode === 'widget'"
        ref="tabStageRef" 
        class="tab-stage" 
        aria-live="polite" 
        @wheel="handleTabStageWheel"
        :style="{ maxWidth: `${itabStore.settings.iconMaxWidth}${itabStore.settings.iconUnit}` }"
      >
        <Transition name="tab-slide" mode="out-in">
          <GridLayout
            :key="itabStore.activeTab"
            v-model:layout="currentLayout"
            class="office-layout"
            :col-num="colNum"
            :row-height="officeGridRowHeight"
            :margin="[
              itabStore.settings.syncSpacing ? itabStore.settings.iconSpacing : officeGridGap, 
              itabStore.settings.syncSpacing ? itabStore.settings.iconSpacing : officeGridGap
            ]"
            :style="{ 
              '--grid-row-gap': `${itabStore.settings.syncSpacing ? itabStore.settings.iconSpacing : officeGridGap}px`, 
              '--col-num': colNum,
              '--icon-unit-size': `${itabStore.settings.iconSize}px`
            }"
            :is-bounded="true"
            :is-draggable="true"
            :is-resizable="false"
            :vertical-compact="true"
            :use-css-transforms="true"
          >
            <GridItem
              v-for="item in currentLayout"
              :key="item.i"
              class="office-grid-item"
              v-bind="item"
              drag-ignore-from="input, textarea, select, .layout-context-menu, .add-hover-menu, .add-menu-item, .delete-btn-overlay, .city-config-btn, .inline-search-bar, .close-drawer-btn, .search-confirm-btn, .converter-shortcut-btn, .nav-arrow, .btn-ctrl, .btn-op, .btn-num, .btn-eq, .shortcut-item-link, .grid-shortcut-link, .folder-shortcut-row, .links-shortcut-card, .panel-more-btn, .header-import-btn"
              @contextmenu.prevent.stop="String(item.i) !== 'app:add' && openLayoutMenu($event, String(item.i))"
            >
              <!-- Delete/Close Button for Edit Homepage mode -->
              <button
                v-if="itabStore.isEditingHomepage && String(item.i) !== 'app:add'"
                class="delete-btn-overlay"
                type="button"
                @pointerdown.stop
                @mousedown.stop
                @click.stop.prevent="handleDeleteItem(String(item.i))"
              >
                <span class="material-symbols-outlined delete-icon">close</span>
              </button>

              <component
                :is="getWidgetComponent(String(item.i))"
                class="grid-content"
                :class="{ 'jiggle-animation': itabStore.isEditingHomepage && String(item.i) !== 'app:add' }"
                :style="{ '--icon-unit-size': `${itabStore.settings.iconSize}px` }"
                :layout-size="getLayoutSize(item)"
                v-bind="getWidgetProps(item)"
                @add-url="openAddModal"
                @add-component="openAddModal"
              />
            </GridItem>
          </GridLayout>
        </Transition>

        <ContextMenu
          v-if="contextMenu"
          :x="contextMenu.x"
          :y="contextMenu.y"
          :active-size="activeLayoutSize"
          :is-component="contextMenu.itemId.startsWith('component:')"
          @select-size="handleSetLayoutSize"
          @open-tab="handleOpenTab"
          @edit-icon="handleEditIcon"
          @edit-homepage="itabStore.isEditingHomepage = true"
          @delete-item="handleDeleteItem"
        />

      </section>

      <footer v-if="itabStore.settings.showQuote" class="footer-quote">
        <p>「 努力的意义从来不在于它一定要带来什么结果，而在于那个主动自发地发挥与实践潜能的过程。 」</p>
      </footer>
    </main>

    <!-- Glassmorphic Add/Edit Website/Widget Modal -->
    <AddIconModal
      :is-open="isAddModalOpen"
      :active-tab-name="activeTabChineseName"
      :editing-link="editingLink"
      @close="closeModal"
      @add-link="handleAddLink"
      @update-link="handleUpdateLink"
      @add-component="handleAddComponent"
    />

    <!-- Settings Dialog Modal -->
    <SettingsModal
      :is-open="isSettingsModalOpen"
      @close="isSettingsModalOpen = false"
    />
  </div>
</template>

<style scoped>
.itab-page {
  font-family:
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
  position: relative;
}

.wallpaper-background {
  position: absolute;
  inset: 0;
  z-index: 1;
  background:
    radial-gradient(circle at 86% 18%, rgba(253, 224, 71, 0.92) 0, transparent 34%),
    radial-gradient(circle at 9% 10%, rgba(134, 239, 172, 0.82) 0, transparent 34%),
    radial-gradient(circle at 47% 80%, rgba(13, 148, 136, 0.9) 0, transparent 57%),
    linear-gradient(135deg, #10213d 0%, #102b33 45%, #101827 100%);
  pointer-events: none;
  transition: filter 300ms ease, transform 300ms ease;
}

.wallpaper-mask {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  transition: background-color 200ms ease;
}

.top-action-cluster {
  grid-row: 1;
  justify-self: end;
  position: relative;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 10px;
}

.top-action-cluster :deep(.status-button) {
  grid-row: auto;
  justify-self: auto;
}

.wallpaper-switch-btn {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.86);
  cursor: pointer;
  backdrop-filter: blur(36px);
  transition: background 220ms ease, transform 220ms ease, opacity 160ms ease;
}

.wallpaper-switch-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: scale(1.05);
}

.wallpaper-switch-btn:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.wallpaper-switch-btn .material-symbols-outlined {
  font-size: 22px;
  font-variation-settings: 'FILL' 1, 'wght' 300, 'GRAD' 0, 'opsz' 24;
}

.main-canvas {
  position: relative;
  z-index: 3;
  grid-template-rows:
    4dvh
    28dvh
    var(--main-content-row)
    2dvh
    5dvh;
  justify-items: center;
  padding: var(--app-main-padding-top) var(--app-main-padding-x) 0;
}

.tab-stage {
  position: relative;
  grid-row: 3;
  width: min(var(--app-content-max-width), 100%);
  height: 100%;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-width: none;
  scrollbar-gutter: stable;
  padding-top: 0;
  padding-bottom: 24px;
}

.tab-stage:has(.tab-slide-enter-active),
.tab-stage:has(.tab-slide-leave-active) {
  overflow: visible;
}

.office-layout {
  min-height: var(--office-grid-height);
  overflow: visible;
  container-type: inline-size;
  --vgl-placeholder-bg: rgba(255, 255, 255, 0.16);
  --vgl-placeholder-opacity: 100%;

  /* 基础网格系统及自适应磁贴比例的 CSS 变量声明 */
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-4: calc(3 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));
}

.tab-stage::-webkit-scrollbar {
  display: none;
}

.office-grid-item {
  display: flex;
  overflow: visible;
  border-radius: 24px;
}

.office-grid-item :deep(.grid-content) {
  width: 100%;
  height: 100%;
}

.office-layout :deep(.vgl-item--placeholder) {
  border: 1px dashed rgba(255, 255, 255, 0.34);
  border-radius: var(--widget-radius-1x1, 18px);
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.14), rgba(160, 208, 203, 0.08));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 12px 28px rgba(0, 0, 0, 0.14);
  backdrop-filter: blur(10px);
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
  .tab-stage {
    width: min(var(--app-content-max-width), 100%);
  }

  .footer-quote {
    padding-left: 0;
  }
}

@media (max-width: 720px) {
  .footer-quote {
    padding-left: 0;
  }
}

@media (max-height: 820px) and (min-width: 900px) {
  .footer-quote p {
    padding-block: 3px;
  }
}

/* Tab Change Banner styles */
.tab-change-banner {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 24px 44px;
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(18, 18, 18, 0.76);
  backdrop-filter: blur(30px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 20px 50px rgba(0, 0, 0, 0.45);
  pointer-events: none;
}

.banner-icon {
  font-size: 48px;
  color: #a0d0cb;
}

.banner-text {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
  letter-spacing: 1px;
}

/* Banner Transition */
.banner-fade-enter-active,
.banner-fade-leave-active {
  transition: opacity 250ms ease, transform 250ms cubic-bezier(0.16, 1, 0.3, 1);
}
.banner-fade-enter-from {
  opacity: 0;
  transform: translate(-50%, -40%) scale(0.92);
}
.banner-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -60%) scale(0.92);
}

/* Tab Switching sliding transitions */
.tab-slide-enter-active,
.tab-slide-leave-active {
  transition: opacity 320ms ease, transform 320ms cubic-bezier(0.16, 1, 0.3, 1);
  will-change: transform, opacity;
}

.tab-slide-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.tab-slide-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

/* Edit homepage mode and delete overlay styles */
.delete-btn-overlay {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(30, 41, 59, 0.85);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  z-index: 100;
  transition: all 180ms ease;
  padding: 0;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
}

.delete-btn-overlay:hover {
  background: rgba(239, 68, 68, 0.95);
  color: #fff;
  border-color: rgba(255, 255, 255, 0.3);
  transform: scale(1.1);
}

.delete-icon {
  font-size: 14px !important;
  font-weight: bold;
}



/* iOS Jiggle/Shake Animation */
@keyframes jiggle {
  0% {
    transform: rotate(-1deg);
  }
  50% {
    transform: rotate(1deg);
  }
  100% {
    transform: rotate(-1deg);
  }
}

.jiggle-animation {
  animation: jiggle 0.24s ease-in-out infinite;
}

/* Add slight timing variations to alternate children for organic jiggle feel */
.office-grid-item:nth-child(even) .jiggle-animation {
  animation-duration: 0.27s;
  animation-delay: -0.06s;
}

.office-grid-item:nth-child(3n) .jiggle-animation {
  animation-duration: 0.22s;
  animation-delay: -0.15s;
}
</style>
