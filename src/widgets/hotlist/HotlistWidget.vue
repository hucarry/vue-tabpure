<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useHotlistEngine } from './composables/useHotlistEngine'
import type { HotItem } from './types'
import HotlistDrawer from './components/HotlistDrawer.vue'
import { safeOpenUrl } from '../../utils/url'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '热搜榜单'

const {
  currentSource,
  sources,
  activeItems,
  selectedIndex,
  searchQuery,
  isRefreshing,
  tickerIndex,
  currentSourceConfig,
  filteredItems,
  currentSelectedProduct,
  chartPath,
  handleRefresh,
  cycleSource,
  handleSelectSource,
} = useHotlistEngine()

const showPopupModal = ref(false)
const popupItem = ref<HotItem | null>(null)

function handleItemClick(index: number, url?: string) {
  selectedIndex.value = index
  if (props.layoutSize !== '2x4' && url) {
    safeOpenUrl(url, '_blank')
  }
}

function handleOpenPopup(item: HotItem) {
  popupItem.value = item
  showPopupModal.value = true
}

function handleSearch(item: HotItem) {
  if (!item.url) return
  safeOpenUrl(item.url, '_blank')
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title">
    <article class="hotlist-widget" :class="[`hotlist-widget-${layoutSize}`]">
      <WidgetLayout :layout-size="layoutSize">
        <!-- Layout 1x1: Mini square -->
        <template #1x1>
          <div
            class="tile-1x1"
            role="button"
            tabindex="0"
            aria-label="切换热榜来源"
            @click="cycleSource"
            @keydown.enter.prevent="cycleSource"
            @keydown.space.prevent="cycleSource"
          >
            <div class="mini-header" :style="{ color: currentSourceConfig.color }">
              <span class="mini-icon">{{ currentSourceConfig.icon }}</span>
              <span class="mini-brand">{{ currentSourceConfig.name.slice(0, 2) }}</span>
            </div>
            <div class="mini-body">
              <span class="mini-badge" :style="{ backgroundColor: currentSourceConfig.color }"
                >1</span
              >
              <div class="mini-title-wrap">
                <p class="mini-title" :title="activeItems[0]?.title">
                  {{ activeItems[0]?.title }}
                </p>
              </div>
            </div>
          </div>
        </template>

        <!-- Layout 1x2: Horizontal banner -->
        <template #1x2>
          <div class="tile-1x2">
            <div class="source-strip">
              <button
                v-for="s in sources"
                :key="s.id"
                class="strip-tab"
                :class="{ active: currentSource === s.id }"
                :style="{ color: currentSource === s.id ? s.color : '' }"
                type="button"
                @click="handleSelectSource(s.id)"
              >
                {{ s.name.slice(0, 2) }}
              </button>
            </div>
            <div
              class="ticker-content"
              role="button"
              tabindex="0"
              @click="handleItemClick(tickerIndex, activeItems[tickerIndex]?.url)"
              @keydown.enter.prevent="handleItemClick(tickerIndex, activeItems[tickerIndex]?.url)"
              @keydown.space.prevent="handleItemClick(tickerIndex, activeItems[tickerIndex]?.url)"
            >
              <span class="rank-num text-orange-500 font-bold">#{{ tickerIndex + 1 }}</span>
              <Transition name="slide-up" mode="out-in">
                <span :key="tickerIndex" class="ticker-text">
                  {{ activeItems[tickerIndex]?.title }}
                </span>
              </Transition>
              <span class="ticker-badge" :class="activeItems[tickerIndex]?.trend">
                {{ activeItems[tickerIndex]?.score }}
              </span>
            </div>
          </div>
        </template>

        <!-- Layout 2x1: Vertical narrow -->
        <template #2x1>
          <div class="tile-2x1">
            <div class="tile-header">
              <span class="title-text">今日热榜</span>
              <div class="mini-tabs">
                <button
                  v-for="s in sources"
                  :key="s.id"
                  class="mini-tab-dot"
                  :class="{ active: currentSource === s.id }"
                  :style="{ backgroundColor: s.color }"
                  :title="s.name"
                  type="button"
                  :aria-label="`切换到${s.name}`"
                  @click="handleSelectSource(s.id)"
                ></button>
              </div>
            </div>
            <div class="items-list scrollable-container">
              <div
                v-for="(item, index) in activeItems.slice(0, 5)"
                :key="item.id"
                class="simple-item"
                role="button"
                tabindex="0"
                @click="handleItemClick(index, item.url)"
                @keydown.enter.prevent="handleItemClick(index, item.url)"
                @keydown.space.prevent="handleItemClick(index, item.url)"
              >
                <span class="item-rank" :class="`rank-${index + 1}`">{{ index + 1 }}</span>
                <span class="item-title-text">{{ item.title }}</span>
              </div>
            </div>
          </div>
        </template>

        <!-- Layout 2x2: Standard Widget -->
        <template #2x2>
          <div class="tile-2x2">
            <div class="tile-header flex-header">
              <div class="tabs-container">
                <button
                  v-for="s in sources"
                  :key="s.id"
                  class="tab-btn"
                  :class="{ active: currentSource === s.id }"
                  :style="currentSource === s.id ? { borderColor: s.color, color: s.color } : {}"
                  type="button"
                  @click="handleSelectSource(s.id)"
                >
                  {{ s.name.slice(0, 2) }}
                </button>
              </div>
              <button
                class="action-icon-btn"
                :class="{ rotating: isRefreshing }"
                type="button"
                title="刷新数据"
                @click="handleRefresh"
              >
                <span class="material-symbols-outlined">sync</span>
              </button>
            </div>

            <div class="scroll-list scrollable-container">
              <div
                v-for="(item, index) in activeItems"
                :key="item.id"
                class="feed-item"
                role="button"
                tabindex="0"
                @click="handleOpenPopup(item)"
                @keydown.enter.prevent="handleOpenPopup(item)"
                @keydown.space.prevent="handleOpenPopup(item)"
              >
                <div class="item-left">
                  <span class="item-rank-badge" :class="`rank-${index + 1}`">{{ index + 1 }}</span>
                  <span class="item-headline">{{ item.title }}</span>
                </div>
                <div class="item-right">
                  <span class="item-score-text">{{ item.score }}</span>
                  <span class="trend-indicator-dot" :class="item.trend"></span>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- Layout 2x4: Large interactive panel -->
        <template #2x4>
          <div class="tile-2x4">
            <div class="split-left-panel">
              <div class="left-panel-header">
                <div class="tabs-row">
                  <button
                    v-for="s in sources"
                    :key="s.id"
                    class="tab-btn-pill"
                    :class="{ active: currentSource === s.id }"
                    :style="
                      currentSource === s.id
                        ? {
                            backgroundColor: s.color,
                            boxShadow: `0 4px 12px ${s.color}44`,
                          }
                        : {}
                    "
                    type="button"
                    @click="handleSelectSource(s.id)"
                  >
                    {{ s.name }}
                  </button>
                </div>
                <div class="search-row">
                  <div class="search-input-wrapper">
                    <span class="material-symbols-outlined search-lens">search</span>
                    <input
                      v-model="searchQuery"
                      type="text"
                      placeholder="搜索榜单关键字..."
                      class="search-bar-input"
                    />
                    <button
                      v-if="searchQuery"
                      class="material-symbols-outlined clear-btn"
                      type="button"
                      aria-label="清空搜索"
                      @click="searchQuery = ''"
                    >
                      close
                    </button>
                  </div>
                  <button
                    class="action-icon-btn outline"
                    :class="{ rotating: isRefreshing }"
                    type="button"
                    @click="handleRefresh"
                  >
                    <span class="material-symbols-outlined">sync</span>
                  </button>
                </div>
              </div>

              <div class="scroll-list-2x4 scrollable-container">
                <div
                  v-for="(item, index) in filteredItems"
                  :key="item.id"
                  class="feed-item-2x4"
                  :class="{ selected: selectedIndex === index }"
                  role="button"
                  tabindex="0"
                  @click="handleItemClick(index)"
                  @keydown.enter.prevent="handleItemClick(index)"
                  @keydown.space.prevent="handleItemClick(index)"
                >
                  <div class="left-col">
                    <span class="item-rank-badge" :class="`rank-${item.rank}`">{{
                      item.rank
                    }}</span>
                    <span class="item-headline">{{ item.title }}</span>
                  </div>
                  <div class="right-col">
                    <span v-if="item.category" class="cat-badge">{{ item.category }}</span>
                    <span class="trend-icon" :class="item.trend">
                      <template v-if="item.trend === 'up'">▲</template>
                      <template v-else-if="item.trend === 'down'">▼</template>
                      <template v-else-if="item.trend === 'new'">NEW</template>
                      <template v-else-if="item.trend === 'hot'">HOT</template>
                      <template v-else>-</template>
                    </span>
                  </div>
                </div>
                <div v-if="filteredItems.length === 0" class="empty-state">暂无搜索结果</div>
              </div>
            </div>

            <!-- Right detail side of 2x4 layout -->
            <div class="split-right-panel" :style="{ '--brand-color': currentSourceConfig.color }">
              <div class="detail-header-card">
                <span
                  class="source-tag"
                  :style="{
                    backgroundColor: currentSourceConfig.bgColor,
                    color: currentSourceConfig.color,
                  }"
                >
                  {{ currentSourceConfig.name }}
                </span>
                <h3 class="detail-title">
                  {{ currentSelectedProduct.title }}
                </h3>
                <div class="detail-meta">
                  <span class="meta-item">
                    <span class="material-symbols-outlined">analytics</span>
                    热度指数: <strong>{{ currentSelectedProduct.score }}</strong>
                  </span>
                  <span v-if="currentSelectedProduct.category" class="meta-item">
                    <span class="material-symbols-outlined">folder</span>
                    分类: {{ currentSelectedProduct.category }}
                  </span>
                </div>
              </div>

              <div class="detail-body-card scrollable-container">
                <h4 class="section-title">今日速递</h4>
                <p class="detail-desc">
                  {{
                    currentSelectedProduct.desc ||
                    '该热搜话题目前暂无详细说明。点击下方搜索引擎可快速浏览该话题的实时进展与全网网民评论。'
                  }}
                </p>

                <h4 class="section-title chart-title">
                  热度指数变动趋势
                  <span class="trend-pill" :class="currentSelectedProduct.trend">
                    {{ currentSelectedProduct.trend.toUpperCase() }}
                  </span>
                </h4>
                <div class="trend-chart-box">
                  <svg viewBox="0 0 300 100" class="sparkline-svg">
                    <defs>
                      <linearGradient id="gradient-chart" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="0%"
                          :stop-color="currentSourceConfig.color"
                          stop-opacity="0.3"
                        />
                        <stop
                          offset="100%"
                          :stop-color="currentSourceConfig.color"
                          stop-opacity="0"
                        />
                      </linearGradient>
                    </defs>
                    <path
                      :d="chartPath"
                      fill="none"
                      :stroke="currentSourceConfig.color"
                      stroke-width="2.5"
                      stroke-linecap="round"
                    />
                    <path :d="`${chartPath} L 290 100 L 10 100 Z`" fill="url(#gradient-chart)" />
                  </svg>
                  <div class="chart-timeline">
                    <span>08:00</span>
                    <span>12:00</span>
                    <span>16:00</span>
                    <span>20:00</span>
                  </div>
                </div>
              </div>

              <div class="detail-footer">
                <button
                  class="action-search-btn"
                  :style="{ backgroundColor: currentSourceConfig.color }"
                  type="button"
                  :disabled="currentSelectedProduct.id === 'empty'"
                  @click="handleSearch(currentSelectedProduct)"
                >
                  <span class="material-symbols-outlined">open_in_new</span>
                  <span>查看原网页</span>
                </button>
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- Detail popup modal for standard 2x2 layout -->
    <HotlistDrawer
      v-model:show="showPopupModal"
      :item="popupItem"
      :source-config="currentSourceConfig"
      @open-url="handleSearch"
    />
  </WidgetShell>
