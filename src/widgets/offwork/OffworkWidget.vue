<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import { useOffworkEngine } from './composables/useOffworkEngine'
import OffworkCardContent from './components/OffworkCardContent.vue'
import OffworkModal from './components/OffworkModal.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '下班倒计时'
const showSettings = ref(false)

const {
  config,
  countdown,
  daysToFriday,
  daysToPayday,
  nextHoliday,
  todayIncome,
  toggleWorkday,
  setStandardWorkdays,
} = useOffworkEngine(props.widgetId)
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @dblclick="showSettings = true">
    <OffworkCardContent
      :layout-size="layoutSize"
      :config="config"
      :countdown="countdown"
      :days-to-payday="daysToPayday"
      :days-to-friday="daysToFriday"
      :next-holiday="nextHoliday"
      :today-income="todayIncome"
    />

    <OffworkModal
      v-if="showSettings"
      v-model:show="showSettings"
      :config="config"
      :countdown="countdown"
      :days-to-payday="daysToPayday"
      :days-to-friday="daysToFriday"
      :next-holiday="nextHoliday"
      :today-income="todayIncome"
      :toggle-workday="toggleWorkday"
      :set-standard-workdays="setStandardWorkdays"
    />
  </WidgetShell>
</template>
