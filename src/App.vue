<script setup lang="ts">
import AppIconTile from './components/itab/AppIconTile.vue'
import ClockSearch from './components/itab/ClockSearch.vue'
import NoteWidget from './components/itab/NoteWidget.vue'
import SidebarRail from './components/itab/SidebarRail.vue'
import StatusButton from './components/itab/StatusButton.vue'
import ContextMenu from './components/itab/ContextMenu.vue'
import { useClock } from './composables/useClock'
import { useResponsive } from './composables/useResponsive'
import { useContextMenu } from './composables/useContextMenu'
import { useItabStore } from './stores/itab'
import { appLinksByTab, navItems } from './data/itab'
import { GridItem, GridLayout, type Layout } from 'grid-layout-plus'
import type { LayoutSize, TabId } from './types/itab'
import { ref, computed, shallowRef, watch, onMounted, onUnmounted } from 'vue'
import AddIconModal from './components/itab/AddIconModal.vue'

const officeGridRowHeight = 88

const itabStore = useItabStore()
const { colNum, officeGridGap } = useResponsive()
const { contextMenu, openLayoutMenu, closeLayoutMenu } = useContextMenu()

// Add Modal States
const isAddModalOpen = shallowRef(false)

const activeTabChineseName = computed(() => {
  const names: Record<TabId, string> = {
    search: '搜索探索',
    favorite: '我的收藏',
    office: '主页办公',
    games: '游戏娱乐',
    shopping: '购物清单',
    code: '开发工具',
    cloud: '云端空间',
    school: '学习资料',
  }
  return names[itabStore.activeTab] || itabStore.activeTab
})

function handleAddLink(payload: { label: string; url: string; iconText?: string; symbol?: string; imageBgColor?: string }) {
  itabStore.addLinkToTab(itabStore.activeTab, payload)
  isAddModalOpen.value = false
}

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

// Tab banner banner visibility / triggering
const showTabBanner = shallowRef(false)
const bannerTabName = shallowRef('')
const bannerTabIcon = shallowRef('')
let bannerTimeoutId: number | undefined

function triggerTabBanner(tabId: TabId) {
  const navItem = navItems.find((item) => item.id === tabId)
  if (!navItem) return

  const names: Record<TabId, string> = {
    search: '搜索探索',
    favorite: '我的收藏',
    office: '主页办公',
    games: '游戏娱乐',
    shopping: '购物清单',
    code: '开发工具',
    cloud: '云端空间',
    school: '学习资料',
  }

  bannerTabName.value = names[tabId] || tabId
  bannerTabIcon.value = navItem.icon
  showTabBanner.value = true

  if (bannerTimeoutId) {
    clearTimeout(bannerTimeoutId)
  }
  bannerTimeoutId = window.setTimeout(() => {
    showTabBanner.value = false
  }, 900)
}

const tabStageRef = shallowRef<HTMLElement | null>(null)

watch(() => itabStore.activeTab, (newTab) => {
  triggerTabBanner(newTab)
  if (tabStageRef.value) {
    tabStageRef.value.scrollTop = 0
  }
})

// Clock composable
const { clockLabel, dateLabel } = useClock()
const tabOrder = navItems.map((item) => item.id)

function selectTab(tabId: TabId) {
  itabStore.activeTab = tabId
}

function selectAdjacentTab(direction: 1 | -1) {
  const currentIndex = tabOrder.indexOf(itabStore.activeTab)
  if (currentIndex === -1) {
    return
  }

  const nextIndex = currentIndex + direction
  const nextTab = tabOrder[nextIndex]
  if (nextTab) {
    itabStore.activeTab = nextTab
  }
}

function getAppLink(itemId: string) {
  if (!itemId.startsWith('app:')) {
    return null
  }

  const id = itemId.replace('app:', '')
  return appLinksByTab[itabStore.activeTab]?.find((link) => link.id === id) ?? null
}

const widgetRegistry: Record<string, any> = {
  'component:notes': NoteWidget,
}

function getWidgetComponent(itemId: string) {
  if (itemId.startsWith('component:')) {
    return widgetRegistry[itemId] || null
  }
  return AppIconTile
}

