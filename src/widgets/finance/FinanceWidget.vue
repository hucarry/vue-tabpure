<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '股市基金'

// 数据定义
interface FinanceItem {
  id: string
  name: string
  code: string
  type: 'stock' | 'fund'
  price: number
  changePercent: number // 涨跌幅 %
  history: number[] // 简易历史数据，用于迷你折线图
}

const defaultList: FinanceItem[] = [
  {
    id: '1',
    name: '上证指数',
    code: '000001',
    type: 'stock',
    price: 3120.45,
    changePercent: 0.85,
    history: [3080, 3095, 3110, 3105, 3120.45],
  },
  {
    id: '2',
    name: '腾讯控股',
    code: '00700',
    type: 'stock',
    price: 382.4,
    changePercent: -1.2,
    history: [390, 388, 385, 386, 382.4],
  },
  {
    id: '3',
    name: '苹果公司',
    code: 'AAPL',
    type: 'stock',
    price: 189.84,
    changePercent: 2.45,
    history: [182, 184, 186, 185, 189.84],
  },
  {
    id: '4',
    name: '沪深300ETF',
    code: '510300',
    type: 'fund',
    price: 3.652,
    changePercent: 0.45,
    history: [3.61, 3.62, 3.64, 3.63, 3.652],
  },
]

const storageKey = 'itab-finance-watchlist'
const watchlist = ref<FinanceItem[]>(
  (() => {
    try {
      const raw = localStorage.getItem(storageKey)
      return raw ? JSON.parse(raw) : defaultList
    } catch {
      return defaultList
    }
  })(),
)

const saveWatchlist = () => {
  localStorage.setItem(storageKey, JSON.stringify(watchlist.value))
}

// 模拟实时行情变动
let updateInterval: number | undefined

function simulateMarketDynamics() {
  watchlist.value = watchlist.value.map((item) => {
    // 随机微小震荡
    const change = (Math.random() - 0.48) * (item.price * 0.002) // 稍微偏红(涨)一点
    const newPrice = Number((item.price + change).toFixed(item.type === 'fund' ? 3 : 2))
    const yesterdayPrice = item.price / (1 + item.changePercent / 100)
    const newPercent = Number((((newPrice - yesterdayPrice) / yesterdayPrice) * 100).toFixed(2))

    // 更新历史数组
    const newHistory = [...item.history.slice(1), newPrice]

    return {
      ...item,
      price: newPrice,
      changePercent: newPercent,
      history: newHistory,
    }
  })
  saveWatchlist()
}

onMounted(() => {
  // 每隔 4 秒模拟更新一次行情
  updateInterval = window.setInterval(simulateMarketDynamics, 4000)
})

onUnmounted(() => {
  if (updateInterval) {
    window.clearInterval(updateInterval)
  }
})

// 自选列表展示过滤
const activeIndex = ref(0)
// 每几秒钟在 1x1 极小尺寸下切换显示的股票
let rotationInterval: number | undefined
onMounted(() => {
  rotationInterval = window.setInterval(() => {
    if (watchlist.value.length > 0) {
      activeIndex.value = (activeIndex.value + 1) % watchlist.value.length
    }
  }, 5000)
})
onUnmounted(() => {
  if (rotationInterval) {
    window.clearInterval(rotationInterval)
  }
})

const activeItem = computed(() => {
  if (watchlist.value.length === 0) return null
  return watchlist.value[activeIndex.value % watchlist.value.length]
})

// 弹窗设置面板
const showSettings = ref(false)

// 新增表单状态
const newItemName = ref('')
const newItemCode = ref('')
const newItemType = ref<'stock' | 'fund'>('stock')
const newItemPrice = ref(10.0)

function addItem() {
  if (!newItemName.value.trim() || !newItemCode.value.trim()) return
  const item: FinanceItem = {
    id: `item_${Date.now()}`,
    name: newItemName.value.trim(),
    code: newItemCode.value.trim().toUpperCase(),
    type: newItemType.value,
    price: newItemPrice.value || 10.0,
    changePercent: 0.0,
    history: [
      newItemPrice.value,
      newItemPrice.value,
      newItemPrice.value,
      newItemPrice.value,
      newItemPrice.value,
    ],
  }
  watchlist.value.push(item)
  saveWatchlist()

  // 清空输入框
  newItemName.value = ''
  newItemCode.value = ''
  newItemPrice.value = 10.0
}

function removeItem(id: string) {
  watchlist.value = watchlist.value.filter((item) => item.id !== id)
  saveWatchlist()
}

