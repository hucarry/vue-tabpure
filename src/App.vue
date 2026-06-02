<script setup lang="ts">
import AppIconTile from './components/itab/AppIconTile.vue'
import ClockSearch from './components/itab/ClockSearch.vue'
import NoteWidget from './components/itab/NoteWidget.vue'
import SidebarRail from './components/itab/SidebarRail.vue'
import StatusButton from './components/itab/StatusButton.vue'
import TabPlaceholder from './components/itab/TabPlaceholder.vue'
import { useClock } from './composables/useClock'
import { appLinks, navItems, placeholders } from './data/itab'
import { GridItem, GridLayout, type Layout } from 'grid-layout-plus'
import type { AppLink } from './types/itab'
import type { TabId } from './types/itab'
import { computed, onMounted, onUnmounted, shallowRef } from 'vue'

type LayoutSize = '1x1' | '1x2' | '2x1' | '2x2' | '2x4'

interface LayoutContextMenu {
  itemId: string
  x: number
  y: number
}

const layoutOptions: LayoutSize[] = ['1x1', '1x2', '2x1', '2x2', '2x4']
const layoutSizeMap: Record<LayoutSize, Pick<Layout[number], 'w' | 'h'>> = {
  '1x1': { w: 1, h: 1 },
  '1x2': { w: 1, h: 2 },
  '2x1': { w: 2, h: 1 },
  '2x2': { w: 2, h: 2 },
  '2x4': { w: 2, h: 4 },
}

