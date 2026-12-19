<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import WidgetPanel from '../../components/itab/WidgetPanel.vue'
import { useWidgetStorage } from '../../composables/useWidgetStorage'
import { useWidgetContext } from '../../composables/useWidgetRuntime'
import { usePageVisibility } from '../../composables/usePageVisibility'
import { fetchWithRetry } from '../../utils/fetchWithRetry'
import {
  applyGoldPriceUpdates,
  cloneGoldData,
  defaultGoldData,
  getGoldPricePerGram,
  parseSinaGoldPrices,
  sanitizeApiSource,
  sanitizeGoldData,
  sanitizePositiveNumber,
  simulateGoldFluctuations,
  type GoldApiSource,
  type GoldItem,
} from './goldData'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '今日金价'
const isPreview = useWidgetContext()?.preview ?? false
const showDetail = ref(false)
const { isPageVisible } = usePageVisibility()
let sinaHeaderRuleRegistered = false

// 存储持仓和配置数据
const goldData = useWidgetStorage<GoldItem[]>('itab-gold-market-data', cloneGoldData(), {
  widgetId: props.widgetId,
  debounce: 300,
  migrate: sanitizeGoldData,
})
const apiSource = useWidgetStorage<GoldApiSource>('itab-gold-api-source', 'sina', {
  widgetId: props.widgetId,
  debounce: 300,
  migrate: sanitizeApiSource,
})
const holdingsWeight = useWidgetStorage<number>('itab-gold-holdings-weight', 10, {
  widgetId: props.widgetId,
  debounce: 300,
  migrate: (value) => sanitizePositiveNumber(value, 10),
}) // 克
const holdingsBuyPrice = useWidgetStorage<number>('itab-gold-holdings-buyprice', 480, {
  widgetId: props.widgetId,
  debounce: 300,
  migrate: (value) => sanitizePositiveNumber(value, 480),
}) // 元/克

const safeHoldingsWeight = computed(() => sanitizePositiveNumber(holdingsWeight.value, 0))
const safeHoldingsBuyPrice = computed(() => sanitizePositiveNumber(holdingsBuyPrice.value, 0))

// 当前选中的主打展示项，默认是Au9999
const activeItem = computed((): GoldItem => {
  const found = goldData.value.find((item) => item.id === 'AU9999')
  if (found) return found
  const first = goldData.value[0]
  if (first) return first
  return defaultGoldData[0] as GoldItem
})

// 计算估值
const currentValuation = computed(() => {
  return Number((safeHoldingsWeight.value * getGoldPricePerGram(activeItem.value)).toFixed(2))
})

// 计算收益
const totalProfit = computed(() => {
  const cost = safeHoldingsWeight.value * safeHoldingsBuyPrice.value
  return Number((currentValuation.value - cost).toFixed(2))
})

// 收益率
const profitRate = computed(() => {
  const cost = safeHoldingsWeight.value * safeHoldingsBuyPrice.value
  if (cost === 0) return 0
  return Number(((totalProfit.value / cost) * 100).toFixed(2))
})

// 注入 chrome declarativeNetRequest 规则修改请求头以允许新浪API
function registerSinaHeaderRule() {
  if (sinaHeaderRuleRegistered) return
  type ChromeWithDeclarativeNetRequest = Window & {
    chrome?: {
      declarativeNetRequest?: {
        updateDynamicRules?: (rules: {
          removeRuleIds: number[]
          addRules: Array<Record<string, unknown>>
        }) => Promise<void>
      }
    }
  }

  const chromeApi = (window as ChromeWithDeclarativeNetRequest).chrome
  const updateDynamicRules = chromeApi?.declarativeNetRequest?.updateDynamicRules
  if (typeof updateDynamicRules === 'function') {
    const RULE_ID = 1002
    updateDynamicRules({
      removeRuleIds: [RULE_ID],
      addRules: [
        {
          id: RULE_ID,
          priority: 1,
          action: {
            type: 'modifyHeaders',
            requestHeaders: [
              {
                header: 'Referer',
                operation: 'set',
                value: 'https://finance.sina.com.cn',
              },
            ],
          },
          condition: {
            urlFilter: '*://*.sinajs.cn/*',
            resourceTypes: ['xmlhttprequest'],
          },
        },
      ],
    })
      .then(() => {
        sinaHeaderRuleRegistered = true
      })
      .catch((err: unknown) => {
        console.warn('新浪行情请求头规则注册失败，将继续使用缓存数据:', err)
      })
  }
}

// 模拟数据波动
function simulateFluctuations() {
  goldData.value = simulateGoldFluctuations(goldData.value)
}