</template>

<style scoped>
.hotlist-widget {
  width: 100%;
  height: 100%;
  background: rgba(20, 24, 33, 0.45);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  color: #ffffff;
  overflow: hidden;
  box-sizing: border-box;
  user-select: none;
  display: flex;
  flex-direction: column;
}

.scrollable-container {
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.15) transparent;
}
.scrollable-container::-webkit-scrollbar {
  width: 3px;
}
.scrollable-container::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.15);
  border-radius: 99px;
}

/* 1x1 styles */
.tile-1x1 {
  display: flex;
  flex-direction: column;
  height: 100%;
  justify-content: space-between;
  padding: 10px;
  cursor: pointer;
}
.mini-header {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 700;
}
.mini-body {
  display: flex;
  align-items: flex-start;
  gap: 6px;
}
.mini-badge {
  font-size: 10px;
  font-weight: 800;
  color: #fff;
  border-radius: 4px;
  padding: 0 4px;
}
.mini-title-wrap {
  flex: 1;
}
.mini-title {
  margin: 0;
  font-size: 10px;
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  opacity: 0.9;
}

/* 1x2 styles */
.tile-1x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
  justify-content: space-between;
  padding: 8px 12px;
}
.source-strip {
  display: flex;
  gap: 8px;
}
.strip-tab {
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
}
.strip-tab.active {
  font-weight: 800;
}
.ticker-content {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  overflow: hidden;
}