// 解决拖拽冲突的 pointer 监控逻辑
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)
const dragClickThreshold = 6

function handlePointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  pointerStart.value = { x: event.clientX, y: event.clientY }
  hasDragged.value = false
}

function handlePointerMove(event: PointerEvent) {
  if (!pointerStart.value) return
  const dist = Math.hypot(
    event.clientX - pointerStart.value.x,
    event.clientY - pointerStart.value.y,
  )
  if (dist > dragClickThreshold) {
    hasDragged.value = true
  }
}

function handlePointerUp(event: PointerEvent) {
  if (event.button !== 0) return
  if (hasDragged.value) {
    pointerStart.value = null
    hasDragged.value = false
    return
  }
  pointerStart.value = null
  hasDragged.value = false

  const target = event.target as HTMLElement
  if (target.closest('button') || target.closest('input') || target.closest('select')) {
    return
  }

  showSettings.value = true
}

// 迷你折线图 svg path 生成
function getSvgPath(history: number[]): string {
  if (history.length < 2) return ''
  const min = Math.min(...history)
  const max = Math.max(...history)
  const range = max - min || 1

  const width = 80
  const height = 24
  const points = history.map((val, idx) => {
    const x = (idx / (history.length - 1)) * width
    const y = height - ((val - min) / range) * height
    return `${x},${y}`
  })
  return `M ${points.join(' L ')}`
}
</script>

<template>
  <div class="finance-widget-shell" :class="`finance-widget-shell-${layoutSize}`">
    <article
      class="finance-widget"
      :class="[`finance-widget-${layoutSize}`]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <!-- 1x1 极小尺寸 -->
      <div
        v-if="layoutSize === '1x1' && activeItem"
        class="finance-tile-1x1"
        :class="activeItem.changePercent >= 0 ? 'up' : 'down'"
      >
        <span class="stock-name-1x1">{{ activeItem.name }}</span>
        <span class="stock-price-1x1">{{ activeItem.price }}</span>
        <span class="stock-pct-1x1"
          >{{ activeItem.changePercent >= 0 ? '+' : '' }}{{ activeItem.changePercent }}%</span
        >
      </div>

      <!-- 1x2 扁长尺寸 -->
      <div
        v-else-if="layoutSize === '1x2' && activeItem"
        class="finance-tile-1x2"
        :class="activeItem.changePercent >= 0 ? 'up' : 'down'"
      >
        <div class="stock-meta">
          <span class="stock-name">{{ activeItem.name }}</span>
          <span class="stock-code">{{ activeItem.code }}</span>
        </div>
        <div class="stock-trend">
          <svg class="mini-chart" viewBox="0 0 80 24">
            <path
              :d="getSvgPath(activeItem.history)"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </div>
        <div class="stock-values">
          <span class="stock-price">{{ activeItem.price }}</span>
          <span class="stock-pct"
            >{{ activeItem.changePercent >= 0 ? '+' : '' }}{{ activeItem.changePercent }}%</span
          >
        </div>
      </div>

      <!-- 2x1 窄高尺寸 -->
      <div v-else-if="layoutSize === '2x1'" class="finance-tile-2x1">
        <div class="stocks-list">
          <div
            v-for="item in watchlist.slice(0, 3)"
            :key="item.id"
            class="stock-row-simple"
            :class="item.changePercent >= 0 ? 'up' : 'down'"
          >
            <span class="stock-name-simple">{{ item.name }}</span>
            <div class="stock-val-simple">
              <span class="price">{{ item.price }}</span>
              <span class="pct"
                >{{ item.changePercent >= 0 ? '+' : '' }}{{ item.changePercent }}%</span
              >
            </div>
          </div>
        </div>
      </div>

      <!-- 2x2 标准网格尺寸 -->
      <div v-else-if="layoutSize === '2x2'" class="finance-tile-2x2">
        <header class="tile-header">
          <span class="title-text">行情看板</span>
          <button class="add-btn" @click.stop="showSettings = true">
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
            <div class="grid-card-top">
              <span class="grid-name">{{ item.name }}</span>
              <span class="grid-pct"
                >{{ item.changePercent >= 0 ? '+' : '' }}{{ item.changePercent }}%</span
              >
            </div>
            <span class="grid-price">{{ item.price }}</span>
          </div>
          <div v-if="watchlist.length === 0" class="empty-list">暂无自选，请点击设置添加</div>
        </div>
      </div>

      <!-- 2x4 宽磁贴尺寸 -->
      <div v-else-if="layoutSize === '2x4'" class="finance-tile-2x4">
        <!-- 左半部分：自选详情 -->
        <div class="tile-left">
          <header class="section-header">
            <span>自选列表</span>
            <button class="settings-trigger-btn" @click.stop="showSettings = true">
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
        <!-- 右半部分：大盘速报 -->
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
    </article>

    <span class="finance-widget-label">{{ title }}</span>

    <!-- 弹出式自选管理层 -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="showSettings" class="finance-modal-overlay" @click.self="showSettings = false">
          <div class="finance-modal-container">
            <button class="close-btn" @click="showSettings = false">
              <span class="material-symbols-outlined">close</span>
            </button>

            <h2>自选股与基金管理</h2>

            <div class="add-form">
              <h3>新增自选</h3>
              <div class="form-row">
                <input
                  v-model="newItemName"
                  type="text"
                  placeholder="简称 (如: 腾讯控股)"
                  class="text-input"
                />
                <input
                  v-model="newItemCode"
                  type="text"
                  placeholder="代码 (如: 00700)"
                  class="text-input"
                />
                <select v-model="newItemType" class="select-input">
                  <option value="stock">股票</option>
                  <option value="fund">基金</option>
                </select>
                <input
                  v-model.number="newItemPrice"
                  type="number"
                  step="0.01"
                  placeholder="当前价"
                  class="num-input"
                />
                <button class="add-submit-btn" @click="addItem">添加</button>
              </div>
            </div>

            <div class="watchlist-manager">
              <h3>我的自选 ({{ watchlist.length }})</h3>
              <div class="manager-list">
                <div v-for="item in watchlist" :key="item.id" class="manager-item">
                  <div class="item-info">
                    <span class="item-name">{{ item.name }}</span>
                    <span class="item-code">{{ item.code }}</span>
                    <span class="item-tag" :class="item.type">{{
                      item.type === 'stock' ? '股票' : '基金'
                    }}</span>
                  </div>
                  <div class="item-actions">
                    <span class="item-price">{{ item.price }}</span>
                    <button class="del-btn" @click="removeItem(item.id)">
                      <span class="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                </div>
                <div v-if="watchlist.length === 0" class="empty-manager">
                  列表为空，请在上方添加您的第一只自选股或基金。
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.finance-widget-shell {
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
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

.finance-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  background: rgba(30, 41, 59, 0.7);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: var(--widget-radius-2x2, 32px);
  overflow: hidden;
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3);
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  color: #f8fafc;
  user-select: none;
}

