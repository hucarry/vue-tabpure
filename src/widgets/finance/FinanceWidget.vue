<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetPanel from '../../components/itab/WidgetPanel.vue'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useWidgetStorage } from '../../composables/useWidgetStorage'
import { usePageVisibility } from '../../composables/usePageVisibility'
import { createUniqueId } from '../../utils/id'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '股市基金'
const { isPageVisible } = usePageVisibility()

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
const watchlist = useWidgetStorage<FinanceItem[]>(storageKey, defaultList, {
  widgetId: props.widgetId,
  debounce: 300,
})

const apiSourceKey = 'itab-finance-api-source'
const apiSource = useWidgetStorage<'simulated' | 'tencent' | 'sina'>(apiSourceKey, 'simulated', {
  widgetId: props.widgetId,
  debounce: 300,
})

// 模拟实时行情变动
let updateInterval: number | undefined
let updateInFlight = false

function simulateMarketDynamics() {
  watchlist.value = watchlist.value.map((item) => {
    const change = (Math.random() - 0.48) * (item.price * 0.002)
    const newPrice = Number((item.price + change).toFixed(item.type === 'fund' ? 3 : 2))
    const yesterdayPrice = item.price / (1 + item.changePercent / 100)
    const newPercent = Number((((newPrice - yesterdayPrice) / yesterdayPrice) * 100).toFixed(2))
    const newHistory = [...item.history.slice(1), newPrice]

    return {
      ...item,
      price: newPrice,
      changePercent: newPercent,
      history: newHistory,
    }
  })
}

function getTencentSymbol(code: string): string {
  const c = code.trim().toUpperCase()
  if (/^[A-Z]+$/.test(c)) {
    return `us${c}`
  }
  if (c.length === 5) {
    return `hk${c}`
  }
  if (c.length === 6) {
    if (c === '000001') return 'sh000001'
    if (c.startsWith('6') || c.startsWith('9') || c.startsWith('5')) {
      return `sh${c}`
    }
    return `sz${c}`
  }
  return c.toLowerCase()
}

function getSinaSymbol(code: string): string {
  const c = code.trim().toUpperCase()
  if (/^[A-Z]+$/.test(c)) {
    return `gb_${c.toLowerCase()}`
  }
  if (c.length === 5) {
    return `rt_hk${c}`
  }
  if (c.length === 6) {
    if (c === '000001') return 'sh000001'
    if (c.startsWith('6') || c.startsWith('9') || c.startsWith('5')) {
      return `sh${c}`
    }
    return `sz${c}`
  }
  return c.toLowerCase()
}

async function fetchTencentData(watchlistItems: FinanceItem[]) {
  if (watchlistItems.length === 0) return
  const symbols = watchlistItems.map((item) => getTencentSymbol(item.code))
  try {
    const response = await fetch(`https://qt.gtimg.cn/q=${symbols.join(',')}`)
    const text = await response.text()
    const lines = text.split('\n').filter(Boolean)
    const dataMap: Record<string, { price: number; changePercent: number }> = {}

    for (const line of lines) {
      const match = line.match(/v_([a-zA-Z0-9_]+)="([^"]+)"/)
      if (match && match[1] && match[2]) {
        const symbol = match[1].toLowerCase()
        const dataStr = match[2]
        const parts = dataStr.split('~')
        if (parts.length > 5) {
          const current = parseFloat(parts[3] || '0')
          const yesterday = parseFloat(parts[4] || '0')
          const pct =
            yesterday > 0 ? Number((((current - yesterday) / yesterday) * 100).toFixed(2)) : 0
          dataMap[symbol] = {
            price: current,
            changePercent: pct,
          }
        }
      }
    }

    watchlist.value = watchlist.value.map((item) => {
      const sym = getTencentSymbol(item.code).toLowerCase()
      const live = dataMap[sym]
      if (live) {
        const newHistory = [...item.history.slice(1), live.price]
        return {
          ...item,
          price: live.price,
          changePercent: live.changePercent,
          history: newHistory,
        }
      }
      return item
    })
  } catch (error) {
    console.error('Failed to fetch Tencent data:', error)
  }
}

