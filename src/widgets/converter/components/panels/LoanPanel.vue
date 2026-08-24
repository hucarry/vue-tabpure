<script setup lang="ts">
import { ref, computed } from 'vue'
import { calculateLoan } from '../../converters/loan'

const loanType = ref<'principal_interest' | 'principal'>('principal_interest')
const loanAmount = ref(100)
const loanTermYears = ref(30)
const loanRate = ref(4.2)

const loanResult = computed(() =>
  calculateLoan(loanType.value, loanAmount.value, loanTermYears.value, loanRate.value),
)
</script>

<template>
  <div class="pane-content pane-form">
    <h3>房贷计算器</h3>
    <div class="form-grid">
      <div class="form-group">
        <label>贷款类型</label>
        <div class="btn-group-toggle">
          <button
            :class="{ active: loanType === 'principal_interest' }"
            type="button"
            @click="loanType = 'principal_interest'"
          >
            等额本息
          </button>
          <button
            :class="{ active: loanType === 'principal' }"
            type="button"
            @click="loanType = 'principal'"
          >
            等额本金
          </button>
        </div>
      </div>

      <div class="form-group">
        <label>贷款金额 (万元)</label>
        <input v-model.number="loanAmount" type="number" min="0" class="form-input" />
      </div>

      <div class="form-group">
        <label>贷款期限 (年)</label>
        <input v-model.number="loanTermYears" type="number" min="1" class="form-input" />
      </div>

      <div class="form-group">
        <label>年利率 (%)</label>
        <input v-model.number="loanRate" type="number" step="0.01" min="0" class="form-input" />
      </div>
    </div>

    <div class="result-show-box">
      <div class="result-item">
        <span class="res-lbl">还款类型：</span>
        <span class="res-val">{{ loanResult.type }}</span>
      </div>
      <div class="result-item">
        <span class="res-lbl">月供：</span>
        <span class="res-val highlight">¥ {{ loanResult.monthlyPay }}</span>
      </div>
      <div class="result-item">
        <span class="res-lbl">总还款：</span>
        <span class="res-val">¥ {{ loanResult.totalRepay }}</span>
      </div>
      <div class="result-item">
        <span class="res-lbl">总利息：</span>
        <span class="res-val">¥ {{ loanResult.totalInterest }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import './shared-styles.css';
</style>
