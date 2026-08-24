<script setup lang="ts">
import { ref, computed } from 'vue'
import { currencyRates, calculateExchangeRate } from '../../converters/unitRates'

const exchangeFrom = ref('USD')
const exchangeTo = ref('CNY')
const exchangeAmount = ref(100)

const exchangeResult = computed(() =>
  calculateExchangeRate(exchangeAmount.value, exchangeFrom.value, exchangeTo.value),
)

function swapCurrencies() {
  const temp = exchangeFrom.value
  exchangeFrom.value = exchangeTo.value
  exchangeTo.value = temp
}
</script>

<template>
  <div class="pane-content pane-form">
    <h3>汇率换算</h3>

    <div class="exchange-layout-row">
      <div class="exchange-col">
        <label>从</label>
        <input v-model.number="exchangeAmount" type="number" class="form-input" />
        <select v-model="exchangeFrom" class="form-select">
          <option v-for="(rate, code) in currencyRates" :key="code" :value="code">
            {{ code }}
          </option>
        </select>
      </div>

      <button type="button" class="swap-btn" @click="swapCurrencies">
        <span class="material-symbols-outlined swap-icon">swap_horiz</span>
      </button>

      <div class="exchange-col">
        <label>到</label>
        <div class="exchange-output-value">{{ exchangeResult }}</div>
        <select v-model="exchangeTo" class="form-select">
          <option v-for="(rate, code) in currencyRates" :key="code" :value="code">
            {{ code }}
          </option>
        </select>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import './shared-styles.css';

.exchange-layout-row {
  display: flex;
  align-items: center;
  gap: 24px;
  max-width: 600px;
  margin: 20px 0;
}

.exchange-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.exchange-col label {
  font-size: 12px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
}

.swap-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0;
  margin-top: 24px;
}

.swap-icon {
  font-size: 32px !important;
  color: #cbd5e1;
  transition: all 0.2s;
}

.swap-btn:hover .swap-icon {
  color: #2563eb;
}

.exchange-output-value {
  height: 40px;
  display: flex;
  align-items: center;
  padding: 0 12px;
  font-size: 18px;
  font-weight: 800;
  color: #10b981;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 10px;
}
</style>
