<script setup lang="ts">
import AppIconTile from './components/itab/AppIconTile.vue'
import ClockSearch from './components/itab/ClockSearch.vue'
import NoteWidget from './components/itab/NoteWidget.vue'
import SidebarRail from './components/itab/SidebarRail.vue'
import StatusButton from './components/itab/StatusButton.vue'
import { useClock } from './composables/useClock'
import { appLinksByTab, navItems } from './data/itab'
import { GridItem, GridLayout, type Layout } from 'grid-layout-plus'
import type { AppLink, LayoutSize, TabId } from './types/itab'
import { computed, onMounted, onUnmounted, shallowRef, watch } from 'vue'

interface LayoutContextMenu {
  itemId: string
  x: number
  y: number
}

const layoutOptions: LayoutSize[] = ['1x1', '1x2', '2x1', '2x2', '2x4']
const officeGridRowHeight = 88

const colNum = shallowRef(12)
const tabStageRef = shallowRef<HTMLElement | null>(null)

function updateColNum() {
  const width = window.innerWidth
  if (width >= 1340) {
    colNum.value = 12
  } else if (width >= 1080) {
    colNum.value = 8
  } else if (width >= 820) {
    colNum.value = 6
  } else if (width >= 560) {
    colNum.value = 4
  } else {
    colNum.value = 3
  }
}

const officeGridGap = computed(() => {
  if (colNum.value >= 12) return 32
  if (colNum.value >= 8) return 24
  if (colNum.value >= 6) return 16
  return 12
})

const layoutSizeMap: Record<LayoutSize, Pick<Layout[number], 'w' | 'h'>> = {
  '1x1': { w: 1, h: 1 },
  '1x2': { w: 1, h: 2 },
  '2x1': { w: 2, h: 1 },
  '2x2': { w: 2, h: 2 },
  '2x4': { w: 2, h: 4 },
}

const activeTab = shallowRef<TabId>('office')
const { clockLabel, dateLabel } = useClock()
const tabOrder = navItems.map((item) => item.id)

function generateLayout(links: AppLink[], cols: number, hasNotes: boolean, existingLayout?: Layout): Layout {
  const layoutItems: Layout = []
  const occupied = new Set<string>()

  function getItemSize(id: string, defaultW: number, defaultH: number) {
    const existing = existingLayout?.find((item) => item.i === id)
    if (existing) {
      return { w: existing.w, h: existing.h }
    }
    return { w: defaultW, h: defaultH }
  }

  if (hasNotes) {
    const { w, h } = getItemSize('component:notes', 2, 2)
    layoutItems.push({ i: 'component:notes', x: 0, y: 0, w, h, minW: 1, minH: 1 })
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        occupied.add(`${dx},${dy}`)
      }
    }
  }

  let currentX = 0
  let currentY = 0

  links.forEach((link) => {
    const itemId = `app:${link.id}`
    const { w, h } = getItemSize(itemId, 1, 1)

    let found = false
    while (!found) {
      let canPlace = true
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          const targetX = currentX + dx
          const targetY = currentY + dy
          if (targetX >= cols || occupied.has(`${targetX},${targetY}`)) {
            canPlace = false
            break
          }
        }
        if (!canPlace) break
      }

      if (canPlace) {
        found = true
      } else {
        currentX++
        if (currentX >= cols) {
          currentX = 0
          currentY++
        }
      }
    }

    layoutItems.push({
      i: itemId,
      x: currentX,
      y: currentY,
      w,
      h,
      minW: 1,
      minH: 1,
    })

    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        occupied.add(`${currentX + dx},${currentY + dy}`)
      }
    }

    currentX += w
    if (currentX >= cols) {
      currentX = 0
      currentY++
    }
  })

  return layoutItems
}

const layouts = shallowRef<Record<TabId, Layout>>({
  office: [],
  search: [],
  favorite: [],
  games: [],
  shopping: [],
  code: [],
  cloud: [],
  school: [],
})

watch(
  colNum,
  (newCols) => {
    layouts.value = Object.fromEntries(
      Object.entries(appLinksByTab).map(([tabId, links]) => {
        const existing = layouts.value ? layouts.value[tabId as TabId] : undefined
        return [tabId, generateLayout(links, newCols, tabId === 'office', existing)]
      })
    ) as Record<TabId, Layout>
  },
  { immediate: true }
)

const currentLayout = computed<Layout>({
  get() {
    return layouts.value[activeTab.value] ?? []
  },
  set(val) {
    layouts.value = {
      ...layouts.value,
      [activeTab.value]: val,
    }
  },
})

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

watch(activeTab, (newTab) => {
  triggerTabBanner(newTab)
  if (tabStageRef.value) {
    tabStageRef.value.scrollTop = 0
  }
})

const contextMenu = shallowRef<LayoutContextMenu | null>(null)

