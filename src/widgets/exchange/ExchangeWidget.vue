<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useDialogFocus } from '../../components/itab/useDialogFocus'
import { useWidgetStorage } from '../../composables/useWidgetStorage'
import { useWidgetContext } from '../../composables/useWidgetRuntime'
import {
  CURRENCIES,
  FALLBACK_USD_RATES,
  convertCurrency,
  fetchLatestUsdRates,
  formatConvertedAmount,
  formatExchangeRate,
  getCurrencyByCode,
  isRatesStale,
  type ExchangeCacheState,
} from './exchangeEngine'

defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '汇率换算'
const isPreview = useWidgetContext()?.preview ?? false

const state = useWidgetStorage<ExchangeCacheState>('itab-exchange-widget', {
  baseCode: 'USD',
  targetCode: 'CNY',
  amount: 100,
  rates: { ...FALLBACK_USD_RATES },
  updatedAt: 0,
  isLive: false,
})

const showDetail = ref(false)
const isRefreshing = ref(false)
const refreshError = ref('')
const copied = ref(false)
const { dialogRef, handleDialogKeydown } = useDialogFocus(showDetail)
let copyTimer: ReturnType<typeof setTimeout> | undefined
let requestController: AbortController | undefined

const baseCurrency = computed(() => getCurrencyByCode(state.value.baseCode))
const targetCurrency = computed(() => getCurrencyByCode(state.value.targetCode))

const unitRate = computed(() =>
  convertCurrency(1, state.value.baseCode, state.value.targetCode, state.value.rates),
)
const unitRateText = computed(() => formatExchangeRate(unitRate.value))

const convertedValue = computed(() =>
  convertCurrency(
    state.value.amount,
    state.value.baseCode,
    state.value.targetCode,
    state.value.rates,
  ),
)
const convertedText = computed(() =>
  formatConvertedAmount(convertedValue.value, state.value.targetCode),
)

const boardRows = computed(() => {
  const candidates = ['USD', 'EUR', 'JPY', 'HKD', 'GBP', 'CNY']
  return candidates
    .filter((code) => code !== state.value.baseCode)
    .slice(0, 4)
    .map((code) => {
      const info = getCurrencyByCode(code)
      const rate = convertCurrency(1, state.value.baseCode, code, state.value.rates)
      return {
        ...info,
        rateText: formatExchangeRate(rate),
      }
    })
})

const allCurrencyRows = computed(() =>
  CURRENCIES.filter((c) => c.code !== state.value.baseCode).map((c) => {
    const rate = convertCurrency(1, state.value.baseCode, c.code, state.value.rates)
    const converted = convertCurrency(
      state.value.amount,
      state.value.baseCode,
      c.code,
      state.value.rates,
    )
    return {
      ...c,
      rateText: formatExchangeRate(rate),
      convertedText: formatConvertedAmount(converted, c.code),
    }
  }),
)

const statusLabel = computed(() => {
  if (!state.value.isLive || !state.value.updatedAt) return '离线参考汇率'
  const date = new Date(state.value.updatedAt)
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `实时汇率 · ${hh}:${mm}`
})

async function refreshRates(silent = false) {
  if (isPreview || isRefreshing.value) return
  isRefreshing.value = true
  requestController?.abort()
  const controller = new AbortController()
  requestController = controller
  if (!silent) refreshError.value = ''
  try {
    const latest = await fetchLatestUsdRates(controller.signal)
    state.value = {
      ...state.value,
      rates: latest,
      updatedAt: Date.now(),
      isLive: true,
    }
    refreshError.value = ''
  } catch {
    if (!controller.signal.aborted && !silent) {
      refreshError.value = '网络暂不可用，当前显示离线参考汇率'
    }
  } finally {
    if (requestController === controller) {
      requestController = undefined
      isRefreshing.value = false
    }
  }
}

function swapCurrencies() {
  const prevBase = state.value.baseCode
  state.value = {
    ...state.value,
    baseCode: state.value.targetCode,
    targetCode: prevBase,
  }
}

function setQuickAmount(val: number) {
  state.value = {
    ...state.value,
    amount: val,
  }
}

function handleAmountInput(event: Event) {
  const raw = Number((event.target as HTMLInputElement).value)
  state.value = {
    ...state.value,
    amount: Number.isFinite(raw) && raw >= 0 ? raw : 0,
  }
}

