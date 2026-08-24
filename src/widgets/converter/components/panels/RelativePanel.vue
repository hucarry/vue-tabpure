<script setup lang="ts">
import { ref } from 'vue'
import { handleRelativeStep } from '../../converters/relatives'

const relativeExpression = ref('我')
const relativeResult = ref('自己')

function onRelativeInput(relation: string) {
  const res = handleRelativeStep(relativeExpression.value, relation)
  relativeExpression.value = res.expression
  relativeResult.value = res.result
}

function resetRelative() {
  relativeExpression.value = '我'
  relativeResult.value = '自己'
}
</script>

<template>
  <div class="pane-content pane-form">
    <h3>亲戚称呼计算器</h3>

    <div class="result-show-box">
      <div class="result-item">
        <span class="res-lbl">关系链：</span>
        <span class="res-val">{{ relativeExpression }}</span>
      </div>
      <div class="result-item">
        <span class="res-lbl">称呼：</span>
        <span class="res-val highlight">{{ relativeResult }}</span>
      </div>
    </div>

    <div class="relative-grid-buttons">
      <button type="button" class="btn-relative" @click="onRelativeInput('父')">父</button>
      <button type="button" class="btn-relative" @click="onRelativeInput('母')">母</button>
      <button type="button" class="btn-relative" @click="onRelativeInput('兄')">兄</button>
      <button type="button" class="btn-relative" @click="onRelativeInput('弟')">弟</button>

      <button type="button" class="btn-relative" @click="onRelativeInput('姐')">姐</button>
      <button type="button" class="btn-relative" @click="onRelativeInput('妹')">妹</button>
      <button type="button" class="btn-relative" @click="onRelativeInput('夫')">夫</button>
      <button type="button" class="btn-relative" @click="onRelativeInput('妻')">妻</button>

      <button type="button" class="btn-relative" @click="onRelativeInput('子')">子</button>
      <button type="button" class="btn-relative" @click="onRelativeInput('女')">女</button>
      <button type="button" class="btn-ctrl" @click="resetRelative()">重置</button>
      <button type="button" class="btn-ctrl" @click="onRelativeInput('DEL')">
        <span class="material-symbols-outlined">backspace</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
@import './shared-styles.css';

.relative-grid-buttons {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-top: 20px;
}

.relative-grid-buttons button {
  height: 52px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
}

.btn-relative {
  background: #f0fdf4;
  border-color: #bbf7d0 !important;
  color: #166534;
}

.btn-relative:hover {
  background: #dcfce7;
}

.btn-ctrl {
  background: #f1f5f9;
  color: #475569;
}

.btn-ctrl:hover {
  background: #e2e8f0;
}
</style>