async function fetchSinaData(watchlistItems: FinanceItem[]) {
  if (watchlistItems.length === 0) return
  const symbols = watchlistItems.map((item) => getSinaSymbol(item.code))
  try {
    const response = await fetch(`https://hq.sinajs.cn/list=${symbols.join(',')}`)
    const text = await response.text()
    const lines = text.split('\n').filter(Boolean)
    const dataMap: Record<string, { price: number; changePercent: number }> = {}

    for (const line of lines) {
      const match = line.match(/var hq_str_([a-zA-Z0-9_]+)="([^"]+)"/)
      if (match && match[1] && match[2]) {
        const symbol = match[1].toLowerCase()
        const dataStr = match[2]
        const parts = dataStr.split(',')
        if (parts.length > 5) {
          let current = 0
          let yesterday = 0

          if (symbol.startsWith('gb_')) {
            current = parseFloat(parts[1] || '0')
            yesterday = parseFloat(parts[26] || '0')
          } else if (symbol.startsWith('rt_hk')) {
            current = parseFloat(parts[6] || '0')
            yesterday = parseFloat(parts[3] || '0')
          } else {
            current = parseFloat(parts[3] || '0')
            yesterday = parseFloat(parts[2] || '0')
          }

          const pct =
            yesterday > 0 ? Number((((current - yesterday) / yesterday) * 100).toFixed(2)) : 0
          dataMap[symbol] = {
            price: current,
            changePercent: pct,
          }
        }
      }
    }

    watchlist.value = watchlist.value.map((item) => {
      const sym = getSinaSymbol(item.code).toLowerCase()
      const live = dataMap[sym]
      if (live) {
        const newHistory = [...item.history.slice(1), live.price]
        return {
          ...item,
          price: live.price,
          changePercent: live.changePercent,
          history: newHistory,
        }
      }
      return item
    })
  } catch (error) {
    console.error('Failed to fetch Sina data:', error)
  }
}

async function updateMarketData() {
  if (!isPageVisible.value || updateInFlight) return
  updateInFlight = true

  try {
    if (apiSource.value === 'simulated') {
      simulateMarketDynamics()
    } else if (apiSource.value === 'tencent') {
      await fetchTencentData(watchlist.value)
    } else if (apiSource.value === 'sina') {
      await fetchSinaData(watchlist.value)
    }
  } finally {
    updateInFlight = false
  }
}

function restartMarketUpdates() {
  if (updateInterval) {
    window.clearInterval(updateInterval)
    updateInterval = undefined
  }

  if (!isPageVisible.value) return

  updateMarketData()
  const intervalTime = apiSource.value === 'simulated' ? 4000 : 10000
  updateInterval = window.setInterval(updateMarketData, intervalTime)
}

watch([apiSource, isPageVisible], restartMarketUpdates)

