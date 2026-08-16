<script setup lang="ts">
import { ref, computed } from 'vue'
import WidgetPanel from '../../../components/itab/WidgetPanel.vue'
import {
  allToolsList,
  numberToChinese,
  calculateBmi,
  calculateDateResult,
  convertTemperature,
  convertBase,
} from '../converters/tools'
import {
  lengthUnits,
  massUnits,
  areaUnits,
  volumeUnits,
  timeUnits,
  speedUnits,
  powerUnits,
  pressureUnits,
  forceUnits,
  thermalUnits,
  angleUnits,
  currencyRates,
  convertGeneric,
  calculateExchangeRate,
} from '../converters/unitRates'
import { calculateLoan } from '../converters/loan'
import { calculateTax } from '../converters/tax'
import { handleRelativeStep } from '../converters/relatives'
import { evaluateExpression } from '../converters/calculator'

const props = defineProps<{
  show: boolean
  initialTab?: string
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

const activeTab = ref(props.initialTab || 'calculator')
const searchQuery = ref('')

// Filtered tools list for sidebar
const filteredTools = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return allToolsList
  return allToolsList.filter((t) => t.name.toLowerCase().includes(query))
})

// Calculator state
const calcExpression = ref('')
const calcResult = ref('0')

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
    activeTab.value = 'uppercase'
    uppercaseInput.value = calcResult.value
  } else {
    calcExpression.value += char
  }
}

// Loan state
const loanType = ref<'principal_interest' | 'principal'>('principal_interest')
const loanAmount = ref(100)
const loanTermYears = ref(30)
const loanRate = ref(4.2)
const loanResult = computed(() =>
  calculateLoan(loanType.value, loanAmount.value, loanTermYears.value, loanRate.value)
)

// Tax state
const taxIncome = ref(15000)
const taxThreshold = ref(5000)
const taxInsurance = ref(2000)
const taxSpecialDeductions = ref(1500)
const taxResult = computed(() =>
  calculateTax(taxIncome.value, taxThreshold.value, taxInsurance.value, taxSpecialDeductions.value)
)

// Relative state
const relativeExpression = ref('我')
const relativeResult = ref('自己')

function onRelativeInput(relation: string) {
  const res = handleRelativeStep(relativeExpression.value, relation)
  relativeExpression.value = res.expression
  relativeResult.value = res.result
}

// Exchange state
const exchangeFrom = ref('USD')
const exchangeTo = ref('CNY')
const exchangeAmount = ref(100)
const exchangeResult = computed(() =>
  calculateExchangeRate(exchangeAmount.value, exchangeFrom.value, exchangeTo.value)
)

// Uppercase state
const uppercaseInput = ref('12345.67')
const uppercaseOutput = computed(() => numberToChinese(uppercaseInput.value))

// BMI state
const bmiHeight = ref(175)
const bmiWeight = ref(70)
const bmiResult = computed(() => calculateBmi(bmiHeight.value, bmiWeight.value))

// Date state
const dateCalcMode = ref<'interval' | 'offset'>('interval')
const dateStart = ref(new Date().toISOString().split('T')[0] || '')
const dateEnd = ref(new Date().toISOString().split('T')[0] || '')
const dateOffsetDays = ref(100)
const dateResult = computed(() =>
  calculateDateResult(dateCalcMode.value, dateStart.value, dateEnd.value, dateOffsetDays.value)
)

// Generic unit conversion state
const conversionInput = ref(1)
const activeLengthUnit = ref('m')
const activeMassUnit = ref('kg')
const activeAreaUnit = ref('sq_m')
const activeVolumeUnit = ref('l')
const activeTimeUnit = ref('s')
const activeSpeedUnit = ref('m_s')
const activePowerUnit = ref('w')
const activePressureUnit = ref('pa')
const activeForceUnit = ref('n')
const activeThermalUnit = ref('j')
const activeAngleUnit = ref('deg')

// Temp state
const tempInput = ref(25)
const tempType = ref<'c' | 'f' | 'k'>('c')
const tempResultList = computed(() => convertTemperature(tempInput.value, tempType.value))

// Base state
const baseInput = ref('10')
const baseInputType = ref<'dec' | 'bin' | 'oct' | 'hex'>('dec')
const baseResultList = computed(() => convertBase(baseInput.value, baseInputType.value))
</script>

