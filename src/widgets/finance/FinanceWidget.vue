<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useFinanceEngine, getSvgPath } from './composables/useFinanceEngine'
import FinanceModal from './components/FinanceModal.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '股市基金'
const showDetail = ref(false)

const engine = useFinanceEngine(props.widgetId)
const { watchlist, activeItem } = engine
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @dblclick="showDetail = true">
    <article class="finance-widget" :class="[`finance-widget-${layoutSize}`]">
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 Minimal Layout -->
        <template #1x1>
          <div
            v-if="activeItem"
            class="finance-tile-1x1"
            :class="activeItem.changePercent >= 0 ? 'up' : 'down'"
          >
            <span class="stock-name-1x1">{{ activeItem.name }}</span>
            <span class="stock-price-1x1">{{ activeItem.price }}</span>
            <span class="stock-pct-1x1"
              >{{ activeItem.changePercent >= 0 ? '+' : '' }}{{ activeItem.changePercent }}%</span
            >
          </div>
        </template>

        <!-- 1x2 Horizontal Layout -->
        <template #1x2>
          <div
            v-if="activeItem"
            class="finance-tile-1x2-single"
            :class="activeItem.changePercent >= 0 ? 'up' : 'down'"
          >
            <div class="stock-info-left">
              <span class="stock-name-1x2-single">{{ activeItem.name }}</span>
              <span class="stock-code-1x2-single">{{ activeItem.code }}</span>
            </div>
            <div class="stock-info-right">
              <span class="stock-price-1x2-single">{{ activeItem.price }}</span>
              <span class="stock-pct-1x2-single"
                >{{ activeItem.changePercent >= 0 ? '+' : '' }}{{ activeItem.changePercent }}%</span
              >
            </div>
          </div>
          <div v-else class="empty-1x2">暂无自选，请双击配置</div>
        </template>

        <!-- 2x1 Vertical Layout -->
        <template #2x1>
          <div class="finance-tile-2x1">
            <div class="stocks-list">
              <div
                v-for="item in watchlist.slice(0, 3)"
                :key="item.id"
                class="stock-row-simple"
                :class="item.changePercent >= 0 ? 'up' : 'down'"
              >
                <span class="stock-name-simple">{{ item.name }}</span>
                <span class="stock-price-simple">{{ item.price }}</span>
                <span class="stock-pct-simple"
                  >{{ item.changePercent >= 0 ? '+' : '' }}{{ item.changePercent }}%</span
                >
              </div>
            </div>
          </div>
        </template>

        <!-- 2x2 Standard Layout -->
        <template #2x2>
          <div class="finance-tile-2x2">
            <header class="tile-header">
              <span class="title-text">行情看板</span>
              <button class="add-btn" type="button" @click.stop="showDetail = true">
                <span class="material-symbols-outlined">settings</span>
              </button>
            </header>
            <div class="stocks-grid">
              <div
                v-for="item in watchlist.slice(0, 4)"
                :key="item.id"
                class="stock-card-grid"
                :class="item.changePercent >= 0 ? 'up' : 'down'"
              >
                <span class="grid-name">{{ item.name }}</span>
                <span class="grid-price">{{ item.price }}</span>
                <span class="grid-pct"
                  >{{ item.changePercent >= 0 ? '+' : '' }}{{ item.changePercent }}%</span
                >
              </div>
              <div v-if="watchlist.length === 0" class="empty-list">暂无自选，请点击设置添加</div>
            </div>
          </div>
        </template>

        <!-- 2x4 Wide Layout -->
        <template #2x4>
          <div class="finance-tile-2x4">
            <div class="tile-left">
              <header class="section-header">
                <span>自选列表</span>
                <button
                  class="settings-trigger-btn"
                  type="button"
                  @click.stop="showDetail = true"
                >
                  <span class="material-symbols-outlined">edit</span>
                </button>
              </header>
              <div class="left-list">
                <div
                  v-for="item in watchlist.slice(0, 4)"
                  :key="item.id"
                  class="stock-row-full"
                  :class="item.changePercent >= 0 ? 'up' : 'down'"
                >
                  <div class="full-meta">
                    <span class="full-name">{{ item.name }}</span>
                    <span class="full-code">{{ item.code }}</span>
                  </div>
                  <svg class="full-chart" viewBox="0 0 80 24">
                    <path
                      :d="getSvgPath(item.history)"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                    />
                  </svg>
                  <div class="full-values">
                    <span class="full-price">{{ item.price }}</span>
                    <span class="full-pct"
                      >{{ item.changePercent >= 0 ? '+' : '' }}{{ item.changePercent }}%</span
                    >
                  </div>
                </div>
              </div>
            </div>
            <div class="tile-right">
              <div class="index-summary-header">大盘指数</div>
              <div class="index-grid">
                <div class="index-box up">
                  <span class="idx-title">上证指数</span>
                  <span class="idx-num">3120.45</span>
                  <span class="idx-pct">+0.85%</span>
                </div>
                <div class="index-box down">
                  <span class="idx-title">深证成指</span>
                  <span class="idx-num">9542.80</span>
                  <span class="idx-pct">-0.34%</span>
                </div>
                <div class="index-box up">
                  <span class="idx-title">创业板指</span>
                  <span class="idx-num">1845.24</span>
                  <span class="idx-pct">+1.12%</span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- Settings Modal -->
    <FinanceModal
      v-if="showDetail"
      v-model:show="showDetail"
      :engine="engine"
    />
  </WidgetShell>