onMounted(() => {
  restartMarketUpdates()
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
const showDetail = ref(false)

// 新增表单状态
const newItemName = ref('')
const newItemCode = ref('')
const newItemType = ref<'stock' | 'fund'>('stock')
const newItemPrice = ref(10.0)

// 智能搜索提示
interface StockSuggestion {
  symbol: string
  code: string
  name: string
  type: 'stock' | 'fund'
}

const suggestions = ref<StockSuggestion[]>([])
const showSuggestions = ref(false)
const isSelectingSuggestion = ref(false)
let debounceTimer: number | undefined

function decodeUnicode(str: string): string {
  return str.replace(/\\u([0-9a-fA-F]{4})/g, (_, grp) => {
    return String.fromCharCode(grp ? parseInt(grp, 16) : 0)
  })
}

async function querySuggestions(query: string) {
  if (!query.trim()) {
    suggestions.value = []
    return
  }
  try {
    const response = await fetch(
      `https://smartbox.gtimg.cn/s3/?q=${encodeURIComponent(query)}&t=all`,
    )
    const text = await response.text()
    const match = text.match(/v_hint="([\s\S]*?)"/)
    if (match && match[1] && match[1] !== 'N') {
      const decodedText = decodeUnicode(match[1])
      const items = decodedText.split('^').filter(Boolean)
      const list: StockSuggestion[] = []
      for (const item of items) {
        const parts = item.split('~')
        if (parts.length >= 5) {
          const market = parts[0] || ''
          const code = parts[1] || ''
          const name = parts[2] || ''
          const typeCode = parts[4] || ''

          let type: 'stock' | 'fund' = 'stock'
          if (typeCode.includes('JJ') || typeCode.includes('F')) {
            type = 'fund'
          }

          list.push({
            symbol: `${market}${code}`,
            code,
            name,
            type,
          })
        }
      }
      suggestions.value = list.slice(0, 8)
    } else {
      suggestions.value = []
    }
  } catch (error) {
    console.error('Failed to fetch suggestions:', error)
  }
}

async function fetchSingleStockPrice(item: StockSuggestion) {
  try {
    const response = await fetch(`https://qt.gtimg.cn/q=${item.symbol.toLowerCase()}`)
    const text = await response.text()
    const match = text.match(/v_[a-zA-Z0-9_]+="([^"]+)"/)
    if (match && match[1]) {
      const parts = match[1].split('~')
      if (parts.length > 5) {
        const price = parseFloat(parts[3] || '0')
        newItemPrice.value = price
      }
    }
  } catch (e) {
    console.error('Failed to fetch default price:', e)
  }
}

function selectSuggestion(item: StockSuggestion) {
  isSelectingSuggestion.value = true
  newItemName.value = item.name
  newItemCode.value = item.code
  newItemType.value = item.type

  fetchSingleStockPrice(item)

  suggestions.value = []
  showSuggestions.value = false
}

function handleBlur() {
  setTimeout(() => {
    showSuggestions.value = false
  }, 200)
}

watch(newItemName, (newVal) => {
  if (debounceTimer) {
    window.clearTimeout(debounceTimer)
  }
  if (isSelectingSuggestion.value) {
    isSelectingSuggestion.value = false
    return
  }
  debounceTimer = window.setTimeout(() => {
    querySuggestions(newVal)
  }, 300)
})

function addItem() {
  if (!newItemName.value.trim() || !newItemCode.value.trim()) return
  const item: FinanceItem = {
    id: createUniqueId('item'),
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

  // 清空输入框
  newItemName.value = ''
  newItemCode.value = ''
  newItemPrice.value = 10.0

  if (apiSource.value !== 'simulated') {
    updateMarketData()
  }
}

function removeItem(id: string) {
  watchlist.value = watchlist.value.filter((item) => item.id !== id)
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
  <WidgetShell :layout-size="layoutSize" :title="title" @dblclick="showDetail = true">
    <article class="finance-widget" :class="[`finance-widget-${layoutSize}`]">
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 极小尺寸 -->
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

        <!-- 1x2 扁长尺寸 -->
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

        <!-- 2x1 窄高尺寸 -->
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

        <!-- 2x2 标准网格尺寸 -->
        <template #2x2>
          <div class="finance-tile-2x2">
            <header class="tile-header">
              <span class="title-text">行情看板</span>
              <button class="add-btn" @click.stop="showDetail = true">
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

        <!-- 2x4 宽磁贴尺寸 -->
        <template #2x4>
          <div class="finance-tile-2x4">
            <!-- 左半部分：自选详情 -->
            <div class="tile-left">
              <header class="section-header">
                <span>自选列表</span>
                <button class="settings-trigger-btn" @click.stop="showDetail = true">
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
        </template>
      </WidgetLayout>
    </article>

    <!-- 弹出式自选管理层 -->
    <WidgetPanel v-model:show="showDetail" title="自选股与基金管理" type="horizontal">
      <main class="modal-layout">
        <!-- Left pane: Add form -->
        <section class="modal-left-pane">
          <div class="api-source-config">
            <h3 class="pane-title">行情数据源</h3>
            <div class="form-group">
              <select v-model="apiSource" class="form-select">
                <option value="simulated">模拟数据 (本地随机生成)</option>
                <option value="tencent">腾讯财经 API (实时数据)</option>
                <option value="sina">新浪财经 API (实时数据)</option>
              </select>
            </div>
          </div>

          <div class="pane-divider"></div>

          <div class="add-form">
            <h3 class="pane-title">新增自选</h3>
            <div class="form-group suggestion-container">
              <label class="form-label">名称</label>
              <input
                v-model="newItemName"
                type="text"
                placeholder="简称 (如: 腾讯控股)"
                class="form-input"
                @focus="showSuggestions = true"
                @blur="handleBlur"
              />
              <!-- 智能搜索下拉列表 -->
              <div v-if="showSuggestions && suggestions.length > 0" class="search-suggestions">
                <div
                  v-for="item in suggestions"
                  :key="item.symbol"
                  class="suggestion-item"
                  @mousedown="selectSuggestion(item)"
                >
                  <span class="suggest-name">{{ item.name }}</span>
                  <span class="suggest-code">{{ item.code }}</span>
                  <span class="suggest-tag" :class="item.type">{{
                    item.type === 'stock' ? '股' : '基'
                  }}</span>
                </div>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">代码</label>
              <input
                v-model="newItemCode"
                type="text"
                placeholder="代码 (如: 00700)"
                class="form-input"
              />
            </div>
            <div class="form-group">
              <label class="form-label">类型</label>
              <select v-model="newItemType" class="form-select">
                <option value="stock">股票</option>
                <option value="fund">基金</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">当前价</label>
              <input
                v-model.number="newItemPrice"
                type="number"
                step="0.01"
                placeholder="当前价"
                class="form-input"
              />
            </div>
            <button class="add-submit-btn" @click="addItem">添加至自选</button>
          </div>
        </section>

        <!-- Right pane: Manager list -->
        <section class="modal-right-pane">
          <div class="watchlist-manager">
            <h3 class="pane-title">我的自选 ({{ watchlist.length }})</h3>
            <div class="manager-list">
              <TransitionGroup name="widget-list">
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
              </TransitionGroup>
              <div v-if="watchlist.length === 0" class="empty-manager">
                列表为空，请在左侧添加您的自选股或基金。
              </div>
            </div>
          </div>
        </section>
      </main>
    </WidgetPanel>
  </WidgetShell>
</template>

<style scoped>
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
  justify-content: space-between;
  align-items: center;
  width: 100%;
  height: 100%;
  padding: 8px;
  box-sizing: border-box;
  text-align: center;
}
.stock-name-1x1 {
  display: block;
  font-size: 12px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.7);
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  width: 120%;
  max-width: 120%;
  transform: scale(0.833); /* 缩放到 10px 大小 */
  transform-origin: center top;
  margin-bottom: 0px;
  line-height: 1.3;
}
.stock-price-1x1 {
  font-size: 14px;
  font-weight: bold;
  line-height: 1.2;
}
.stock-pct-1x1 {
  font-size: 11px;
  font-weight: 500;
  line-height: 1.2;
}

/* 1x2 Style */
.finance-tile-1x2-single {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  padding: 21px 16px;
  box-sizing: border-box;
}
.stock-info-left {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
  text-align: left;
}
.stock-name-1x2-single {
  display: block;
  font-size: 15px;
  font-weight: 700;
  color: #f8fafc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.stock-code-1x2-single {
  display: block;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  line-height: 1;
}
.stock-info-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
  flex-shrink: 0;
}
.stock-price-1x2-single {
  font-size: 16px;
  font-weight: 800;
  color: #f8fafc;
  font-family: 'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif;
  line-height: 1.2;
}
.stock-pct-1x2-single {
  font-size: 12px;
  font-weight: 700;
  line-height: 1.2;
}
.empty-1x2 {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: #64748b;
  width: 100%;
}

