<script setup lang="ts">
import { ref, computed } from 'vue'
import { calculateBmi } from '../../converters/tools'

const bmiHeight = ref(175)
const bmiWeight = ref(70)

const bmiResult = computed(() => calculateBmi(bmiHeight.value, bmiWeight.value))
</script>

<template>
  <div class="pane-content pane-form">
    <h3>BMI 计算器</h3>
    <div class="form-grid">
      <div class="form-group">
        <label>身高 (cm)</label>
        <input v-model.number="bmiHeight" type="number" min="0" class="form-input" />
      </div>

      <div class="form-group">
        <label>体重 (kg)</label>
        <input v-model.number="bmiWeight" type="number" min="0" class="form-input" />
      </div>
    </div>

    <div class="result-show-box">
      <div class="result-item">
        <span class="res-lbl">BMI 指数：</span>
        <span class="res-val highlight">{{ bmiResult.val }}</span>
      </div>
      <div class="result-item">
        <span class="res-lbl">健康状况：</span>
        <span class="res-val" :style="{ color: bmiResult.color }">{{ bmiResult.status }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import './shared-styles.css';
</style>
