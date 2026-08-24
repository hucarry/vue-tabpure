<script setup lang="ts">
import { ref, computed } from 'vue'
import { numberToChinese } from '../../converters/tools'

const uppercaseInput = ref('12345.67')
const uppercaseOutput = computed(() => numberToChinese(uppercaseInput.value))
</script>

<template>
  <div class="pane-content pane-form">
    <h3>数字转大写</h3>
    <div class="form-group">
      <label>输入数字</label>
      <input v-model="uppercaseInput" type="text" class="form-input" />
    </div>

    <div class="result-show-box">
      <div class="result-item">
        <span class="res-lbl">大写：</span>
        <span class="res-val highlight tracking-wide">{{ uppercaseOutput }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import './shared-styles.css';
</style>