/* 2x1 Style */
.finance-tile-2x1 {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  padding: 6px 8px;
  box-sizing: border-box;
}
.stocks-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  height: 100%;
  justify-content: space-between;
}
.stock-row-simple {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 6px 4px;
  box-sizing: border-box;
  flex: 1;
  text-align: center;
  min-height: 0;
}
.stock-name-simple {
  display: block;
  font-size: 11px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.7);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.stock-price-simple {
  font-size: 12px;
  font-weight: 800;
  color: #f8fafc;
  font-family: 'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif;
  line-height: 1.2;
}
.stock-pct-simple {
  font-size: 9px;
  font-weight: 800;
  line-height: 1.2;
}

/* 2x2 Style */
.finance-tile-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  padding: 0;
  box-sizing: border-box;
}
.tile-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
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
  gap: 6px;
  flex-grow: 1;
}
.stock-card-grid {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  padding: 6px 8px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-sizing: border-box;
}
.grid-name {
  font-size: 11px;
  font-weight: 700;
  color: #cbd5e1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.grid-pct {
  font-size: 10px;
  font-weight: 800;
  margin-top: 2px;
}
.grid-price {
  font-size: 14px;
  font-weight: bold;
  color: #f8fafc;
  font-family: 'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif;
}

/* 2x4 Style */
.finance-tile-2x4 {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  height: 100%;
  width: 100%;
  padding: 0;
  gap: 16px;
  box-sizing: border-box;
}
.tile-left {
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(120, 120, 120, 0.15);
  padding-right: 16px;
  box-sizing: border-box;
  overflow: hidden;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
  margin-bottom: 6px;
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
  gap: 4px;
  overflow: hidden;
}
.stock-row-full {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 3px 0;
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
  height: 16px;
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
  gap: 6px;
  justify-content: space-between;
  flex: 1;
}
.index-box {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  padding: 8px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-sizing: border-box;
}
.idx-title {
  font-size: 11px;
  color: #cbd5e1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 0;
  margin-right: 8px;
}
.idx-num {
  font-size: 13px;
  font-weight: 800;
  color: #f8fafc;
  margin-left: auto;
  margin-right: 8px;
  font-family: 'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif;
}
.idx-pct {
  font-size: 11px;
  font-weight: 800;
  flex-shrink: 0;
  text-align: right;
  width: 52px;
}

