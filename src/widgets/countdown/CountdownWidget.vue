<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useItabStore } from '../../stores/itab'
import { useWidgetStorage } from '../../composables/useWidgetStorage'
import type { CountdownSettings } from './types'
import { defaultSettings } from './data/presets'
import {
  calculateDays,
  getBackgroundStyle,
  getThemeIcon,
  getCalendarData,
} from './composables/useCountdownEngine'
import CountdownModal from './components/CountdownModal.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const itabStore = useItabStore()
const showDetailPanel = ref(false)

const settings = useWidgetStorage<CountdownSettings>('itab-countdown-settings', defaultSettings, {
  widgetId: props.widgetId,
  scope: 'widget',
})

const computedDays = computed(() => {
  return calculateDays(settings.value.targetDate, settings.value.repeat)
})

const calendarData = computed(() => getCalendarData())

function handleWidgetClick() {
  showDetailPanel.value = true
}

function handleSave(updatedSettings: CountdownSettings) {
  settings.value = updatedSettings
}

function handleAdd() {
  itabStore.addWidgetToTab(itabStore.activeTab, 'component:countdown')
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="settings.title" @dblclick="handleWidgetClick">
    <article
      class="countdown-widget"
      :class="[
        `countdown-widget-${layoutSize}`,
        { 'is-countdown-theme': settings.themeType === 'countdown' },
      ]"
      :style="[
        getBackgroundStyle(settings),
        { color: settings.fontColor, fontFamily: settings.fontFamily },
      ]"
    >
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 Mini -->
        <template #1x1>
          <div class="layout-body-1x1">
            <span class="material-symbols-outlined icon-1x1">
              {{ getThemeIcon(settings) }}
            </span>
            <span class="countdown-1x1-val">{{ computedDays.value }}</span>
          </div>
        </template>

        <!-- 1x2 Horizontal -->
        <template #1x2>
          <div class="layout-body-1x2">
            <div class="countdown-1x2-left">
              <span class="material-symbols-outlined icon-1x2">{{ getThemeIcon(settings) }}</span>
              <span class="countdown-1x2-title">{{ settings.eventName }}</span>
            </div>
            <div class="countdown-1x2-right">
              <span class="countdown-1x2-val">{{ computedDays.value }}</span>
              <span class="countdown-1x2-unit">{{ computedDays.label }}</span>
            </div>
          </div>
        </template>

        <!-- 2x1 Vertical -->
        <template #2x1>
          <div class="layout-body-2x1">
            <span class="material-symbols-outlined icon-2x1">{{ getThemeIcon(settings) }}</span>
            <div class="countdown-2x1-main">
              <span class="countdown-2x1-val">{{ computedDays.value }}</span>
              <span class="countdown-2x1-unit">{{ computedDays.label }}</span>
            </div>
            <span class="countdown-2x1-title">{{ settings.eventName }}</span>
          </div>
        </template>

        <!-- 2x2 Standard -->
        <template #2x2>
          <div class="layout-body-standard">
            <div v-if="settings.themeType === 'countdown'" class="countdown-header-band">
              {{ settings.eventName }}
            </div>

            <div class="countdown-main-content">
              <span class="material-symbols-outlined theme-bg-icon">{{
                getThemeIcon(settings)
              }}</span>
              <h3 v-if="settings.themeType !== 'countdown'" class="countdown-event-name">
                {{ settings.eventName }}
              </h3>
              <div class="countdown-number-row">
                <span class="countdown-number">{{ computedDays.value }}</span>
                <span class="countdown-unit">{{ computedDays.label }}</span>
              </div>
              <span class="countdown-date-footer">{{ settings.targetDate }}</span>
            </div>
          </div>
        </template>

        <!-- 2x4 Wide with Calendar -->
        <template #2x4>
          <div class="layout-body-2x4">
            <div class="countdown-info-pane">
              <div v-if="settings.themeType === 'countdown'" class="countdown-header-band">
                {{ settings.eventName }}
              </div>
              <div class="countdown-main-content">
                <span class="material-symbols-outlined theme-bg-icon">{{
                  getThemeIcon(settings)
                }}</span>
                <h3 v-if="settings.themeType !== 'countdown'" class="countdown-event-name">
                  {{ settings.eventName }}
                </h3>
                <div class="countdown-number-row">
                  <span class="countdown-number">{{ computedDays.value }}</span>
                  <span class="countdown-unit">{{ computedDays.label }}</span>
                </div>
                <span class="countdown-date-footer">{{ settings.targetDate }}</span>
              </div>
            </div>

            <div class="calendar-pane">
              <header class="calendar-header">
                <span>{{ calendarData.year }}年{{ calendarData.month }}月</span>
              </header>
              <div class="calendar-week-labels">
                <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span
                ><span>五</span><span>六</span>
              </div>
              <div class="calendar-days-grid">
                <span
                  v-for="(dayItem, idx) in calendarData.days"
                  :key="idx"
                  class="calendar-day"
                  :class="{
                    'is-other-month': !dayItem.isCurrentMonth,
                    'is-today': dayItem.isToday,
                  }"
                >
                  {{ dayItem.day }}
                </span>
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- Detail Modal -->
    <CountdownModal
      v-if="showDetailPanel"
      v-model:show="showDetailPanel"
      :settings="settings"
      @save="handleSave"
      @add-new="handleAdd"
    />
  </WidgetShell>