function selectTargetCurrency(code: string) {
  state.value = {
    ...state.value,
    targetCode: code,
  }
}

async function copyResult() {
  const summary = `${state.value.amount} ${state.value.baseCode} = ${convertedText.value} ${state.value.targetCode}`
  try {
    await navigator.clipboard?.writeText(summary)
    copied.value = true
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    // Ignore clipboard permission errors in restricted contexts
  }
}

function openDetail() {
  showDetail.value = true
  if (isRatesStale(state.value.updatedAt)) {
    void refreshRates(true)
  }
}

function closeDetail() {
  showDetail.value = false
}

onMounted(() => {
  if (isPreview) return
  if (isRatesStale(state.value.updatedAt)) {
    void refreshRates(true)
  }
})

onBeforeUnmount(() => {
  requestController?.abort()
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @click="openDetail">
    <article
      class="exchange-card"
      :class="`exchange-size-${layoutSize}`"
      :aria-label="`${title}：1 ${baseCurrency.code} = ${unitRateText} ${targetCurrency.code}`"
    >
      <div class="exchange-glow" aria-hidden="true" />

      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 极简汇率卡 -->
        <template #1x1>
          <div class="ex-tile-1x1">
            <span class="ex-pair-badge">{{ baseCurrency.code }}/{{ targetCurrency.code }}</span>
            <strong class="ex-rate-1x1">{{ unitRateText }}</strong>
          </div>
        </template>

        <!-- 1x2 横向单行汇率 -->
        <template #1x2>
          <div class="ex-tile-1x2">
            <div class="ex-1x2-top">
              <span class="ex-pair-title">
                {{ baseCurrency.flag }} {{ baseCurrency.code }} → {{ targetCurrency.flag }}
                {{ targetCurrency.code }}
              </span>
              <span class="ex-live-dot" :class="{ 'is-live': state.isLive }" />
            </div>
            <div class="ex-1x2-val">
              <span class="ex-eq">1 {{ baseCurrency.code }} =</span>
              <strong>{{ unitRateText }}</strong>
              <span class="ex-unit">{{ targetCurrency.code }}</span>
            </div>
          </div>
        </template>

        <!-- 2x1 竖排汇率 -->
        <template #2x1>
          <div class="ex-tile-2x1">
            <span class="ex-2x1-code">{{ baseCurrency.code }}</span>
            <span class="material-symbols-outlined ex-2x1-arrow" aria-hidden="true"> south </span>
            <strong class="ex-2x1-rate">{{ unitRateText }}</strong>
            <span class="ex-2x1-code is-target">{{ targetCurrency.code }}</span>
          </div>
        </template>

        <!-- 2x2 主汇率 + 常用货币速览 -->
        <template #2x2>
          <div class="ex-tile-2x2">
            <div class="ex-2x2-head">
              <span class="ex-card-label">汇率换算</span>
              <span class="ex-pair-chip">{{ baseCurrency.code }}/{{ targetCurrency.code }}</span>
            </div>
            <div class="ex-2x2-main">
              <strong class="ex-rate-lg">{{ unitRateText }}</strong>
              <span class="ex-rate-sub">
                1 {{ baseCurrency.name }} ≈ {{ unitRateText }} {{ targetCurrency.name }}
              </span>
            </div>
            <div class="ex-2x2-list">
              <div v-for="row in boardRows.slice(0, 2)" :key="row.code" class="ex-mini-row">
                <span>{{ row.flag }} {{ row.code }}</span>
                <strong>{{ row.rateText }}</strong>
              </div>
            </div>
          </div>
        </template>

        <!-- 2x4 左侧换算金额 + 右侧多币种看板 -->
        <template #2x4>
          <div class="ex-tile-2x4">
            <div class="ex-2x4-left">
              <div class="ex-2x2-head">
                <span class="ex-card-label">汇率换算</span>
                <span class="ex-pair-chip">{{ state.isLive ? '实时' : '参考' }}</span>
              </div>
              <div class="ex-2x4-amount">{{ state.amount }} {{ baseCurrency.code }} =</div>
              <strong class="ex-rate-xl"> {{ targetCurrency.symbol }}{{ convertedText }} </strong>
              <span class="ex-rate-sub">
                1 {{ baseCurrency.code }} = {{ unitRateText }} {{ targetCurrency.code }}
              </span>
            </div>
            <div class="ex-2x4-right">
              <div v-for="row in boardRows" :key="row.code" class="ex-board-row">
                <span class="ex-board-code">{{ row.flag }} {{ row.code }}</span>
                <strong class="ex-board-val">{{ row.rateText }}</strong>
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- 汇率详情与计算弹窗 -->
    <Teleport to="body">
      <Transition name="ex-modal-fade">
        <div
          v-if="showDetail"
          class="ex-modal-overlay"
          @click.self="closeDetail"
          @keydown.esc.stop="closeDetail"
          @keydown="handleDialogKeydown"
        >
          <section
            ref="dialogRef"
            class="ex-modal-panel"
            role="dialog"
            aria-modal="true"
            aria-label="汇率换算详情"
            tabindex="-1"
          >
            <header class="ex-modal-header">
              <div class="ex-modal-title-group">
                <span class="material-symbols-outlined ex-modal-icon" aria-hidden="true">
                  currency_exchange
                </span>
                <div>
                  <h2 class="ex-modal-title">汇率换算</h2>
                  <p class="ex-modal-status">{{ statusLabel }}</p>
                </div>
              </div>
              <div class="ex-modal-actions">
                <button
                  type="button"
                  class="ex-action-btn"
                  :disabled="isRefreshing"
                  aria-label="刷新汇率"
                  @click="refreshRates(false)"
                >
                  <span
                    class="material-symbols-outlined"
                    :class="{ 'is-spinning': isRefreshing }"
                    aria-hidden="true"
                  >
                    refresh
                  </span>
                  <span>{{ isRefreshing ? '更新中' : '刷新' }}</span>
                </button>
                <button
                  type="button"
                  class="ex-close-btn"
                  aria-label="关闭弹窗"
                  data-dialog-initial-focus
                  @click="closeDetail"
                >
                  <span class="material-symbols-outlined">close</span>
                </button>
              </div>
            </header>

            <p v-if="refreshError" class="ex-error-banner">{{ refreshError }}</p>

            <div class="ex-converter-box">
              <div class="ex-field-group">
                <label class="ex-field-label" for="ex-amount-input">兑换金额</label>
                <div class="ex-input-row">
                  <select v-model="state.baseCode" class="ex-select" aria-label="源货币">
                    <option v-for="c in CURRENCIES" :key="c.code" :value="c.code">
                      {{ c.flag }} {{ c.code }} · {{ c.name }}
                    </option>
                  </select>
                  <input
                    id="ex-amount-input"
                    type="number"
                    min="0"
                    step="any"
                    class="ex-number-input"
                    :value="state.amount"
                    aria-label="兑换金额"
                    @input="handleAmountInput"
                  />
                </div>
              </div>

              <div class="ex-swap-row">
                <button
                  type="button"
                  class="ex-swap-btn"
                  aria-label="互换货币"
                  @click="swapCurrencies"
                >
                  <span class="material-symbols-outlined" aria-hidden="true">swap_vert</span>
                </button>
                <span class="ex-unit-hint">
                  1 {{ baseCurrency.code }} = {{ unitRateText }} {{ targetCurrency.code }}
                </span>
              </div>

              <div class="ex-field-group">
                <label class="ex-field-label" for="ex-target-select">目标货币</label>
                <div class="ex-input-row">
                  <select
                    id="ex-target-select"
                    v-model="state.targetCode"
                    class="ex-select"
                    aria-label="目标货币"
                  >
                    <option v-for="c in CURRENCIES" :key="c.code" :value="c.code">
                      {{ c.flag }} {{ c.code }} · {{ c.name }}
                    </option>
                  </select>
                  <button
                    type="button"
                    class="ex-result-display"
                    :title="copied ? '已复制' : '点击复制结果'"
                    @click="copyResult"
                  >
                    <strong>{{ targetCurrency.symbol }} {{ convertedText }}</strong>
                    <span class="ex-copy-tag">{{ copied ? '已复制' : '复制' }}</span>
                  </button>
                </div>
              </div>

              <div class="ex-quick-amounts">
                <button
                  v-for="preset in [1, 100, 1000, 10000]"
                  :key="preset"
                  type="button"
                  class="ex-preset-chip"
                  :class="{ 'is-active': state.amount === preset }"
                  @click="setQuickAmount(preset)"
                >
                  {{ preset.toLocaleString('zh-CN') }}
                </button>
              </div>
            </div>

            <div class="ex-table-wrap">
              <h3 class="ex-section-title">常用货币换算（以 {{ baseCurrency.name }} 为基准）</h3>
              <div class="ex-currency-grid">
                <button
                  v-for="item in allCurrencyRows"
                  :key="item.code"
                  type="button"
                  class="ex-currency-cell"
                  :class="{ 'is-selected': item.code === state.targetCode }"
                  @click="selectTargetCurrency(item.code)"
                >
                  <span class="ex-cell-name"
                    >{{ item.flag }} {{ item.code }} · {{ item.name }}</span
                  >
                  <span class="ex-cell-val">{{ item.symbol }}{{ item.convertedText }}</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </WidgetShell>
</template>

<style scoped>
.exchange-card {
  position: relative;
  width: 100%;
  height: 100%;
  background: linear-gradient(145deg, #0f172a 0%, #0b2228 58%, #071418 100%);
  color: #f8fafc;
  cursor: pointer;
  user-select: none;
  overflow: hidden;
}

.exchange-glow {
  position: absolute;
  inset: -20%;
  background: radial-gradient(circle at 82% 18%, rgba(16, 185, 129, 0.24), transparent 52%);
  pointer-events: none;
}

.exchange-card :deep(.widget-layout) {
  position: relative;
  z-index: 1;
}

.exchange-card.exchange-size-1x2 :deep(.widget-layout) {
  padding: 10px 14px;
}

.exchange-card.exchange-size-2x1 :deep(.widget-layout) {
  padding: 12px 8px;
}

.exchange-card.exchange-size-2x2 :deep(.widget-layout) {
  padding: 14px;
}

.exchange-card.exchange-size-2x4 :deep(.widget-layout) {
  padding: 16px 18px;
}

/* 1x1 */
.ex-tile-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  height: 100%;
}

.ex-pair-badge {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #6ee7b7;
  background: rgba(16, 185, 129, 0.16);
  padding: 2px 6px;
  border-radius: 999px;
}

.ex-rate-1x1 {
  font-size: 18px;
  font-weight: 700;
  color: #ffffff;
  font-variant-numeric: tabular-nums;
}

/* 1x2 */
.ex-tile-1x2 {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
}

.ex-1x2-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.ex-pair-title {
  font-size: 12px;
  font-weight: 600;
  color: rgba(226, 232, 240, 0.88);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ex-live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #64748b;
  flex-shrink: 0;
}

.ex-live-dot.is-live {
  background: #10b981;
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.7);
}

.ex-1x2-val {
  display: flex;
  align-items: baseline;
  gap: 5px;
  font-variant-numeric: tabular-nums;
}

.ex-1x2-val strong {
  font-size: 19px;
  font-weight: 700;
  color: #34d399;
}

.ex-eq,
.ex-unit {
  font-size: 11.5px;
  color: rgba(203, 213, 225, 0.75);
}

/* 2x1 */
.ex-tile-2x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  height: 100%;
}