.finance-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}
.finance-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}
.finance-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}
.finance-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}
.finance-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.finance-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.finance-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.finance-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.finance-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.finance-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

.up {
  color: #f43f5e !important; /* 经典中国红 */
}
.down {
  color: #10b981 !important; /* 经典绿 */
}

/* 1x1 Style */
.finance-tile-1x1 {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  padding: 6px;
  gap: 2px;
}
.stock-name-1x1 {
  font-size: 11px;
  font-weight: 600;
  color: #94a3b8;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  max-width: 90%;
}
.stock-price-1x1 {
  font-size: 14px;
  font-weight: bold;
}
.stock-pct-1x1 {
  font-size: 10px;
  font-weight: 500;
}

/* 1x2 Style */
.finance-tile-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 12px;
}
.stock-meta {
  display: flex;
  flex-direction: column;
  max-width: 65px;
}
.stock-name {
  font-size: 13px;
  font-weight: bold;
  color: #f8fafc;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.stock-code {
  font-size: 10px;
  color: #64748b;
}
.mini-chart {
  width: 60px;
  height: 24px;
}
.stock-values {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.stock-price {
  font-size: 15px;
  font-weight: bold;
  color: #f8fafc;
}
.stock-pct {
  font-size: 11px;
  font-weight: 500;
}

/* 2x1 Style */
.finance-tile-2x1 {
  height: 100%;
  padding: 10px 6px;
}
.stocks-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
  justify-content: center;
}
.stock-row-simple {
  display: flex;
  flex-direction: column;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  padding-bottom: 6px;
}
.stock-row-simple:last-child {
  border-bottom: none;
  padding-bottom: 0;
}
.stock-name-simple {
  font-size: 11px;
  color: #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.stock-val-simple {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  font-weight: bold;
}