<template>
  <WidgetPanel
    :show="props.show"
    title="实用转换器工具箱"
    type="horizontal"
    @update:show="emit('update:show', $event)"
  >
    <div style="padding: 24px">
      <main class="modal-layout">
        <!-- Left Sidebar: Tools list -->
        <aside class="modal-sidebar">
          <input
            v-model="searchQuery"
            class="sidebar-search"
            type="text"
            placeholder="搜索实用工具..."
          />

          <div class="sidebar-list">
            <button
              v-for="tool in filteredTools"
              :key="tool.id"
              class="sidebar-item"
              :class="{ active: activeTab === tool.id }"
              type="button"
              @click="activeTab = tool.id"
            >
              <span class="material-symbols-outlined sidebar-item-icon">{{ tool.icon }}</span>
              <span>{{ tool.name }}</span>
            </button>
          </div>
        </aside>

        <!-- Right Workspace pane -->
        <section class="modal-workspace">
          <!-- 1. Calculator Workspace -->
          <div v-if="activeTab === 'calculator'" class="pane-content pane-calc">
            <div class="calc-screen-panel">
              <div class="calc-expression-val">{{ calcExpression || ' ' }}</div>
              <div class="calc-result-val">{{ calcResult }}</div>
            </div>

            <div class="calc-grid-buttons">
              <button type="button" class="btn-ctrl" @click="onCalcInput('(')">(</button>
              <button type="button" class="btn-ctrl" @click="onCalcInput(')')">)</button>
              <button type="button" class="btn-ctrl" @click="onCalcInput('%')">%</button>
              <button type="button" class="btn-ctrl btn-clear" @click="onCalcInput('AC')">
                AC
              </button>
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
              <button type="button" class="btn-op" @click="onCalcInput('×')">×</button>

              <button
                type="button"
                class="btn-op btn-font-small"
                @click="onCalcInput('大写')"
              >
                大写
              </button>
              <button type="button" class="btn-num" @click="onCalcInput('0')">0</button>
              <button type="button" class="btn-num" @click="onCalcInput('.')">.</button>
              <button type="button" class="btn-op" @click="onCalcInput('÷')">÷</button>

              <button type="button" class="btn-equal" @click="onCalcInput('=')">=</button>
            </div>
          </div>

          <!-- 2. Housing Loan Workspace -->
          <div v-else-if="activeTab === 'loan'" class="pane-content pane-form">
            <h3>住房贷款计算器</h3>
            <div class="form-grid">
              <div class="form-group">
                <label>贷款方式</label>
                <div class="btn-group-toggle">
                  <button
                    :class="{ active: loanType === 'principal_interest' }"
                    type="button"
                    @click="loanType = 'principal_interest'"
                  >
                    等额本息 (每月还款固定)
                  </button>
                  <button
                    :class="{ active: loanType === 'principal' }"
                    type="button"
                    @click="loanType = 'principal'"
                  >
                    等额本金 (首月还款最多)
                  </button>
                </div>
              </div>

              <div class="form-group">
                <label>贷款金额 (万元)</label>
                <input
                  v-model.number="loanAmount"
                  type="number"
                  min="1"
                  max="9999"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label>贷款年限 (年)</label>
                <select v-model.number="loanTermYears" class="form-select">
                  <option :value="5">5年 (60期)</option>
                  <option :value="10">10年 (120期)</option>
                  <option :value="15">15年 (180期)</option>
                  <option :value="20">20年 (240期)</option>
                  <option :value="25">25年 (300期)</option>
                  <option :value="30">30年 (360期)</option>
                </select>
              </div>

              <div class="form-group">
                <label>贷款利率 (%)</label>
                <input
                  v-model.number="loanRate"
                  type="number"
                  step="0.01"
                  class="form-input"
                />
              </div>
            </div>

            <div class="result-show-box">
              <div class="result-item">
                <span class="res-lbl">月供：</span>
                <span class="res-val highlight">{{ loanResult.monthlyPay }} 元</span>
              </div>
              <div class="result-item">
                <span class="res-lbl">总还款额：</span>
                <span class="res-val">{{ loanResult.totalRepay }} 元</span>
              </div>
              <div class="result-item">
                <span class="res-lbl">支付利息：</span>
                <span class="res-val text-red-500">{{ loanResult.totalInterest }} 元</span>
              </div>
            </div>
          </div>

          <!-- 3. Individual Income Tax Workspace -->
          <div v-else-if="activeTab === 'tax'" class="pane-content pane-form">
            <h3>个人所得税计算器 (2019最新税率)</h3>
            <div class="form-grid">
              <div class="form-group">
                <label>税前月薪 (元)</label>
                <input v-model.number="taxIncome" type="number" class="form-input" />
              </div>
              <div class="form-group">
                <label>起征点 (元)</label>
                <input v-model.number="taxThreshold" type="number" class="form-input" />
              </div>
              <div class="form-group">
                <label>五险一金等专项扣除 (元)</label>
                <input v-model.number="taxInsurance" type="number" class="form-input" />
              </div>
              <div class="form-group">
                <label>专项附加扣除金额 (元)</label>
                <input
                  v-model.number="taxSpecialDeductions"
                  type="number"
                  class="form-input"
                />
              </div>
            </div>

            <div class="result-show-box">
              <div class="result-item">
                <span class="res-lbl">税后月薪：</span>
                <span class="res-val highlight">{{ taxResult.afterTax }} 元</span>
              </div>
              <div class="result-item">
                <span class="res-lbl">应纳个人所得税：</span>
                <span class="res-val text-red-500">{{ taxResult.taxPaid }} 元</span>
              </div>
              <div class="result-item">
                <span class="res-lbl">适用税率：</span>
                <span class="res-val">{{ taxResult.rate }}</span>
              </div>
            </div>
          </div>

          <!-- 4. Length Unit Workspace -->
          <div v-else-if="activeTab === 'length'" class="pane-content pane-unit">
            <h3>长度单位换算</h3>
            <div class="unit-input-row">
              <input v-model.number="conversionInput" type="number" class="form-input" />
              <select v-model="activeLengthUnit" class="form-select">
                <option v-for="(v, k) in lengthUnits" :key="k" :value="k">
                  {{ v.name }}
                </option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div
                v-for="unit in convertGeneric(conversionInput, activeLengthUnit, lengthUnits)"
                :key="unit.key"
                class="unit-card"
              >
                <span class="unit-name">{{ unit.name }}</span>
                <span class="unit-val">{{ unit.value }}</span>
              </div>
            </div>
          </div>

          <!-- 5. Relative Title Workspace -->
          <div v-else-if="activeTab === 'relative'" class="pane-content pane-calc">
            <h3>亲戚关系称呼计算器</h3>
            <div class="calc-screen-panel">
              <div class="calc-expression-val">{{ relativeExpression }}</div>
              <div class="calc-result-val">{{ relativeResult }}</div>
            </div>
            <div class="relative-grid-buttons">
              <button type="button" class="btn-relative" @click="onRelativeInput('爸爸')">
                父
              </button>
              <button type="button" class="btn-relative" @click="onRelativeInput('妈妈')">
                母
              </button>
              <button type="button" class="btn-relative" @click="onRelativeInput('哥哥')">
                兄
              </button>
              <button type="button" class="btn-relative" @click="onRelativeInput('弟弟')">
                弟
              </button>

              <button type="button" class="btn-relative" @click="onRelativeInput('姐姐')">
                姐
              </button>
              <button type="button" class="btn-relative" @click="onRelativeInput('妹妹')">
                妹
              </button>
              <button type="button" class="btn-relative" @click="onRelativeInput('老公')">
                夫
              </button>
              <button type="button" class="btn-relative" @click="onRelativeInput('老婆')">
                妻
              </button>

              <button type="button" class="btn-relative" @click="onRelativeInput('儿子')">
                子
              </button>
              <button type="button" class="btn-relative" @click="onRelativeInput('女儿')">
                女
              </button>
              <button type="button" class="btn-ctrl" @click="onRelativeInput('DEL')">
                DEL
              </button>
              <button
                type="button"
                class="btn-ctrl btn-clear"
                @click="onRelativeInput('AC')"
              >
                AC
              </button>
            </div>
          </div>

          <!-- 6. Exchange Rate Workspace -->
          <div v-else-if="activeTab === 'exchange'" class="pane-content pane-form">
            <h3>实时货币汇率 (参考汇率)</h3>
            <div class="exchange-layout-row">
              <div class="exchange-col">
                <label>自</label>
                <select v-model="exchangeFrom" class="form-select">
                  <option value="USD">美元 (USD)</option>
                  <option value="CNY">人民币 (CNY)</option>
                  <option value="EUR">欧元 (EUR)</option>
                  <option value="JPY">日元 (JPY)</option>
                  <option value="GBP">英镑 (GBP)</option>
                  <option value="HKD">港币 (HKD)</option>
                </select>
                <input
                  v-model.number="exchangeAmount"
                  type="number"
                  class="form-input mt-4"
                />
              </div>

              <span class="material-symbols-outlined swap-icon">sync_alt</span>

              <div class="exchange-col">
                <label>至</label>
                <select v-model="exchangeTo" class="form-select">
                  <option value="CNY">人民币 (CNY)</option>
                  <option value="USD">美元 (USD)</option>
                  <option value="EUR">欧元 (EUR)</option>
                  <option value="JPY">日元 (JPY)</option>
                  <option value="GBP">英镑 (GBP)</option>
                  <option value="HKD">港币 (HKD)</option>
                </select>
                <div class="exchange-output-value mt-4">{{ exchangeResult }}</div>
              </div>
            </div>
          </div>

          <!-- 7. Uppercase Amount Workspace -->
          <div v-else-if="activeTab === 'uppercase'" class="pane-content pane-form">
            <h3>财务大写金额转换器</h3>
            <div class="form-group">
              <label>输入数字金额</label>
              <input
                v-model="uppercaseInput"
                type="text"
                class="form-input text-lg font-bold"
              />
            </div>

            <div class="result-show-box mt-6">
              <div class="result-item flex-col items-start gap-2">
                <span class="res-lbl text-xs">大写金额：</span>
                <span class="res-val highlight text-xl font-bold tracking-wide">{{
                  uppercaseOutput
                }}</span>
              </div>
            </div>
          </div>

          <!-- 8. BMI Calculator Workspace -->
          <div v-else-if="activeTab === 'bmi'" class="pane-content pane-form">
            <h3>身体质量指数 (BMI) 计算器</h3>
            <div class="form-grid">
              <div class="form-group">
                <label>身高 (cm)</label>
                <input v-model.number="bmiHeight" type="number" class="form-input" />
              </div>
              <div class="form-group">
                <label>体重 (kg)</label>
                <input v-model.number="bmiWeight" type="number" class="form-input" />
              </div>
            </div>

            <div class="result-show-box">
              <div class="result-item">
                <span class="res-lbl">BMI指数：</span>
                <span class="res-val highlight" :style="{ color: bmiResult.color }">{{
                  bmiResult.val
                }}</span>
              </div>
              <div class="result-item">
                <span class="res-lbl">体型状态：</span>
                <span class="res-val font-bold" :style="{ color: bmiResult.color }">{{
                  bmiResult.status
                }}</span>
              </div>
            </div>
          </div>

          <!-- 9. Date Calculator Workspace -->
          <div v-else-if="activeTab === 'date'" class="pane-content pane-form">
            <h3>日期计算器</h3>
            <div class="form-group">
              <label>计算模式</label>
              <div class="btn-group-toggle">
                <button
                  :class="{ active: dateCalcMode === 'interval' }"
                  type="button"
                  @click="dateCalcMode = 'interval'"
                >
                  相差天数
                </button>
                <button
                  :class="{ active: dateCalcMode === 'offset' }"
                  type="button"
                  @click="dateCalcMode = 'offset'"
                >
                  日期推算
                </button>
              </div>
            </div>

            <div class="form-grid mt-4">
              <div class="form-group">
                <label>开始日期</label>
                <input v-model="dateStart" type="date" class="form-input" />
              </div>
              <div v-if="dateCalcMode === 'interval'" class="form-group">
                <label>结束日期</label>
                <input v-model="dateEnd" type="date" class="form-input" />
              </div>
              <div v-else class="form-group">
                <label>天数偏移 (可为负数)</label>
                <input v-model.number="dateOffsetDays" type="number" class="form-input" />
              </div>
            </div>

            <div class="result-show-box">
              <div class="result-item">
                <span class="res-lbl">计算结果：</span>
                <span class="res-val highlight">{{ dateResult }}</span>
              </div>
            </div>
          </div>

          <!-- 10. Time Converter Workspace -->
          <div v-else-if="activeTab === 'time'" class="pane-content pane-unit">
            <h3>时间单位转换</h3>
            <div class="unit-input-row">
              <input v-model.number="conversionInput" type="number" class="form-input" />
              <select v-model="activeTimeUnit" class="form-select">
                <option v-for="(v, k) in timeUnits" :key="k" :value="k">{{ v.name }}</option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div
                v-for="unit in convertGeneric(conversionInput, activeTimeUnit, timeUnits)"
                :key="unit.key"
                class="unit-card"
              >
                <span class="unit-name">{{ unit.name }}</span>
                <span class="unit-val">{{ unit.value }}</span>
              </div>
            </div>
          </div>

          <!-- 11. Mass Unit Workspace -->
          <div v-else-if="activeTab === 'mass'" class="pane-content pane-unit">
            <h3>质量单位换算</h3>
            <div class="unit-input-row">
              <input v-model.number="conversionInput" type="number" class="form-input" />
              <select v-model="activeMassUnit" class="form-select">
                <option v-for="(v, k) in massUnits" :key="k" :value="k">{{ v.name }}</option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div
                v-for="unit in convertGeneric(conversionInput, activeMassUnit, massUnits)"
                :key="unit.key"
                class="unit-card"
              >
                <span class="unit-name">{{ unit.name }}</span>
                <span class="unit-val">{{ unit.value }}</span>
              </div>
            </div>
          </div>

          <!-- 12. Angle Workspace -->
          <div v-else-if="activeTab === 'angle'" class="pane-content pane-unit">
            <h3>角度单位换算</h3>
            <div class="unit-input-row">
              <input v-model.number="conversionInput" type="number" class="form-input" />
              <select v-model="activeAngleUnit" class="form-select">
                <option v-for="(v, k) in angleUnits" :key="k" :value="k">{{ v.name }}</option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div
                v-for="unit in convertGeneric(conversionInput, activeAngleUnit, angleUnits)"
                :key="unit.key"
                class="unit-card"
              >
                <span class="unit-name">{{ unit.name }}</span>
                <span class="unit-val">{{ unit.value }}</span>
              </div>
            </div>
          </div>

          <!-- 13. Base Converter Workspace -->
          <div v-else-if="activeTab === 'base'" class="pane-content pane-unit">
            <h3>进制转换器</h3>
            <div class="unit-input-row">
              <input v-model="baseInput" type="text" class="form-input" />
              <select v-model="baseInputType" class="form-select">
                <option value="dec">十进制 (Dec)</option>
                <option value="bin">二进制 (Bin)</option>
                <option value="oct">八进制 (Oct)</option>
                <option value="hex">十六进制 (Hex)</option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div v-for="res in baseResultList" :key="res.name" class="unit-card">
                <span class="unit-name">{{ res.name }}</span>
                <span class="unit-val mono">{{ res.value }}</span>
              </div>
            </div>
          </div>

          <!-- 14. Area Workspace -->
          <div v-else-if="activeTab === 'area'" class="pane-content pane-unit">
            <h3>面积单位转换</h3>
            <div class="unit-input-row">
              <input v-model.number="conversionInput" type="number" class="form-input" />
              <select v-model="activeAreaUnit" class="form-select">
                <option v-for="(v, k) in areaUnits" :key="k" :value="k">{{ v.name }}</option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div
                v-for="unit in convertGeneric(conversionInput, activeAreaUnit, areaUnits)"
                :key="unit.key"
                class="unit-card"
              >
                <span class="unit-name">{{ unit.name }}</span>
                <span class="unit-val">{{ unit.value }}</span>
              </div>
            </div>
          </div>

          <!-- 15. Volume Workspace -->
          <div v-else-if="activeTab === 'volume'" class="pane-content pane-unit">
            <h3>体积单位转换</h3>
            <div class="unit-input-row">
              <input v-model.number="conversionInput" type="number" class="form-input" />
              <select v-model="activeVolumeUnit" class="form-select">
                <option v-for="(v, k) in volumeUnits" :key="k" :value="k">
                  {{ v.name }}
                </option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div
                v-for="unit in convertGeneric(conversionInput, activeVolumeUnit, volumeUnits)"
                :key="unit.key"
                class="unit-card"
              >
                <span class="unit-name">{{ unit.name }}</span>
                <span class="unit-val">{{ unit.value }}</span>
              </div>
            </div>
          </div>

          <!-- 16. Temperature Workspace -->
          <div v-else-if="activeTab === 'temp'" class="pane-content pane-unit">
            <h3>温度单位换算</h3>
            <div class="unit-input-row">
              <input v-model.number="tempInput" type="number" class="form-input" />
              <select v-model="tempType" class="form-select">
                <option value="c">摄氏度 (°C)</option>
                <option value="f">华氏度 (°F)</option>
                <option value="k">开氏度 (K)</option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div v-for="res in tempResultList" :key="res.name" class="unit-card">
                <span class="unit-name">{{ res.name }}</span>
                <span class="unit-val">{{ res.value }}</span>
              </div>
            </div>
          </div>

          <!-- 17. Speed Workspace -->
          <div v-else-if="activeTab === 'speed'" class="pane-content pane-unit">
            <h3>速度单位换算</h3>
            <div class="unit-input-row">
              <input v-model.number="conversionInput" type="number" class="form-input" />
              <select v-model="activeSpeedUnit" class="form-select">
                <option v-for="(v, k) in speedUnits" :key="k" :value="k">{{ v.name }}</option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div
                v-for="unit in convertGeneric(conversionInput, activeSpeedUnit, speedUnits)"
                :key="unit.key"
                class="unit-card"
              >
                <span class="unit-name">{{ unit.name }}</span>
                <span class="unit-val">{{ unit.value }}</span>
              </div>
            </div>
          </div>

          <!-- 18. Power Workspace -->
          <div v-else-if="activeTab === 'power'" class="pane-content pane-unit">
            <h3>功率单位转换</h3>
            <div class="unit-input-row">
              <input v-model.number="conversionInput" type="number" class="form-input" />
              <select v-model="activePowerUnit" class="form-select">
                <option v-for="(v, k) in powerUnits" :key="k" :value="k">{{ v.name }}</option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div
                v-for="unit in convertGeneric(conversionInput, activePowerUnit, powerUnits)"
                :key="unit.key"
                class="unit-card"
              >
                <span class="unit-name">{{ unit.name }}</span>
                <span class="unit-val">{{ unit.value }}</span>
              </div>
            </div>
          </div>

          <!-- 19. Pressure Workspace -->
          <div v-else-if="activeTab === 'pressure'" class="pane-content pane-unit">
            <h3>压强单位换算</h3>
            <div class="unit-input-row">
              <input v-model.number="conversionInput" type="number" class="form-input" />
              <select v-model="activePressureUnit" class="form-select">
                <option v-for="(v, k) in pressureUnits" :key="k" :value="k">
                  {{ v.name }}
                </option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div
                v-for="unit in convertGeneric(
                  conversionInput,
                  activePressureUnit,
                  pressureUnits,
                )"
                :key="unit.key"
                class="unit-card"
              >
                <span class="unit-name">{{ unit.name }}</span>
                <span class="unit-val">{{ unit.value }}</span>
              </div>
            </div>
          </div>
          <!-- 20. Force Workspace -->
          <div v-else-if="activeTab === 'force'" class="pane-content pane-unit">
            <h3>力单位换算</h3>
            <div class="unit-input-row">
              <input v-model.number="conversionInput" type="number" class="form-input" />
              <select v-model="activeForceUnit" class="form-select">
                <option v-for="(v, k) in forceUnits" :key="k" :value="k">{{ v.name }}</option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div
                v-for="unit in convertGeneric(conversionInput, activeForceUnit, forceUnits)"
                :key="unit.key"
                class="unit-card"
              >
                <span class="unit-name">{{ unit.name }}</span>
                <span class="unit-val">{{ unit.value }}</span>
              </div>
            </div>
          </div>

          <!-- 21. Thermal Energy Workspace -->
          <div v-else-if="activeTab === 'thermal'" class="pane-content pane-unit">
            <h3>热能单位换算</h3>
            <div class="unit-input-row">
              <input v-model.number="conversionInput" type="number" class="form-input" />
              <select v-model="activeThermalUnit" class="form-select">
                <option v-for="(v, k) in thermalUnits" :key="k" :value="k">
                  {{ v.name }}
                </option>
              </select>
            </div>
            <div class="unit-grid-results">
              <div
                v-for="unit in convertGeneric(
                  conversionInput,
                  activeThermalUnit,
                  thermalUnits,
                )"
                :key="unit.key"
                class="unit-card"
              >
                <span class="unit-name">{{ unit.name }}</span>
                <span class="unit-val">{{ unit.value }}</span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  </WidgetPanel>
