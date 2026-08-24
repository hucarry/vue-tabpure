<script setup lang="ts">
import { ref, computed } from 'vue'
import { convertBase } from '../../converters/tools'

const baseInput = ref('10')
const baseInputType = ref<'dec' | 'bin' | 'oct' | 'hex'>('dec')

const baseResultList = computed(() => convertBase(baseInput.value, baseInputType.value))
</script>

<template>
  <div class="pane-content pane-unit">
    <h3>进制转换</h3>
    <div class="unit-input-group">
      <input v-model="baseInput" type="text" class="unit-input" />
      <select v-model="baseInputType" class="unit-select">
        <option value="dec">十进制</option>
        <option value="bin">二进制</option>
        <option value="oct">八进制</option>
        <option value="hex">十六进制</option>
      </select>
    </div>
    <div class="unit-results">
      <div v-for="res in baseResultList" :key="res.name" class="unit-result-item">
        <span class="unit-label">{{ res.name }}</span>
        <span class="unit-value">{{ res.value }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import './shared-styles.css';
</style>