/* Modal Overlay Styling */
.modal-layout {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  overflow: hidden;
}

.modal-left-pane {
  padding: 24px;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  background: rgba(15, 23, 42, 0.15);
}

.modal-right-pane {
  padding: 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Custom sleek scrollbar for panes */
.modal-left-pane::-webkit-scrollbar,
.modal-right-pane::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}

.modal-left-pane::-webkit-scrollbar-thumb,
.modal-right-pane::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 999px;
}

.modal-left-pane::-webkit-scrollbar-thumb:hover,
.modal-right-pane::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

.pane-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #94a3b8;
  margin-bottom: 8px;
  letter-spacing: 0.5px;
}

.pane-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.08);
  margin: 8px 0;
}

.add-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
}

.form-input,
.form-select {
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: #f8fafc;
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 13px;
  outline: none;
  box-sizing: border-box;
  transition: all 0.2s ease;
}

.form-input:focus,
.form-select:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.25);
  background: rgba(15, 23, 42, 0.8);
}

.add-submit-btn {
  background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
  color: white;
  border: none;
  padding: 12px 16px;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 700;
  font-size: 13px;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  margin-top: 12px;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
}

.add-submit-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(37, 99, 235, 0.35);
  filter: brightness(1.1);
}

.add-submit-btn:active {
  transform: translateY(1px);
}

.watchlist-manager {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.manager-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 8px;
}

.manager-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.05);
  padding: 12px 16px;
  border-radius: 12px;
  transition: all 0.2s ease;
}

.manager-item:hover {
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.1);
  transform: scale(1.01);
}

.item-info {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.item-name {
  font-weight: 700;
  font-size: 14px;
  color: #f8fafc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-code {
  font-size: 11px;
  color: #64748b;
  font-family: 'HarmonyOS Sans SC', 'HarmonyOS Sans', monospace;
}

.item-tag {
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 6px;
  font-weight: 700;
}

.item-tag.stock {
  background: rgba(244, 63, 94, 0.1);
  border: 1px solid rgba(244, 63, 94, 0.2);
  color: #fb7185;
}

.item-tag.fund {
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}

.item-actions {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;
}

.item-price {
  font-weight: 800;
  font-size: 14px;
  color: #f8fafc;
  font-family: 'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif;
}

.del-btn {
  background: rgba(239, 68, 68, 0.1);
  border: none;
  color: #f87171;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.del-btn:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
  transform: scale(1.05);
}

.del-btn .material-symbols-outlined {
  font-size: 16px;
}

.empty-manager {
  text-align: center;
  padding: 40px 20px;
  color: #64748b;
  font-size: 13px;
  background: rgba(255, 255, 255, 0.01);
  border: 1px dashed rgba(255, 255, 255, 0.05);
  border-radius: 12px;
}

/* 智能搜索建议下拉菜单样式 */
.suggestion-container {
  position: relative;
}
.search-suggestions {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: rgba(15, 23, 42, 0.95);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  margin-top: 4px;
  max-height: 200px;
  overflow-y: auto;
  z-index: 100;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(12px);
}
.suggestion-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  cursor: pointer;
  gap: 8px;
  transition: background 0.15s ease;
}
.suggestion-item:hover {
  background: rgba(255, 255, 255, 0.05);
}
.suggest-name {
  font-size: 13px;
  font-weight: 600;
  color: #f8fafc;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.suggest-code {
  font-size: 11px;
  color: #64748b;
  font-family: monospace;
}
.suggest-tag {
  font-size: 9px;
  padding: 1px 4px;
  border-radius: 4px;
  font-weight: bold;
  transform: scale(0.9);
}
.suggest-tag.stock {
  background: rgba(244, 63, 94, 0.15);
  color: #fb7185;
}
.suggest-tag.fund {
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
}
</style>