function getWidgetProps(item: Layout[number]) {
  if (String(item.i).startsWith('component:')) {
    return {}
  }
  return {
    link: getAppLink(String(item.i))
  }
}

const layoutSizeMap: Record<LayoutSize, Pick<Layout[number], 'w' | 'h'>> = {
  '1x1': { w: 1, h: 1 },
  '1x2': { w: 2, h: 1 },
  '2x1': { w: 1, h: 2 },
  '2x2': { w: 2, h: 2 },
  '2x4': { w: 4, h: 2 },
}

function getLayoutSize(item: Layout[number]) {
  return (
    (Object.keys(layoutSizeMap) as LayoutSize[]).find((option) => {
      const size = layoutSizeMap[option]
      return size.w === item.w && size.h === item.h
    }) ?? '1x1'
  )
}

const activeLayoutSize = computed(() => {
  const item = currentLayout.value.find((layoutItem) => layoutItem.i === contextMenu.value?.itemId)
  return item ? getLayoutSize(item) : '1x1'
})

const editingLink = ref<any>(null)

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
    editingLink.value = link
    isAddModalOpen.value = true
  }
  closeLayoutMenu()
}

function handleDeleteItem(itemId?: string) {
  const targetId = itemId || contextMenu.value?.itemId
  if (!targetId) return
  itabStore.removeItem(itabStore.activeTab, targetId)
  closeLayoutMenu()
}

function handleUpdateLink(payload: { id: string; label: string; url: string; iconText?: string; symbol?: string; imageBgColor?: string }) {
  itabStore.updateLinkInTab(itabStore.activeTab, payload.id, payload)
  isAddModalOpen.value = false
  editingLink.value = null
}

function handleCloseModal() {
  isAddModalOpen.value = false
  editingLink.value = null
}

function handleStageClick(event: MouseEvent) {
  if (!itabStore.isEditingHomepage) return
  // Find if clicked inside a grid item
  const clickedGridItem = (event.target as HTMLElement).closest('.office-grid-item')
  if (!clickedGridItem) {
    itabStore.isEditingHomepage = false
  }
}

function handleGlobalKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    if (itabStore.isEditingHomepage) {
      itabStore.isEditingHomepage = false
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleGlobalKeydown)
})

// Mouse Wheel switching tabs logic
let lastScrollTime = 0
const scrollCooldown = 900 // Cooldown in ms between tab switches
let accumulatedDelta = 0
const SWITCH_THRESHOLD = 180 // Scroll threshold (resistance) to switch tabs

function handleTabStageWheel(event: WheelEvent) {
  const stage = event.currentTarget as HTMLElement | null
  if (!stage) {
    return
  }

  const now = Date.now()
  const scrollingDown = event.deltaY > 0
  const scrollingUp = event.deltaY < 0

  const canScroll = stage.scrollHeight > stage.clientHeight + 1
  const atTop = stage.scrollTop <= 0
  const atBottom = stage.scrollTop + stage.clientHeight >= stage.scrollHeight - 1

  let borderReached = false
  let direction: 1 | -1 = 1

  if (!canScroll) {
    borderReached = true
    direction = scrollingDown ? 1 : -1
  } else if (scrollingDown && atBottom) {
    borderReached = true
    direction = 1
  } else if (scrollingUp && atTop) {
    borderReached = true
    direction = -1
  }

  if (borderReached) {
    event.preventDefault()

    // If cooldown is active, reset accumulator and do nothing
    if (now - lastScrollTime < scrollCooldown) {
      accumulatedDelta = 0
      return
    }

    // Accumulate scroll delta
    accumulatedDelta += event.deltaY

    // Reset if scroll direction changes
    if ((direction === 1 && accumulatedDelta < 0) || (direction === -1 && accumulatedDelta > 0)) {
      accumulatedDelta = event.deltaY
    }

    // Check if threshold is met
    if (Math.abs(accumulatedDelta) >= SWITCH_THRESHOLD) {
      accumulatedDelta = 0
      lastScrollTime = now
      selectAdjacentTab(direction)
    }
  } else {
    // Normal scrolling reset accumulator
    accumulatedDelta = 0
    if (canScroll && !(atTop && scrollingUp) && !(atBottom && scrollingDown)) {
      event.preventDefault()
      stage.scrollTop += event.deltaY
    }
  }
}
</script>