.ex-2x1-code {
  font-size: 13px;
  font-weight: 700;
  color: #cbd5e1;
}

.ex-2x1-code.is-target {
  color: #6ee7b7;
}

.ex-2x1-arrow {
  font-size: 16px;
  color: rgba(148, 163, 184, 0.75);
}

.ex-2x1-rate {
  font-size: 16px;
  font-weight: 700;
  color: #ffffff;
  font-variant-numeric: tabular-nums;
}

/* 2x2 */
.ex-tile-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  min-width: 0;
}

.ex-2x2-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ex-card-label {
  font-size: 12px;
  font-weight: 600;
  color: rgba(203, 213, 225, 0.8);
}

.ex-pair-chip {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.16);
  color: #6ee7b7;
}

.ex-2x2-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ex-rate-lg {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.1;
  color: #34d399;
  font-variant-numeric: tabular-nums;
}

.ex-rate-sub {
  font-size: 11.5px;
  color: rgba(203, 213, 225, 0.74);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ex-2x2-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.ex-mini-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: rgba(226, 232, 240, 0.88);
  font-variant-numeric: tabular-nums;
}

/* 2x4 */
.ex-tile-2x4 {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 16px;
  width: 100%;
  height: 100%;
  align-items: center;
}

.ex-2x4-left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  min-width: 0;
}