</template>

<style scoped>
.countdown-widget {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  cursor: pointer;
  touch-action: none;
}

/* 1x1 */
.layout-body-1x1 {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  gap: 6px;
  padding: 6px;
  box-sizing: border-box;
}
.icon-1x1 {
  font-size: 18px !important;
  opacity: 0.75;
  flex-shrink: 0;
}
.countdown-1x1-val {
  font-size: 14px;
  font-weight: 800;
}

/* 1x2 */
.layout-body-1x2 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  height: 100%;
  padding: 0 16px;
  box-sizing: border-box;
}
.countdown-1x2-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}
.icon-1x2 {
  font-size: 20px !important;
  opacity: 0.8;
}
.countdown-1x2-title {
  font-size: 13px;
  font-weight: 700;
  opacity: 0.85;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.countdown-1x2-right {
  display: flex;
  align-items: baseline;
  gap: 2px;
}
.countdown-1x2-val {
  font-size: 24px;
  font-weight: 900;
}
.countdown-1x2-unit {
  font-size: 12px;
  font-weight: 700;
  opacity: 0.8;
}

/* 2x1 */
.layout-body-2x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: 12px 6px;
  box-sizing: border-box;
  text-align: center;
  gap: 6px;
}
.icon-2x1 {
  font-size: 20px !important;
  opacity: 0.75;
}
.countdown-2x1-main {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 2px;
}
.countdown-2x1-title {
  font-size: 10px;
  font-weight: 500;
  opacity: 0.8;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.countdown-2x1-val {
  font-size: 20px;
  font-weight: 900;
}
.countdown-2x1-unit {
  font-size: 10px;
  font-weight: 700;
  opacity: 0.8;
}

/* 2x2 */
.layout-body-standard {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  box-sizing: border-box;
}
.countdown-header-band {
  background: rgba(0, 0, 0, 0.06);
  color: inherit;
  height: 38px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  font-size: 13px;
  font-weight: 700;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}
.countdown-main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 16px;
  gap: 8px;
  position: relative;
  overflow: hidden;
  z-index: 1;
}
.is-countdown-theme .countdown-main-content {
  align-items: center;
}
.countdown-event-name {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  opacity: 0.85;
  z-index: 2;
}
.countdown-number-row {
  display: flex;
  align-items: baseline;
  gap: 4px;
  z-index: 2;
}
.countdown-number {
  font-size: 44px;
  font-weight: 900;
  line-height: 1;
}
.countdown-unit {
  font-size: 16px;
  font-weight: 600;
  opacity: 0.8;
}
.countdown-date-footer {
  font-size: 11px;
  opacity: 0.5;
  margin-top: auto;
  z-index: 2;
}
.theme-bg-icon {
  position: absolute;
  bottom: -10px;
  right: -10px;
  font-size: 84px !important;
  opacity: 0.08;
  pointer-events: none;
  z-index: 0;
}

/* 2x4 */
.layout-body-2x4 {
  display: grid;
  grid-template-columns: 1.1fr 1.3fr;
  height: 100%;
  width: 100%;
}
.countdown-info-pane {
  display: flex;
  flex-direction: column;
  height: 100%;
  border-right: 1px solid rgba(120, 120, 120, 0.15);
}
.calendar-pane {
  display: flex;
  flex-direction: column;
  padding: 12px 14px;
  justify-content: space-between;
  height: 100%;
  box-sizing: border-box;
}
.calendar-header {
  font-size: 12px;
  font-weight: 700;
  text-align: right;
  opacity: 0.8;
}
.calendar-week-labels {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
  font-size: 10px;
  font-weight: 700;
  opacity: 0.6;
  margin: 4px 0;
}
.calendar-days-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-auto-rows: 18px;
  gap: 2px;
  text-align: center;
  font-size: 10px;
}
.calendar-day {
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  border-radius: 50%;
  width: 18px;
  height: 18px;
  margin: auto;
}
.calendar-day.is-other-month {
  opacity: 0.3;
}
.calendar-day.is-today {
  background: #f43f5e;
  color: #fff !important;
  box-shadow: 0 2px 6px rgba(244, 63, 94, 0.3);
}
</style>
