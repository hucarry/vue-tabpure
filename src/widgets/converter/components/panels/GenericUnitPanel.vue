<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  areaUnits,
  volumeUnits,
  timeUnits,
  speedUnits,
  powerUnits,
  pressureUnits,
  forceUnits,
  thermalUnits,
  angleUnits,
  convertGeneric,
} from '../../converters/unitRates'

const props = defineProps<{
  unitType:
    | 'area'
    | 'volume'
    | 'time'
    | 'speed'
    | 'power'
    | 'pressure'
    | 'force'
    | 'thermal'
    | 'angle'
}>()

const conversionInput = ref(1)

const unitConfig = computed(() => {
  switch (props.unitType) {
    case 'area':
      return { title: '面积单位换算', units: areaUnits, defaultUnit: 'sq_m' }
    case 'volume':
      return { title: '体积单位换算', units: volumeUnits, defaultUnit: 'l' }
    case 'time':
      return { title: '时间单位换算', units: timeUnits, defaultUnit: 's' }
    case 'speed':
      return { title: '速度单位换算', units: speedUnits, defaultUnit: 'm_s' }
    case 'power':
      return { title: '功率单位转换', units: powerUnits, defaultUnit: 'w' }
    case 'pressure':
      return { title: '压强单位换算', units: pressureUnits, defaultUnit: 'pa' }
    case 'force':
      return { title: '力单位换算', units: forceUnits, defaultUnit: 'n' }
    case 'thermal':
      return { title: '热能单位换算', units: thermalUnits, defaultUnit: 'j' }
    case 'angle':
      return { title: '角度单位换算', units: angleUnits, defaultUnit: 'deg' }
    default:
      return { title: '单位换算', units: areaUnits, defaultUnit: 'sq_m' }
  }
})

const activeUnit = ref(unitConfig.value.defaultUnit)

const convertedValues = computed(() =>
  convertGeneric(conversionInput.value, activeUnit.value, unitConfig.value.units),
)
</script>

<template>
  <div class="pane-content pane-unit">
    <h3>{{ unitConfig.title }}</h3>
    <div class="unit-input-group">
      <input v-model.number="conversionInput" type="number" class="unit-input" />
      <select v-model="activeUnit" class="unit-select">
        <option v-for="(v, k) in unitConfig.units" :key="k" :value="k">{{ v.name }}</option>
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