.ticker-content:focus-visible,
.simple-item:focus-visible,
.feed-item:focus-visible,
.feed-item-2x4:focus-visible,
.tile-1x1[role='button']:focus-visible {
  border-radius: 8px;
}
.ticker-text {
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}
.ticker-badge {
  font-size: 9px;
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
}

/* 2x1 styles */
.tile-2x1 {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 10px;
}
.tile-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.title-text {
  font-size: 12px;
  font-weight: 700;
  opacity: 0.8;
}
.mini-tabs {
  display: flex;
  gap: 4px;
}
.mini-tab-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  opacity: 0.3;
  cursor: pointer;
  padding: 0;
  border: 0;
}
.mini-tab-dot.active {
  opacity: 1;
  transform: scale(1.2);
}
.items-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.simple-item {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}
.simple-item:hover .item-title-text {
  color: #38bdf8;
}
.item-rank {
  font-size: 10px;
  font-weight: 700;
  width: 14px;
  color: rgba(255, 255, 255, 0.5);
}
.item-rank.rank-1 {
  color: #f97316;
}
.item-rank.rank-2 {
  color: #fb923c;
}
.item-rank.rank-3 {
  color: #facc15;
}
.item-title-text {
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 2x2 styles */
.tile-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 10px;
}
.flex-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.tabs-container {
  display: flex;
  gap: 4px;
}
.tab-btn {
  background: transparent;
  border: 1px solid transparent;
  color: rgba(255, 255, 255, 0.6);
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.tab-btn.active {
  background: rgba(255, 255, 255, 0.08);
}
.action-icon-btn {
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 2px;
}
.action-icon-btn:hover {
  color: #fff;
}
.rotating .material-symbols-outlined {
  animation: spin 0.8s linear infinite;
}
.scroll-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
}
.feed-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 6px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
}
.feed-item:hover {
  background: rgba(255, 255, 255, 0.06);
}
.item-left {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow: hidden;
  flex: 1;
}
.item-rank-badge {
  font-size: 10px;
  font-weight: 700;
  width: 14px;
  color: rgba(255, 255, 255, 0.5);
}
.item-rank-badge.rank-1 {
  color: #f97316;
}
.item-rank-badge.rank-2 {
  color: #fb923c;
}
.item-rank-badge.rank-3 {
  color: #facc15;
}
.item-headline {
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.item-right {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 9px;
  opacity: 0.6;
}
.trend-indicator-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
}
.trend-indicator-dot.hot,
.trend-indicator-dot.up {
  background: #ef4444;
}
.trend-indicator-dot.new {
  background: #3b82f6;
}
.trend-indicator-dot.down {
  background: #10b981;
}

