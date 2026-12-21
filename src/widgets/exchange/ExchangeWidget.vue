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

<style scoped src="./ExchangeWidget.css"></style>