/* 2x2 Style */
.finance-tile-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 12px;
}
.tile-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.title-text {
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
}
.add-btn {
  background: none;
  border: none;
  color: #64748b;
  cursor: pointer;
  padding: 2px;
  display: flex;
  align-items: center;
  transition: color 0.2s;
}
.add-btn:hover {
  color: #f8fafc;
}
.add-btn .material-symbols-outlined {
  font-size: 18px;
}
.stocks-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  flex-grow: 1;
}
.stock-card-grid {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.grid-card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}
.grid-name {
  font-size: 11px;
  color: #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 60%;
}
.grid-pct {
  font-size: 10px;
  font-weight: 600;
}
.grid-price {
  font-size: 14px;
  font-weight: bold;
  color: #f8fafc;
  margin-top: 4px;
}

/* 2x4 Style */
.finance-tile-2x4 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  height: 100%;
  padding: 14px;
  gap: 14px;
}
.tile-left {
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding-right: 14px;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
  margin-bottom: 8px;
}
.settings-trigger-btn {
  background: none;
  border: none;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
}
.settings-trigger-btn:hover {
  color: #e2e8f0;
}
.settings-trigger-btn .material-symbols-outlined {
  font-size: 16px;
}
.left-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow: hidden;
}
.stock-row-full {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.03);
}
.stock-row-full:last-child {
  border-bottom: none;
}
.full-meta {
  display: flex;
  flex-direction: column;
  width: 65px;
}
.full-name {
  font-size: 12px;
  font-weight: bold;
  color: #e2e8f0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.full-code {
  font-size: 9px;
  color: #64748b;
}
.full-chart {
  width: 50px;
  height: 20px;
  opacity: 0.8;
}
.full-values {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.full-price {
  font-size: 12px;
  font-weight: bold;
  color: #f8fafc;
}
.full-pct {
  font-size: 10px;
  font-weight: 600;
}

.tile-right {
  display: flex;
  flex-direction: column;
}
.index-summary-header {
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
  margin-bottom: 10px;
}
.index-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.index-box {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 8px;
  padding: 6px 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.idx-title {
  font-size: 11px;
  color: #cbd5e1;
}
.idx-num {
  font-size: 12px;
  font-weight: bold;
  color: #f8fafc;
}
.idx-pct {
  font-size: 11px;
  font-weight: bold;
}

/* Modal Overlay Styling */
.finance-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.85);
  backdrop-filter: blur(12px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}
.finance-modal-container {
  background: #1e293b;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 24px;
  width: 580px;
  max-width: 90vw;
  padding: 24px;
  position: relative;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
  color: #f1f5f9;
}
.close-btn {
  position: absolute;
  top: 18px;
  right: 18px;
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
}
.close-btn:hover {
  color: #f8fafc;
}
.finance-modal-container h2 {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 20px;
}
.finance-modal-container h3 {
  font-size: 14px;
  color: #94a3b8;
  margin-bottom: 12px;
}
.add-form {
  margin-bottom: 24px;
  background: rgba(255, 255, 255, 0.03);
  padding: 16px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}
.form-row {
  display: grid;
  grid-template-columns: 2fr 1.5fr 1fr 1fr auto;
  gap: 8px;
}
.text-input,
.select-input,
.num-input {
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
}
.text-input:focus,
.select-input:focus,
.num-input:focus {
  border-color: #3b82f6;
  outline: none;
}
.add-submit-btn {
  background: #2563eb;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  font-size: 13px;
  transition: background 0.2s;
}
.add-submit-btn:hover {
  background: #1d4ed8;
}
.watchlist-manager {
  max-height: 220px;
  overflow-y: auto;
}
.manager-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.manager-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.04);
  padding: 10px 14px;
  border-radius: 10px;
}
.item-info {
  display: flex;
  align-items: center;
  gap: 12px;
}
.item-name {
  font-weight: 600;
  font-size: 14px;
}
.item-code {
  font-size: 12px;
  color: #64748b;
}
.item-tag {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: bold;
}
.item-tag.stock {
  background: rgba(239, 68, 68, 0.15);
  color: #f87171;
}
.item-tag.fund {
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
}
.item-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}
.item-price {
  font-weight: bold;
  font-size: 14px;
}
.del-btn {
  background: none;
  border: none;
  color: #ef4444;
  cursor: pointer;
  display: flex;
  align-items: center;
}
.del-btn:hover {
  color: #f87171;
}
.empty-manager {
  text-align: center;
  padding: 30px;
  color: #64748b;
  font-size: 13px;
}

.finance-widget-label {
  position: absolute;
  top: calc(100% + 0px);
  left: var(--label-center-x);
  display: flex;
  max-width: calc(100% + 32px);
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.72);
  font-size: 11.2px;
  font-weight: 700;
  line-height: 17.6px;
  text-overflow: ellipsis;
  transform: translateX(-50%);
  white-space: nowrap;
}

/* Modal Fade Animation */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
