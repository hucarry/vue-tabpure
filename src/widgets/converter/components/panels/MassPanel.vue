<script setup lang="ts">
import { ref, computed } from 'vue'
import { massUnits, convertGeneric } from '../../converters/unitRates'

const conversionInput = ref(1)
const activeUnit = ref('kg')

const convertedValues = computed(() =>
  convertGeneric(conversionInput.value, activeUnit.value, massUnits),
)
</script>

<template>
  <div class="pane-content pane-unit">
    <h3>质量单位换算</h3>
    <div class="unit-input-group">
      <input v-model.number="conversionInput" type="number" class="unit-input" />
      <select v-model="activeUnit" class="unit-select">
        <option v-for="(v, k) in massUnits" :key="k" :value="k">{{ v.name }}</option>
      </select>
    </div>
    <div class="unit-results">
      <div
        v-for="unit in convertedValues"
        :key="unit.key"
        class="unit-result-item"
        :class="{ active: activeUnit === unit.key }"
      >
        <span class="unit-label">{{ unit.name }}</span>
        <span class="unit-value">{{ unit.value }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import './shared-styles.css';
</style>
