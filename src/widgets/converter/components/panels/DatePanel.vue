<script setup lang="ts">
import { ref, computed } from 'vue'
import { calculateDateResult } from '../../converters/tools'

const dateCalcMode = ref<'interval' | 'offset'>('interval')
const dateStart = ref(new Date().toISOString().split('T')[0] || '')
const dateEnd = ref(new Date().toISOString().split('T')[0] || '')
const dateOffsetDays = ref(100)

const dateResult = computed(() =>
  calculateDateResult(dateCalcMode.value, dateStart.value, dateEnd.value, dateOffsetDays.value),
)
</script>

<template>
  <div class="pane-content pane-form">
    <h3>日期计算器</h3>

    <div class="form-group">
      <label>计算模式</label>
      <div class="btn-group-toggle">
        <button
          :class="{ active: dateCalcMode === 'interval' }"
          type="button"
          @click="dateCalcMode = 'interval'"
        >
          日期间隔
        </button>
        <button
          :class="{ active: dateCalcMode === 'offset' }"
          type="button"
          @click="dateCalcMode = 'offset'"
        >
          日期偏移
        </button>
      </div>
    </div>

    <div v-if="dateCalcMode === 'interval'" class="form-grid">
      <div class="form-group">
        <label>开始日期</label>
        <input v-model="dateStart" type="date" class="form-input" />
      </div>

      <div class="form-group">
        <label>结束日期</label>
        <input v-model="dateEnd" type="date" class="form-input" />
      </div>
    </div>

    <div v-else class="form-grid">
      <div class="form-group">
        <label>基准日期</label>
        <input v-model="dateStart" type="date" class="form-input" />
      </div>

      <div class="form-group">
        <label>偏移天数</label>
        <input v-model.number="dateOffsetDays" type="number" class="form-input" />
      </div>
    </div>

    <div class="result-show-box">
      <div class="result-item">
        <span class="res-val highlight">{{ dateResult }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import './shared-styles.css';
</style>