</template>

<style scoped>
.modal-layout {
  flex: 1;
  display: grid;
  grid-template-columns: 240px 1fr;
  overflow: hidden;
  height: 520px;
}

/* Sidebar styling */
.modal-sidebar {
  background: #f1f5f9;
  border-right: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  padding: 16px;
  gap: 12px;
  overflow: hidden;
}

.sidebar-search {
  height: 36px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 0 12px;
  font-size: 13px;
  outline: none;
  background: #ffffff;
  transition: all 0.2s;
}

.sidebar-search:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.sidebar-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-right: 4px;
}

.sidebar-list::-webkit-scrollbar {
  width: 4px;
}

.sidebar-list::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.15);
  border-radius: 99px;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 38px;
  border: 0;
  background: transparent;
  border-radius: 8px;
  padding: 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s;
}

.sidebar-item:hover {
  background: rgba(0, 0, 0, 0.04);
  color: #0f172a;
}

.sidebar-item.active {
  background: #2563eb;
  color: #ffffff;
}

.sidebar-item-icon {
  font-size: 18px !important;
}

/* Workspace pane styling */
.modal-workspace {
  background: #ffffff;
  overflow-y: auto;
  padding: 24px;
}

.pane-content {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.pane-content h3 {
  margin: 0 0 20px 0;
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
}

/* Calculator specific styles */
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

/* Forms styling */
.pane-form {
  gap: 16px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 13px;
  font-weight: 700;
  color: #475569;
}

.form-input,
.form-select {
  height: 40px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 0 12px;
  font-size: 14px;
  outline: none;
  background: #f8fafc;
  transition: all 0.2s;
  color: #0f172a;
}

.form-input:focus,
.form-select:focus {
  border-color: #2563eb;
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.btn-group-toggle {
  display: flex;
  background: #e2e8f0;
  padding: 3px;
  border-radius: 8px;
}

.btn-group-toggle button {
  flex: 1;
  border: 0;
  background: transparent;
  padding: 6px 0;
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-group-toggle button.active {
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}

.result-show-box {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 16px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 20px;
}

.result-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.res-lbl {
  font-size: 14px;
  font-weight: 600;
  color: #374151;
}

.res-val {
  font-size: 16px;
  font-weight: 700;
  color: #1f2937;
}

.res-val.highlight {
  font-size: 20px;
  color: #10b981;
}

/* Unit converters specific styles */
.pane-unit {
  gap: 16px;
}

.unit-input-row {
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  gap: 16px;
  max-width: 500px;
}

.unit-grid-results {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
  margin-top: 10px;
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
}

.unit-grid-results::-webkit-scrollbar {
  width: 4px;
}
.unit-grid-results::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.15);
  border-radius: 99px;
}

.unit-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: all 0.2s;
}

.unit-card:hover {
  background: #f1f5f9;
  border-color: #cbd5e1;
}

.unit-name {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
}

.unit-val {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
}

.mono {
  font-family: 'Consolas', monospace;
}

/* Relative Title Buttons styles */
.relative-grid-buttons {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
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

/* Currency exchange specifics */
.exchange-layout-row {
  display: flex;
  align-items: center;
  gap: 24px;
  max-width: 600px;
  margin: 20px 0;
}

.exchange-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.exchange-col label {
  font-size: 12px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
}

.swap-icon {
  font-size: 32px !important;
  color: #cbd5e1;
  margin-top: 24px;
}

.exchange-output-value {
  height: 40px;
  display: flex;
  align-items: center;
  padding: 0 12px;
  font-size: 18px;
  font-weight: 800;
  color: #10b981;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 10px;
}

.mt-4 {
  margin-top: 16px;
}
.mt-6 {
  margin-top: 24px;
}
.text-lg {
  font-size: 18px;
}
.text-xl {
  font-size: 20px;
}
.text-red-500 {
  color: #ef4444;
}
.font-bold {
  font-weight: 700;
}
.tracking-wide {
  letter-spacing: 0.5px;
}
</style>