const activeLayoutSize = computed(() => {
  const item = currentLayout.value.find((layoutItem) => layoutItem.i === contextMenu.value?.itemId)

  return (
    layoutOptions.find((option) => {
      const size = layoutSizeMap[option]
      return size.w === item?.w && size.h === item?.h
    }) ?? '1x1'
  )
})

function selectTab(tabId: TabId) {
  activeTab.value = tabId
}

function selectAdjacentTab(direction: 1 | -1) {
  const currentIndex = tabOrder.indexOf(activeTab.value)
  if (currentIndex === -1) {
    return
  }

  const nextIndex = currentIndex + direction
  const nextTab = tabOrder[nextIndex]
  if (nextTab) {
    activeTab.value = nextTab
  }
}

function getAppLink(itemId: string) {
  if (!itemId.startsWith('app:')) {
    return null
  }

  const id = itemId.replace('app:', '')
  return appLinksByTab[activeTab.value]?.find((link) => link.id === id) ?? null
}

function getLayoutSize(item: Layout[number]) {
  return (
    layoutOptions.find((option) => {
      const size = layoutSizeMap[option]
      return size.w === item.w && size.h === item.h
    }) ?? '1x1'
  )
}

function openLayoutMenu(event: MouseEvent, itemId: string) {
  contextMenu.value = {
    itemId,
    x: event.clientX,
    y: event.clientY,
  }
}

function setLayoutSize(size: LayoutSize) {
  if (!contextMenu.value) {
    return
  }

  const targetId = contextMenu.value.itemId
  const targetSize = layoutSizeMap[size]

  currentLayout.value = currentLayout.value.map((item) =>
    item.i === targetId
      ? {
          ...item,
          ...targetSize,
        }
      : item,
  )
  contextMenu.value = null
}


function closeLayoutMenu() {
  contextMenu.value = null
}

function closeLayoutMenuOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeLayoutMenu()
  }
}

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

onMounted(() => {
  updateColNum()
  window.addEventListener('resize', updateColNum)
  window.addEventListener('click', closeLayoutMenu)
  window.addEventListener('resize', closeLayoutMenu)
  window.addEventListener('keydown', closeLayoutMenuOnEscape)
})

onUnmounted(() => {
  window.removeEventListener('resize', updateColNum)
  window.removeEventListener('click', closeLayoutMenu)
  window.removeEventListener('resize', closeLayoutMenu)
  window.removeEventListener('keydown', closeLayoutMenuOnEscape)
})
</script>

<template>
  <div class="itab-page grid h-dvh w-screen overflow-hidden text-white">
    <SidebarRail :active-tab="activeTab" :items="navItems" @select-tab="selectTab" />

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

      <section ref="tabStageRef" class="tab-stage" aria-live="polite" @wheel="handleTabStageWheel">
        <Transition name="tab-slide" mode="out-in">
          <GridLayout
            :key="activeTab"
            v-model:layout="currentLayout"
            class="office-layout"
            :col-num="colNum"
            :row-height="officeGridRowHeight"
            :margin="[officeGridGap, officeGridGap]"
            :style="{ '--grid-row-gap': `${officeGridGap}px` }"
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
              drag-ignore-from="input, .layout-context-menu"
              @contextmenu.prevent.stop="openLayoutMenu($event, String(item.i))"
            >
              <NoteWidget
                v-if="item.i === 'component:notes'"
                class="grid-content"
                :layout-size="getLayoutSize(item)"
              />
              <AppIconTile
                v-else-if="getAppLink(String(item.i))"
                class="grid-content"
                :layout-size="getLayoutSize(item)"
                :link="getAppLink(String(item.i))!"
              />
            </GridItem>
          </GridLayout>
        </Transition>

        <div
          v-if="contextMenu"
          class="itab-context-menu"
          :style="{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }"
          role="menu"
          @click.stop
          @contextmenu.prevent
        >
          <div class="context-menu-title">
            <span class="material-symbols-outlined">dashboard</span>
            <span>布局</span>
          </div>
          <div class="layout-size-list">
            <button
              v-for="option in layoutOptions"
              :key="option"
              class="layout-size-button"
              :class="{ 'layout-size-button-active': option === activeLayoutSize }"
              type="button"
              role="menuitem"
              @click="setLayoutSize(option)"
            >
              {{ option }}
            </button>
          </div>
        </div>
      </section>

      <footer class="footer-quote">
        <p>「 努力的意义从来不在于它一定要带来什么结果，而在于那个主动自发地发挥与实践潜能的过程。 」</p>
      </footer>
    </main>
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
    var(--main-top-row)
    var(--main-search-row)
    var(--main-content-row)
    var(--main-footer-row);
  justify-items: center;
  padding: var(--app-main-padding-top) var(--app-main-padding-x) var(--app-main-padding-bottom);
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
  padding-top: 24px;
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
  grid-row: 4;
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
}

.tab-slide-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.tab-slide-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}
</style>