.ex-2x4-amount {
  margin-top: 6px;
  font-size: 13px;
  color: rgba(203, 213, 225, 0.82);
}

.ex-rate-xl {
  font-size: 26px;
  font-weight: 700;
  line-height: 1.15;
  color: #34d399;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ex-2x4-right {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 7px;
  padding-left: 14px;
  border-left: 1px solid rgba(255, 255, 255, 0.1);
}

.ex-board-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}

.ex-board-code {
  color: rgba(226, 232, 240, 0.86);
}

.ex-board-val {
  color: #ffffff;
  font-weight: 600;
}

/* 详情弹窗 */
.ex-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(3, 7, 18, 0.72);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.ex-modal-panel {
  width: min(640px, 100%);
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 22px;
  border-radius: 18px;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
  color: #f8fafc;
  overflow-y: auto;
  outline: none;
}

.ex-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.ex-modal-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ex-modal-icon {
  font-size: 24px;
  color: #34d399;
}

.ex-modal-title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}

.ex-modal-status {
  margin: 2px 0 0;
  font-size: 12px;
  color: rgba(148, 163, 184, 0.9);
}

.ex-modal-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ex-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(16, 185, 129, 0.35);
  background: rgba(16, 185, 129, 0.14);
  color: #6ee7b7;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.ex-action-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.ex-action-btn .material-symbols-outlined {
  font-size: 16px;
}

