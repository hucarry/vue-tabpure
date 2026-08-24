<script setup lang="ts">
import { ref } from 'vue'
import { evaluateExpression } from '../../converters/calculator'

const calcExpression = ref('')
const calcResult = ref('0')

const emit = defineEmits<{
  (e: 'switch-to-uppercase', value: string): void
}>()

function onCalcInput(char: string) {
  if (calcResult.value === '错误') {
    calcExpression.value = ''
    calcResult.value = '0'
  }

  if (char === 'AC') {
    calcExpression.value = ''
    calcResult.value = '0'
  } else if (char === 'DEL') {
    calcExpression.value = calcExpression.value.slice(0, -1)
  } else if (char === '=') {
    calcResult.value = evaluateExpression(calcExpression.value)
  } else if (char === '大写') {
    emit('switch-to-uppercase', calcResult.value)
  } else {
    calcExpression.value += char
  }
}
</script>

<template>
  <div class="pane-content pane-calc">
    <div class="calc-screen-panel">
      <div class="calc-expression-val">{{ calcExpression || ' ' }}</div>
      <div class="calc-result-val">{{ calcResult }}</div>
    </div>

    <div class="calc-grid-buttons">
      <button type="button" class="btn-ctrl" @click="onCalcInput('(')">(</button>
      <button type="button" class="btn-ctrl" @click="onCalcInput(')')">)</button>
      <button type="button" class="btn-ctrl" @click="onCalcInput('%')">%</button>
      <button type="button" class="btn-ctrl btn-clear" @click="onCalcInput('AC')">AC</button>
      <button type="button" class="btn-ctrl" @click="onCalcInput('DEL')">
        <span class="material-symbols-outlined">backspace</span>
      </button>

      <button type="button" class="btn-num" @click="onCalcInput('7')">7</button>
      <button type="button" class="btn-num" @click="onCalcInput('8')">8</button>
      <button type="button" class="btn-num" @click="onCalcInput('9')">9</button>
      <button type="button" class="btn-op" @click="onCalcInput('+')">+</button>

      <button type="button" class="btn-num" @click="onCalcInput('4')">4</button>
      <button type="button" class="btn-num" @click="onCalcInput('5')">5</button>
      <button type="button" class="btn-num" @click="onCalcInput('6')">6</button>
      <button type="button" class="btn-op" @click="onCalcInput('-')">-</button>

      <button type="button" class="btn-num" @click="onCalcInput('1')">1</button>
      <button type="button" class="btn-num" @click="onCalcInput('2')">2</button>
      <button type="button" class="btn-num" @click="onCalcInput('3')">3</button>
      <button type="button" class="btn-op" @click="onCalcInput('*')">×</button>

      <button type="button" class="btn-num" @click="onCalcInput('0')">0</button>
      <button type="button" class="btn-num" @click="onCalcInput('.')">.</button>
      <button type="button" class="btn-op btn-font-small" @click="onCalcInput('大写')">
        大写
      </button>
      <button type="button" class="btn-op" @click="onCalcInput('/')">÷</button>

      <button type="button" class="btn-equal" @click="onCalcInput('=')">=</button>
    </div>
  </div>
</template>

<style scoped>
@import './shared-styles.css';

.pane-calc {
  max-width: 460px;
  margin: 0 auto;
  width: 100%;
  gap: 16px;
}

.calc-screen-panel {
  background: #f1f5f9;
  border-radius: 16px;
  padding: 16px;
  text-align: right;
  border: 1px solid #e2e8f0;
}

.calc-expression-val {
  font-size: 14px;
  opacity: 0.65;
  height: 20px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calc-result-val {
  font-size: 32px;
  font-weight: 800;
  color: #0f172a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calc-grid-buttons {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.calc-grid-buttons button {
  height: 52px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
}

.calc-grid-buttons .btn-num {
  background: #ffffff;
  color: #334155;
}

.calc-grid-buttons .btn-num:hover {
  background: #f8fafc;
  border-color: #cbd5e1;
}

.calc-grid-buttons .btn-op {
  background: #eff6ff;
  border-color: #dbeafe;
  color: #2563eb;
}

.calc-grid-buttons .btn-op:hover {
  background: #dbeafe;
}

.calc-grid-buttons .btn-ctrl {
  background: #f1f5f9;
  color: #475569;
}

.calc-grid-buttons .btn-ctrl:hover {
  background: #e2e8f0;
}

.calc-grid-buttons .btn-clear {
  color: #ef4444;
}

.calc-grid-buttons .btn-equal {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
  grid-column: span 4;
  height: 56px;
}

.calc-grid-buttons .btn-equal:hover {
  background: #1d4ed8;
}

.btn-font-small {
  font-size: 14px !important;
}
</style>