<template>
  <div class="itab-page grid h-dvh w-screen overflow-hidden text-white">
    <SidebarRail :active-tab="itabStore.activeTab" :items="navItems" @select-tab="selectTab" />

    <main class="main-canvas relative grid min-h-0 overflow-hidden">
      <StatusButton />
      <ClockSearch :clock-label="clockLabel" :date-label="dateLabel" />

      <!-- Tab Change Banner -->
      <Transition name="banner-fade">
        <div v-if="showTabBanner" class="tab-change-banner">
          <span class="material-symbols-outlined banner-icon">{{ bannerTabIcon }}</span>
          <span class="banner-text">{{ bannerTabName }}</span>
        </div>
      </Transition>

      <section ref="tabStageRef" class="tab-stage" aria-live="polite" @wheel="handleTabStageWheel" @click="handleStageClick">
        <Transition name="tab-slide" mode="out-in">
          <GridLayout
            :key="itabStore.activeTab"
            v-model:layout="currentLayout"
            class="office-layout"
            :col-num="colNum"
            :row-height="officeGridRowHeight"
            :margin="[officeGridGap, officeGridGap]"
            :style="{ '--grid-row-gap': `${officeGridGap}px`, '--col-num': colNum }"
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
              drag-ignore-from="input, .layout-context-menu, .add-hover-menu, .add-menu-item, .delete-btn-overlay"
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
                :layout-size="getLayoutSize(item)"
                v-bind="getWidgetProps(item)"
                @add-url="isAddModalOpen = true"
                @add-component="isAddModalOpen = true"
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

        <!-- Edit Homepage Finish Button Bar -->
        <Transition name="banner-fade">
          <div v-if="itabStore.isEditingHomepage" class="edit-homepage-bar" @pointerdown.stop @mousedown.stop>
            <span class="edit-bar-text">主页编辑中</span>
            <button class="edit-finish-btn" type="button" @click="itabStore.isEditingHomepage = false">
              <span class="material-symbols-outlined">done</span>
              <span>完成</span>
            </button>
          </div>
        </Transition>
      </section>

      <footer class="footer-quote">
        <p>「 努力的意义从来不在于它一定要带来什么结果，而在于那个主动自发地发挥与实践潜能的过程。 」</p>
      </footer>
    </main>

    <!-- Glassmorphic Add/Edit Website/Widget Modal -->
    <AddIconModal
      :is-open="isAddModalOpen"
      :active-tab-name="activeTabChineseName"
      :editing-link="editingLink"
      @close="handleCloseModal"
      @add-link="handleAddLink"
      @update-link="handleUpdateLink"
    />
  </div>
</template>

<style scoped>
.itab-page {
  grid-template-columns: var(--app-sidebar-width) minmax(0, 1fr);
  background:
    radial-gradient(circle at 86% 18%, rgba(253, 224, 71, 0.92) 0, transparent 34%),
    radial-gradient(circle at 9% 10%, rgba(134, 239, 172, 0.82) 0, transparent 34%),
    radial-gradient(circle at 47% 80%, rgba(13, 148, 136, 0.9) 0, transparent 57%),
    linear-gradient(135deg, #10213d 0%, #102b33 45%, #101827 100%);
  font-family:
    'Hanken Grotesk',
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
}

.main-canvas {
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

.edit-homepage-bar {
  position: fixed;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 10px 20px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(18, 18, 18, 0.76);
  backdrop-filter: blur(30px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 20px 50px rgba(0, 0, 0, 0.45);
}

.edit-bar-text {
  font-size: 13.5px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.7);
}

.edit-finish-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 16px;
  border-radius: 999px;
  background: #3b82f6;
  border: 0;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 150ms;
}

.edit-finish-btn:hover {
  background: #2563eb;
}

.edit-finish-btn .material-symbols-outlined {
  font-size: 16px !important;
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