.is-spinning {
  animation: ex-spin 1s linear infinite;
}

@keyframes ex-spin {
  to {
    transform: rotate(360deg);
  }
}

.ex-close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: none;
  background: rgba(255, 255, 255, 0.08);
  color: #cbd5e1;
  cursor: pointer;
}

.ex-close-btn:hover {
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
}

.ex-error-banner {
  margin: 0;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(245, 158, 11, 0.3);
  color: #fcd34d;
  font-size: 12.5px;
}

.ex-converter-box {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.ex-field-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ex-field-label {
  font-size: 12px;
  color: rgba(148, 163, 184, 0.95);
}

.ex-input-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.ex-select,
.ex-number-input,
.ex-result-display {
  height: 40px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(15, 23, 42, 0.85);
  color: #f8fafc;
  font-size: 14px;
  box-sizing: border-box;
}

.ex-number-input {
  text-align: right;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.ex-result-display {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
  background: rgba(16, 185, 129, 0.1);
  border-color: rgba(16, 185, 129, 0.35);
}

.ex-result-display strong {
  color: #34d399;
  font-variant-numeric: tabular-nums;
}

.ex-copy-tag {
  font-size: 11px;
  color: rgba(167, 243, 208, 0.85);
}

.ex-swap-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ex-swap-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.08);
  color: #f8fafc;
  cursor: pointer;
}

.ex-swap-btn:hover {
  background: rgba(16, 185, 129, 0.2);
  border-color: rgba(16, 185, 129, 0.45);
}

.ex-unit-hint {
  font-size: 12.5px;
  color: rgba(203, 213, 225, 0.85);
  font-variant-numeric: tabular-nums;
}

.ex-quick-amounts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ex-preset-chip {
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.05);
  color: #cbd5e1;
  font-size: 12px;
  cursor: pointer;
}

.ex-preset-chip.is-active {
  background: rgba(16, 185, 129, 0.2);
  border-color: rgba(16, 185, 129, 0.5);
  color: #6ee7b7;
}

.ex-section-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: rgba(203, 213, 225, 0.9);
}

.ex-currency-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.ex-currency-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.03);
  color: #e2e8f0;
  font-size: 12.5px;
  cursor: pointer;
  text-align: left;
}

.ex-currency-cell:hover,
.ex-currency-cell.is-selected {
  background: rgba(16, 185, 129, 0.12);
  border-color: rgba(16, 185, 129, 0.4);
}

.ex-cell-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ex-cell-val {
  font-weight: 600;
  color: #34d399;
  font-variant-numeric: tabular-nums;
}

.ex-modal-fade-enter-active,
.ex-modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.ex-modal-fade-enter-from,
.ex-modal-fade-leave-to {
  opacity: 0;
}

@media (max-width: 560px) {
  .ex-input-row,
  .ex-currency-grid {
    grid-template-columns: 1fr;
  }
}
</style>