const activeTab = shallowRef<TabId>('office')
const { clockLabel, dateLabel } = useClock()
const officeLayout = shallowRef<Layout>([
  { i: 'component:notes', x: 0, y: 0, w: 3, h: 3, minW: 2, minH: 2 },
  ...appLinks.map((link, index) => ({
    i: `app:${link.id}`,
    x: 3 + (index % 9),
    y: Math.floor(index / 9),
    w: 1,
    h: 1,
    minW: 1,
    minH: 1,
  })),
])
const contextMenu = shallowRef<LayoutContextMenu | null>(null)
const appLinkById = computed<Record<string, AppLink>>(() =>
  Object.fromEntries(appLinks.map((link) => [link.id, link])),
)
const activeLayoutSize = computed(() => {
  const item = officeLayout.value.find((layoutItem) => layoutItem.i === contextMenu.value?.itemId)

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

function getAppLink(itemId: string) {
  if (!itemId.startsWith('app:')) {
    return null
  }

  return appLinkById.value[itemId.replace('app:', '')] ?? null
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

  officeLayout.value = officeLayout.value.map((item) =>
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

onMounted(() => {
  window.addEventListener('click', closeLayoutMenu)
  window.addEventListener('resize', closeLayoutMenu)
  window.addEventListener('keydown', closeLayoutMenuOnEscape)
})

onUnmounted(() => {
  window.removeEventListener('click', closeLayoutMenu)
  window.removeEventListener('resize', closeLayoutMenu)
  window.removeEventListener('keydown', closeLayoutMenuOnEscape)
})
</script>

<template>
  <div class="itab-page">
    <SidebarRail :active-tab="activeTab" :items="navItems" @select-tab="selectTab" />
    <StatusButton />

    <main class="main-canvas">
      <ClockSearch :clock-label="clockLabel" :date-label="dateLabel" />

      <section class="tab-stage" aria-live="polite">
        <GridLayout
          v-show="activeTab === 'office'"
          v-model:layout="officeLayout"
          class="office-layout"
          :col-num="12"
          :row-height="88"
          :margin="[32, 32]"
          :is-bounded="true"
          :is-draggable="true"
          :is-resizable="false"
          :vertical-compact="true"
          :use-css-transforms="true"
        >
          <GridItem
            v-for="item in officeLayout"
            :key="item.i"
            class="office-grid-item"
            v-bind="item"
            drag-ignore-from="input, .layout-context-menu"
            @contextmenu.prevent.stop="openLayoutMenu($event, String(item.i))"
          >
            <NoteWidget v-if="item.i === 'component:notes'" class="grid-content" />
            <AppIconTile
              v-else-if="getAppLink(String(item.i))"
              class="grid-content"
              :layout-size="getLayoutSize(item)"
              :link="getAppLink(String(item.i))!"
            />
          </GridItem>
        </GridLayout>

        <div
          v-if="contextMenu"
          class="layout-context-menu"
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

        <TabPlaceholder
          v-for="placeholder in placeholders"
          v-show="activeTab === placeholder.id"
          :key="placeholder.id"
          :icon="placeholder.icon"
          :title="placeholder.title"
          :description="placeholder.description"
        />
      </section>

      <footer class="footer-quote">
        <p>「 努力的意义从来不在于它一定要带来什么结果，而在于那个主动自发地发挥与实践潜能的过程。 」</p>
      </footer>
    </main>
  </div>
</template>

<style scoped>
.itab-page {
  min-height: 100vh;
  width: 100vw;
  overflow: hidden;
  color: #fff;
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
  position: relative;
  display: flex;
  min-height: 100vh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 56px 56px 88px 120px;
}

.tab-stage {
  position: relative;
  width: min(1440px, calc(100vw - 128px));
  min-height: 420px;
}

.office-layout {
  min-height: 480px;
  container-type: inline-size;
}

.office-grid-item {
  display: flex;
  overflow: visible;
  border-radius: 24px;
  transition: box-shadow 200ms ease;
}

.office-grid-item:hover {
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.16);
}

.office-grid-item :deep(.grid-content) {
  width: 100%;
  height: 100%;
}

.layout-context-menu {
  position: fixed;
  z-index: 100;
  width: 190px;
  border-radius: 18px;
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  background: rgba(20, 31, 27, 0.92);
  backdrop-filter: blur(28px) saturate(150%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 18px 46px rgba(0, 0, 0, 0.28);
}

.context-menu-title {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 10px;
  padding: 0 2px;
  color: rgba(255, 255, 255, 0.92);
  font-size: 18px;
  font-weight: 800;
  line-height: 24px;
}

.context-menu-title .material-symbols-outlined {
  font-size: 20px;
  font-variation-settings: 'FILL' 0, 'wght' 350, 'GRAD' 0, 'opsz' 24;
}

.layout-size-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.layout-size-button {
  min-width: 52px;
  height: 31px;
  padding: 0 13px;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  color: rgba(255, 255, 255, 0.86);
  cursor: pointer;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 0;
  line-height: 31px;
  transition:
    background 180ms ease,
    color 180ms ease,
    transform 180ms ease;
}

.layout-size-button:hover,
.layout-size-button-active {
  background: rgba(255, 255, 255, 0.28);
  color: #fff;
  transform: translateY(-1px);
}

.footer-quote {
  position: absolute;
  right: 40px;
  bottom: 36px;
  left: 104px;
  display: flex;
  justify-content: center;
  pointer-events: none;
}

.footer-quote p {
  margin: 0;
  max-width: 760px;
  border-radius: 999px;
  padding: 10px 26px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  backdrop-filter: blur(28px);
  color: rgba(255, 255, 255, 0.68);
  font-size: 13px;
  font-style: italic;
  font-weight: 300;
  line-height: 20px;
}

@media (max-width: 1120px) {
  .main-canvas {
    justify-content: flex-start;
    overflow-y: auto;
    padding-top: 72px;
  }

  .tab-stage {
    width: min(940px, calc(100vw - 120px));
  }

  .footer-quote {
    position: static;
    margin-top: 32px;
    padding-left: 64px;
  }
}

@media (max-width: 720px) {
  .main-canvas {
    padding: 72px 18px 48px 88px;
  }

  .tab-stage {
    width: calc(100vw - 106px);
    min-height: 360px;
  }

  .footer-quote {
    padding-left: 0;
  }
}

@media (max-height: 820px) and (min-width: 900px) {
  .main-canvas {
    padding-top: 40px;
    padding-bottom: 44px;
  }

  .tab-stage {
    min-height: 340px;
  }

  .footer-quote {
    bottom: 14px;
  }

  .footer-quote p {
    padding-block: 7px;
  }
}
</style>
