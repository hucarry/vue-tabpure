<script setup lang="ts">
import { ref, computed } from 'vue'
import { convertTemperature } from '../../converters/tools'

const tempInput = ref(25)
const tempType = ref<'c' | 'f' | 'k'>('c')

const tempResultList = computed(() => convertTemperature(tempInput.value, tempType.value))
</script>

<template>
  <div class="pane-content pane-unit">
    <h3>温度转换</h3>
    <div class="unit-input-group">
      <input v-model.number="tempInput" type="number" class="unit-input" />
      <select v-model="tempType" class="unit-select">
        <option value="c">摄氏度 (°C)</option>
        <option value="f">华氏度 (°F)</option>
        <option value="k">开氏度 (K)</option>
      </select>
    </div>
    <div class="unit-results">
      <div v-for="res in tempResultList" :key="res.name" class="unit-result-item">
        <span class="unit-label">{{ res.name }}</span>
        <span class="unit-value">{{ res.value }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import './shared-styles.css';
</style>