// 抓取新浪真实金价
let requestController: AbortController | null = null
let consecutiveFailures = 0
let lastFailureLogAt = 0

async function fetchSinaGoldPrices() {
  requestController?.abort()
  const controller = new AbortController()
  requestController = controller

  try {
    const text = await fetchWithRetry<string>(
      'https://hq.sinajs.cn/list=gds_AU9999,gds_AUTD,hf_XAU',
      {
        signal: controller.signal,
        credentials: 'omit',
        cache: 'no-store',
      },
      { responseType: 'text', timeout: 5000 },
    )

    const updates = parseSinaGoldPrices(text)
    if (Object.keys(updates).length === 0) {
      throw new Error('No valid gold prices in response')
    }
    goldData.value = applyGoldPriceUpdates(goldData.value, updates)
    consecutiveFailures = 0
    return true
  } catch (error: unknown) {
    if (controller.signal.aborted) {
      return false
    }
    consecutiveFailures += 1
    const now = Date.now()
    if (now - lastFailureLogAt > 300000) {
      lastFailureLogAt = now
      console.warn('新浪行情暂时不可用，已切换到缓存/模拟数据:', error)
    }
    simulateFluctuations()
    return false
  }
}

// 定时更新
let timer: number | undefined
let lifecycleToken = 0

function getNextUpdateDelay() {
  if (apiSource.value !== 'sina' || consecutiveFailures === 0) return 15000
  return Math.min(300000, 15000 * 2 ** Math.min(consecutiveFailures, 4))
}

function scheduleNextUpdate(token: number, delay: number) {
  timer = window.setTimeout(async () => {
    timer = undefined
    await updateMarketData()
    if (token === lifecycleToken) {
      scheduleNextUpdate(token, getNextUpdateDelay())
    }
  }, delay)
}

function startUpdateTimer() {
  stopUpdateTimer()
  const token = lifecycleToken
  void updateMarketData().then(() => {
    if (token === lifecycleToken) {
      scheduleNextUpdate(token, getNextUpdateDelay())
    }
  })
}

function stopUpdateTimer() {
  lifecycleToken += 1
  requestController?.abort()
  requestController = null
  if (timer !== undefined) {
    window.clearTimeout(timer)
    timer = undefined
  }
}

async function updateMarketData() {
  if (isPreview) return false
  if (apiSource.value === 'sina') {
    return fetchSinaGoldPrices()
  } else {
    simulateFluctuations()
    consecutiveFailures = 0
    return true
  }
}

// 监听 API 源配置切换，立即刷新
watch([apiSource, isPageVisible], () => {
  if (isPreview) return
  apiSource.value = sanitizeApiSource(apiSource.value)
  if (isPageVisible.value) {
    startUpdateTimer()
  } else {
    stopUpdateTimer()
  }
})

function normalizeHoldings() {
  holdingsWeight.value = sanitizePositiveNumber(holdingsWeight.value, 0)
  holdingsBuyPrice.value = sanitizePositiveNumber(holdingsBuyPrice.value, 0)
}

onMounted(() => {
  if (isPreview) return
  registerSinaHeaderRule()
  if (isPageVisible.value) startUpdateTimer()
})

onUnmounted(() => {
  stopUpdateTimer()
})

