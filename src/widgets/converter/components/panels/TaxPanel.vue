<script setup lang="ts">
import { ref, computed } from 'vue'
import { calculateTax } from '../../converters/tax'

const taxIncome = ref(15000)
const taxThreshold = ref(5000)
const taxInsurance = ref(2000)
const taxSpecialDeductions = ref(1500)

const taxResult = computed(() =>
  calculateTax(taxIncome.value, taxThreshold.value, taxInsurance.value, taxSpecialDeductions.value),
)
</script>

<template>
  <div class="pane-content pane-form">
    <h3>个税计算器</h3>
    <div class="form-grid">
      <div class="form-group">
        <label>税前月薪 (元)</label>
        <input v-model.number="taxIncome" type="number" min="0" class="form-input" />
      </div>

      <div class="form-group">
        <label>起征点 (元)</label>
        <input v-model.number="taxThreshold" type="number" min="0" class="form-input" />
      </div>

      <div class="form-group">
        <label>五险一金 (元)</label>
        <input v-model.number="taxInsurance" type="number" min="0" class="form-input" />
      </div>

      <div class="form-group">
        <label>专项扣除 (元)</label>
        <input v-model.number="taxSpecialDeductions" type="number" min="0" class="form-input" />
      </div>
    </div>

    <div class="result-show-box">
      <div class="result-item">
        <span class="res-lbl">个人所得税：</span>
        <span class="res-val highlight">¥ {{ taxResult.taxPaid }}</span>
      </div>
      <div class="result-item">
        <span class="res-lbl">税后月薪：</span>
        <span class="res-val highlight">¥ {{ taxResult.afterTax }}</span>
      </div>
      <div class="result-item">
        <span class="res-lbl">适用税率：</span>
        <span class="res-val">{{ taxResult.rate }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import './shared-styles.css';
</style>