/* 2x4 styles */
.tile-2x4 {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  height: 100%;
  gap: 12px;
  padding: 10px;
}
.split-left-panel {
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding-right: 10px;
}
.left-panel-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 8px;
}
.tabs-row {
  display: flex;
  gap: 6px;
}
.tab-btn-pill {
  background: rgba(255, 255, 255, 0.08);
  border: 0;
  color: #fff;
  border-radius: 99px;
  padding: 4px 10px;
  font-size: 10px;
  font-weight: 700;
  cursor: pointer;
}
.search-row {
  display: flex;
  gap: 6px;
}
.search-input-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 2px 6px;
}
.search-lens {
  font-size: 14px !important;
  opacity: 0.5;
}
.search-bar-input {
  background: transparent;
  border: 0;
  outline: 0;
  color: #fff;
  font-size: 10px;
  flex: 1;
  margin-left: 4px;
}
.clear-btn {
  font-size: 12px !important;
  cursor: pointer;
  opacity: 0.5;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
}
.scroll-list-2x4 {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.feed-item-2x4 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  border-radius: 6px;
  cursor: pointer;
}
.feed-item-2x4:hover {
  background: rgba(255, 255, 255, 0.05);
}
.feed-item-2x4.selected {
  background: rgba(255, 255, 255, 0.12);
}
.left-col {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow: hidden;
  flex: 1;
}
.right-col {
  display: flex;
  align-items: center;
  gap: 4px;
}
.cat-badge {
  font-size: 8px;
  background: rgba(255, 255, 255, 0.08);
  padding: 1px 4px;
  border-radius: 4px;
  opacity: 0.7;
}
.trend-icon {
  font-size: 9px;
  font-weight: 800;
}
.trend-icon.hot,
.trend-icon.up {
  color: #f87171;
}
.trend-icon.new {
  color: #60a5fa;
}
.trend-icon.down {
  color: #34d399;
}
.empty-state {
  font-size: 10px;
  opacity: 0.5;
  text-align: center;
  padding: 20px;
}

.split-right-panel {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.detail-header-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.source-tag {
  font-size: 9px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  align-self: flex-start;
}
.detail-title {
  margin: 2px 0;
  font-size: 13px;
  line-height: 1.3;
  font-weight: 700;
}
.detail-meta {
  display: flex;
  gap: 8px;
  font-size: 9px;
  opacity: 0.7;
}
.meta-item {
  display: flex;
  align-items: center;
  gap: 2px;
}
.meta-item .material-symbols-outlined {
  font-size: 12px;
}
.detail-body-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 6px 0;
}
.section-title {
  margin: 0;
  font-size: 10px;
  opacity: 0.5;
}
.detail-desc {
  margin: 0;
  font-size: 10px;
  line-height: 1.4;
  opacity: 0.8;
}
.trend-chart-box {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  padding: 4px;
}
.sparkline-svg {
  width: 100%;
  height: 40px;
}
.chart-timeline {
  display: flex;
  justify-content: space-between;
  font-size: 8px;
  opacity: 0.4;
}
.detail-footer {
  margin-top: 4px;
}
.action-search-btn {
  width: 100%;
  border: 0;
  color: #fff;
  border-radius: 6px;
  padding: 6px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
.action-search-btn .material-symbols-outlined {
  font-size: 14px;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