// 迷你折线图 SVG 生成
function getSvgPath(history: number[]): string {
  const safeHistory = history.filter((value) => Number.isFinite(value))
  if (safeHistory.length < 2) return ''
  const min = Math.min(...safeHistory)
  const max = Math.max(...safeHistory)
  const range = max - min || 1

  const width = 70
  const height = 18
  const points = safeHistory.map((val, idx) => {
    const x = (idx / (safeHistory.length - 1)) * width
    const y = height - ((val - min) / range) * height
    return `${x},${y}`
  })
  return `M ${points.join(' L ')}`
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @dblclick="showDetail = true">
    <article class="gold-widget" :class="[`gold-widget-${layoutSize}`]">
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 紧凑尺寸 -->
        <template #1x1>
          <div class="gold-tile-1x1" :class="activeItem.changePercent >= 0 ? 'up' : 'down'">
            <div class="gold-title-sm">{{ activeItem.name.split('(')[0] }}</div>
            <div class="gold-price-sm">{{ activeItem.price.toFixed(1) }}</div>
            <div class="gold-pct-sm">
              {{ activeItem.changePercent >= 0 ? '+' : '' }}{{ activeItem.changePercent }}%
            </div>
          </div>
        </template>

        <!-- 1x2 扁长尺寸 -->
        <template #1x2>
          <div class="gold-tile-1x2">
            <div
              v-for="item in goldData.slice(0, 2)"
              :key="item.id"
              class="gold-sub-item"
              :class="item.changePercent >= 0 ? 'up' : 'down'"
            >
              <span class="sub-name">{{ item.id }}</span>
              <span class="sub-price">{{ item.price.toFixed(1) }}</span>
              <span class="sub-pct"
                >{{ item.changePercent >= 0 ? '+' : '' }}{{ item.changePercent }}%</span
              >
            </div>
          </div>
        </template>

        <!-- 2x1 窄高尺寸 -->
        <template #2x1>
          <div class="gold-tile-2x1">
            <div
              v-for="item in goldData"
              :key="item.id"
              class="gold-row"
              :class="item.changePercent >= 0 ? 'up' : 'down'"
            >
              <div class="row-meta">
                <span class="row-name">{{ item.name.split('(')[0] }}</span>
              </div>
              <div class="row-values">
                <span class="row-price">{{ item.price.toFixed(1) }}</span>
                <span class="row-pct"
                  >{{ item.changePercent >= 0 ? '+' : '' }}{{ item.changePercent }}%</span
                >
              </div>
            </div>
          </div>
        </template>

        <!-- 2x2 标准尺寸 -->
        <template #2x2>
          <div class="gold-tile-2x2">
            <header class="widget-header">
              <span class="header-tag">实时金价看板</span>
              <button class="settings-btn" @click.stop="showDetail = true">
                <span class="material-symbols-outlined">settings</span>
              </button>
            </header>

            <div class="prices-container">
              <div
                v-for="item in goldData"
                :key="item.id"
                class="price-card"
                :class="item.changePercent >= 0 ? 'up' : 'down'"
              >
                <div class="card-left">
                  <span class="card-name">{{ item.name }}</span>
                  <span class="card-price"
                    >{{ item.price.toFixed(2) }}
                    <small class="unit">{{ item.unit.split('/')[1] }}</small></span
                  >
                </div>
                <div class="card-right">
                  <svg class="mini-chart" viewBox="0 0 70 18">
                    <path
                      :d="getSvgPath(item.history)"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                    />
                  </svg>
                  <span class="card-pct">
                    {{ item.changePercent >= 0 ? '+' : '' }}{{ item.changePercent }}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 2x4 完整宽磁贴尺寸 -->
        <template #2x4>
          <div class="gold-tile-2x4">
            <!-- 左半部分：市场价格看板 -->
            <div class="panel-left">
              <header class="section-header">
                <span>金价行情</span>
                <button class="settings-btn-inline" @click.stop="showDetail = true">
                  <span class="material-symbols-outlined">edit</span>
                </button>
              </header>
              <div class="prices-list-full">
                <div
                  v-for="item in goldData"
                  :key="item.id"
                  class="full-price-row"
                  :class="item.changePercent >= 0 ? 'up' : 'down'"
                >
                  <div class="full-name-col">
                    <span class="main-name">{{ item.name }}</span>
                    <span class="code-sub">{{ item.code }}</span>
                  </div>
                  <svg class="full-chart-svg" viewBox="0 0 70 18">
                    <path
                      :d="getSvgPath(item.history)"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                    />
                  </svg>
                  <div class="full-val-col">
                    <span class="main-price">{{ item.price.toFixed(2) }}</span>
                    <span class="main-pct"
                      >{{ item.changePercent >= 0 ? '+' : '' }}{{ item.changePercent }}%</span
                    >
                  </div>
                </div>
              </div>
            </div>

            <!-- 右半部分：黄金资产计算器 -->
            <div class="panel-right">
              <header class="section-header">
                <span>资产估值计算器 (基于 Au9999)</span>
              </header>
              <div class="calculator-box">
                <div class="calc-row-inputs">
                  <div class="calc-field">
                    <label>持有重量 (克)</label>
                    <input
                      v-model.number="holdingsWeight"
                      type="number"
                      min="0"
                      step="0.01"
                      class="calc-input"
                      placeholder="持仓克数"
                      @change="normalizeHoldings"
                    />
                  </div>
                  <div class="calc-field">
                    <label>买入均价 (元/克)</label>
                    <input
                      v-model.number="holdingsBuyPrice"
                      type="number"
                      min="0"
                      step="0.01"
                      class="calc-input"
                      placeholder="持仓均价"
                      @change="normalizeHoldings"
                    />
                  </div>
                </div>
                <div class="calc-results">
                  <div class="result-item">
                    <span class="result-label">当前总估值</span>
                    <span class="result-val highlight">¥{{ currentValuation }}</span>
                  </div>
                  <div class="result-item">
                    <span class="result-label">累计净收益</span>
                    <span class="result-val" :class="totalProfit >= 0 ? 'up' : 'down'">
                      {{ totalProfit >= 0 ? '+' : '' }}¥{{ totalProfit }}
                      <small class="rate"
                        >({{ profitRate >= 0 ? '+' : '' }}{{ profitRate }}%)</small
                      >
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- 设置与计算器管理抽屉 -->
    <WidgetPanel v-model:show="showDetail" title="今日金价设置面板" type="horizontal">
      <main class="modal-layout">
        <section class="modal-left-pane">
          <div class="panel-section">
            <h3 class="section-title">数据接口源</h3>
            <div class="form-group">
              <select v-model="apiSource" class="form-select">
                <option value="simulated">模拟金价接口 (用于演示)</option>
                <option value="sina">新浪金价接口 (真实行情，需Referer)</option>
              </select>
              <p class="section-desc">若真实数据无法刷新，请确认已允许扩展获取新浪接口权限。</p>
            </div>
          </div>

          <div class="panel-section">
            <h3 class="section-title">我的黄金持仓</h3>
            <div class="form-group">
              <label class="form-label">持仓重量 (克)</label>
              <input
                v-model.number="holdingsWeight"
                type="number"
                min="0"
                step="0.01"
                class="form-input"
                placeholder="输入持有克数"
                @change="normalizeHoldings"
              />
            </div>
            <div class="form-group">
              <label class="form-label">买入均价 (元/克)</label>
              <input
                v-model.number="holdingsBuyPrice"
                type="number"
                min="0"
                step="0.01"
                class="form-input"
                placeholder="输入买入平均单价"
                @change="normalizeHoldings"
              />
            </div>
          </div>
        </section>

        <section class="modal-right-pane">
          <div class="panel-section">
            <h3 class="section-title">资产实时估值报告</h3>
            <div class="valuation-card">
              <div class="val-header">黄金资产统计汇总</div>
              <div class="val-body">
                <div class="val-row">
                  <span>持有总重</span>
                  <strong>{{ safeHoldingsWeight }} 克</strong>
                </div>
                <div class="val-row">
                  <span>买入总成本</span>
                  <strong>¥{{ (safeHoldingsWeight * safeHoldingsBuyPrice).toFixed(2) }}</strong>
                </div>
                <div class="val-row">
                  <span>当前金价(Au9999)</span>
                  <strong>¥{{ activeItem.price.toFixed(2) }}/克</strong>
                </div>
                <div class="val-row border-top">
                  <span>当前资产总价值</span>
                  <span class="value-highlight">¥{{ currentValuation }}</span>
                </div>
                <div class="val-row">
                  <span>预计盈亏</span>
                  <span class="profit-val" :class="totalProfit >= 0 ? 'up' : 'down'">
                    {{ totalProfit >= 0 ? '+' : '' }}¥{{ totalProfit }}
                    <small>({{ profitRate >= 0 ? '+' : '' }}{{ profitRate }}%)</small>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </WidgetPanel>
  </WidgetShell>
</template>

<style scoped>
.gold-widget {
  width: 100%;
  height: 100%;
  padding: 12px;
  box-sizing: border-box;
  color: #f3f4f6;
  background: linear-gradient(135deg, rgba(26, 22, 12, 0.75) 0%, rgba(17, 14, 8, 0.85) 100%);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 16px;
  overflow: hidden;
}

/* 红色表示上涨，绿色表示下跌 */
.up {
  color: #ef4444 !important;
}
.down {
  color: #22c55e !important;
}

/* 1x1 */
.gold-tile-1x1 {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
}
.gold-title-sm {
  font-size: 11px;
  opacity: 0.7;
}
.gold-price-sm {
  font-size: 20px;
  font-weight: 700;
  margin: 2px 0;
}
.gold-pct-sm {
  font-size: 11px;
  font-weight: 500;
}

/* 1x2 */
.gold-tile-1x2 {
  display: flex;
  justify-content: space-around;
  align-items: center;
  height: 100%;
}
.gold-sub-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.sub-name {
  font-size: 10px;
  opacity: 0.6;
}
.sub-price {
  font-size: 16px;
  font-weight: 700;
  margin: 2px 0;
}
.sub-pct {
  font-size: 11px;
}

/* 2x1 */
.gold-tile-2x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  height: 100%;
  padding: 4px 0;
}
.gold-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}
.gold-row:last-child {
  border-bottom: none;
}
.row-name {
  font-size: 12px;
  opacity: 0.8;
}
.row-price {
  font-size: 13px;
  font-weight: 600;
  margin-right: 8px;
}
.row-pct {
  font-size: 11px;
  display: inline-block;
  min-width: 48px;
  text-align: right;
}

