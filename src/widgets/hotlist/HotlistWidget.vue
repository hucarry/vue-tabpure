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

<style scoped src="./HotlistWidget.css"></style>