</template>

<style scoped>
.up {
  color: #f43f5e !important;
}
.down {
  color: #10b981 !important;
}

/* 1x1 */
.finance-tile-1x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  height: 100%;
  padding: 8px;
  box-sizing: border-box;
  text-align: center;
}
.stock-name-1x1 {
  font-size: 10px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.7);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.stock-price-1x1 {
  font-size: 14px;
  font-weight: bold;
}
.stock-pct-1x1 {
  font-size: 11px;
  font-weight: 500;
}

/* 1x2 */
.finance-tile-1x2-single {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  padding: 0 16px;
  box-sizing: border-box;
}
.stock-info-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.stock-name-1x2-single {
  font-size: 14px;
  font-weight: 700;
  color: #f8fafc;
}
.stock-code-1x2-single {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.4);
}
.stock-info-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}
.stock-price-1x2-single {
  font-size: 15px;
  font-weight: 800;
  color: #f8fafc;
}
.stock-pct-1x2-single {
  font-size: 11px;
  font-weight: 700;
}
.empty-1x2 {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: #64748b;
  width: 100%;
}

/* 2x1 */
.finance-tile-2x1 {
  height: 100%;
  padding: 10px;
  box-sizing: border-box;
}
.stocks-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  height: 100%;
  justify-content: space-around;
}
.stock-row-simple {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
}
.stock-name-simple {
  font-weight: 700;
  color: rgba(255, 255, 255, 0.85);
  max-width: 50px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.stock-price-simple {
  font-weight: 600;
}
.stock-pct-simple {
  font-weight: 700;
}

/* 2x2 */
.finance-tile-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 12px;
  box-sizing: border-box;
}
.tile-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.title-text {
  font-size: 13px;
  font-weight: 700;
  color: #fff;
}
.add-btn {
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  padding: 2px;
}
.add-btn:hover {
  color: #fff;
}
.stocks-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  flex: 1;
}
.stock-card-grid {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.grid-name {
  font-size: 11px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.8);
}
.grid-price {
  font-size: 13px;
  font-weight: 800;
}
.grid-pct {
  font-size: 10px;
  font-weight: 700;
}
.empty-list {
  grid-column: span 2;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
}

/* 2x4 */
.finance-tile-2x4 {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  height: 100%;
}
.tile-left {
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  padding: 12px;
  display: flex;
  flex-direction: column;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 6px;
}
.settings-trigger-btn {
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  padding: 2px;
}
.settings-trigger-btn:hover {
  color: #fff;
}
.left-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}
.stock-row-full {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
}
.full-meta {
  display: flex;
  flex-direction: column;
  width: 60px;
}
.full-name {
  font-weight: 700;
  color: #fff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.full-code {
  font-size: 9px;
  color: rgba(255, 255, 255, 0.4);
}
.full-chart {
  width: 60px;
  height: 18px;
}
.full-values {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.full-price {
  font-weight: 700;
}
.full-pct {
  font-size: 10px;
  font-weight: 600;
}

.tile-right {
  padding: 12px;
  display: flex;
  flex-direction: column;
}
.index-summary-header {
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 6px;
}
.index-grid {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}
.index-box {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
  padding: 4px 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 10px;
}
.idx-title {
  color: rgba(255, 255, 255, 0.7);
}
.idx-num {
  font-weight: 700;
}
.idx-pct {
  font-weight: 700;
}
</style>