/* 2x2 */
.gold-tile-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.widget-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.header-tag {
  font-size: 12px;
  font-weight: 600;
  color: #fbbf24;
}
.settings-btn {
  background: none;
  border: none;
  color: #9ca3af;
  cursor: pointer;
  padding: 0;
  display: flex;
  align-items: center;
}
.settings-btn:hover {
  color: #fbbf24;
}
.prices-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  overflow-y: auto;
}
.price-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.03);
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}
.card-left {
  display: flex;
  flex-direction: column;
}
.card-name {
  font-size: 12px;
  opacity: 0.8;
}
.card-price {
  font-size: 15px;
  font-weight: 700;
  margin-top: 2px;
}
.unit {
  font-size: 10px;
  opacity: 0.5;
  font-weight: normal;
}
.card-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}
.mini-chart {
  width: 70px;
  height: 18px;
  opacity: 0.85;
}
.card-pct {
  font-size: 12px;
  font-weight: 600;
}

/* 2x4 */
.gold-tile-2x4 {
  display: flex;
  height: 100%;
  gap: 16px;
}
.panel-left,
.panel-right {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  font-weight: 600;
  color: #fbbf24;
  margin-bottom: 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding-bottom: 4px;
}
.settings-btn-inline {
  background: none;
  border: none;
  color: #9ca3af;
  cursor: pointer;
  font-size: 16px;
}
.settings-btn-inline:hover {
  color: #fbbf24;
}
.prices-list-full {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  overflow-y: auto;
}
.full-price-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.03);
  padding: 8px 12px;
  border-radius: 8px;
}
.full-name-col {
  display: flex;
  flex-direction: column;
  width: 100px;
}
.main-name {
  font-size: 12px;
  font-weight: 500;
}
.code-sub {
  font-size: 9px;
  opacity: 0.5;
}
.full-chart-svg {
  width: 70px;
  height: 18px;
}
.full-val-col {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.main-price {
  font-size: 14px;
  font-weight: 700;
}
.main-pct {
  font-size: 11px;
}

/* 计算器 */
.calculator-box {
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: rgba(251, 191, 36, 0.03);
  border: 1px solid rgba(251, 191, 36, 0.1);
  padding: 10px;
  border-radius: 8px;
  flex: 1;
  justify-content: center;
}
.calc-row-inputs {
  display: flex;
  gap: 8px;
}
.calc-field {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.calc-field label {
  font-size: 10px;
  opacity: 0.7;
}
.calc-input {
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  padding: 4px 8px;
  color: #fff;
  font-size: 12px;
}
.calc-input:focus {
  border-color: #fbbf24;
  outline: none;
}
.calc-results {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-top: 1px dashed rgba(255, 255, 255, 0.1);
  padding-top: 8px;
}
.result-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.result-label {
  font-size: 11px;
  opacity: 0.8;
}
.result-val {
  font-size: 13px;
  font-weight: 700;
}
.result-val.highlight {
  color: #fbbf24;
}
.rate {
  font-size: 9px;
  margin-left: 2px;
}

/* 模态框布局 */
.modal-layout {
  display: flex;
  gap: 24px;
  padding: 12px;
  color: #fff;
}
.modal-left-pane {
  flex: 1.2;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.modal-right-pane {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.panel-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #fbbf24;
  border-left: 3px solid #fbbf24;
  padding-left: 8px;
  margin: 0;
}
.section-desc {
  font-size: 11px;
  color: #9ca3af;
  margin: 4px 0 0 0;
}
.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.form-label {
  font-size: 12px;
  opacity: 0.8;
}
.form-select,
.form-input {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 8px 12px;
  color: #fff;
  font-size: 13px;
}
.form-select:focus,
.form-input:focus {
  border-color: #fbbf24;
  outline: none;
}
.form-select option {
  background: #1f2937;
  color: #fff;
}

/* 估值卡片 */
.valuation-card {
  background: linear-gradient(135deg, rgba(251, 191, 36, 0.08) 0%, rgba(251, 191, 36, 0.02) 100%);
  border: 1px solid rgba(251, 191, 36, 0.15);
  border-radius: 12px;
  padding: 16px;
}
.val-header {
  font-size: 13px;
  font-weight: 600;
  color: #fbbf24;
  margin-bottom: 12px;
}
.val-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.val-row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
}
.border-top {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-top: 10px;
}
.value-highlight {
  font-size: 16px;
  font-weight: 700;
  color: #fbbf24;
}
.profit-val {
  font-weight: 700;
}
</style>
