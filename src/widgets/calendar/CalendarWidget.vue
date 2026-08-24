<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useCalendarEngine } from './composables/useCalendarEngine'
import CalendarModal from './components/CalendarModal.vue'

defineProps<{
  layoutSize: LayoutSize
}>()

const title = '万年历'
const showDetailPanel = ref(false)

const engine = useCalendarEngine()
const { todayInfo, nextSchedule, calendarDays, todaySchedules } = engine

function onWidgetClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  if (
    target.closest('button') ||
    target.closest('input') ||
    target.closest('select') ||
    target.closest('textarea') ||
    target.closest('.no-widget-click')
  ) {
    return
  }
  showDetailPanel.value = true
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @dblclick="onWidgetClick">
    <article class="calendar-widget" :class="`calendar-widget-${layoutSize}`">
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 Minimal Layout -->
        <template #1x1>
          <div class="calendar-tile-1x1">
            <span class="day-num">{{ todayInfo.day }}</span>
            <span class="week-text">{{ todayInfo.weekDay }}</span>
          </div>
        </template>

        <!-- 1x2 Horizontal Layout -->
        <template #1x2>
          <div class="calendar-tile-1x2">
            <div class="tile-date-block">
              <span class="day-num">{{ todayInfo.day }}</span>
              <div class="tile-date-meta">
                <span class="month-week"
                  >{{ todayInfo.year }}年{{ todayInfo.month }}月 {{ todayInfo.weekDay }}</span
                >
                <span class="lunar-text"
                  >农历 {{ todayInfo.lunarMonth }}{{ todayInfo.lunarDay }}</span
                >
              </div>
            </div>
            <div class="tile-event-block">
              <span class="event-title">下个日程</span>
              <span class="event-desc">{{ nextSchedule }}</span>
            </div>
          </div>
        </template>

        <!-- 2x1 Vertical Layout -->
        <template #2x1>
          <div class="calendar-tile-2x1">
            <header class="tile-header">
              <span class="month-label">{{ todayInfo.month }}月</span>
              <span class="week-label">{{ todayInfo.weekDay }}</span>
            </header>
            <div class="tile-body">
              <span class="day-num">{{ todayInfo.day }}</span>
              <span class="lunar-text">{{ todayInfo.lunarMonth }}{{ todayInfo.lunarDay }}</span>
            </div>
            <footer class="tile-footer">
              <span class="event-desc">{{ nextSchedule }}</span>
            </footer>
          </div>
        </template>

        <!-- 2x2 Standard Layout -->
        <template #2x2>
          <div class="calendar-tile-2x2">
            <div class="tile-header-bar">
              <span class="date-label">{{ todayInfo.year }}年{{ todayInfo.month }}月</span>
              <span class="lunar-tag">{{ todayInfo.lunarMonth }}{{ todayInfo.lunarDay }}</span>
            </div>
            <div class="mini-grid-weeks">
              <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span
              ><span>五</span><span>六</span>
            </div>
            <div class="mini-grid-days">
              <div
                v-for="d in calendarDays.slice(0, 35)"
                :key="d.dateStr"
                class="mini-day-cell"
                :class="{
                  'not-current': !d.isCurrentMonth,
                  'is-today': d.isToday,
                  'has-events': d.hasEvents,
                }"
              >
                <span class="solar-num">{{ d.day }}</span>
              </div>
            </div>
          </div>
        </template>

        <!-- 2x4 Wide Layout -->
        <template #2x4>
          <div class="calendar-tile-2x4">
            <div class="grid-left-side">
              <div class="tile-header-bar">
                <span class="date-label">{{ todayInfo.year }}年{{ todayInfo.month }}月</span>
                <span class="lunar-tag">{{ todayInfo.lunarMonth }}{{ todayInfo.lunarDay }}</span>
              </div>
              <div class="mini-grid-weeks">
                <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span
                ><span>五</span><span>六</span>
              </div>
              <div class="mini-grid-days">
                <div
                  v-for="d in calendarDays.slice(0, 35)"
                  :key="d.dateStr"
                  class="mini-day-cell"
                  :class="{
                    'not-current': !d.isCurrentMonth,
                    'is-today': d.isToday,
                    'has-events': d.hasEvents,
                  }"
                >
                  <span class="solar-num">{{ d.day }}</span>
                </div>
              </div>
            </div>

            <div class="grid-right-side">
              <h3 class="side-title">今日待办 ({{ todaySchedules.length }})</h3>
              <div class="side-event-list">
                <div v-if="todaySchedules.length === 0" class="empty-tip">今天暂无待办日程</div>
                <div
                  v-for="s in todaySchedules.slice(0, 4)"
                  :key="s.id"
                  class="side-event-item"
                  :class="{ completed: s.completed }"
                >
                  <span class="time-badge">{{ s.time }}</span>
                  <span class="item-text">{{ s.text }}</span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- Calendar Detail Modal -->
    <CalendarModal v-if="showDetailPanel" v-model:show="showDetailPanel" :engine="engine" />
  </WidgetShell>
</template>

<style scoped>
.calendar-widget {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  background: rgba(253, 246, 240, 0.82);
  color: #4a3728;
  padding: 12px;
}
.calendar-widget-1x2 {
  padding: 6px 8px !important;
}

/* 1x1 */
.calendar-tile-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
}
.calendar-tile-1x1 .day-num {
  font-size: 32px;
  font-weight: 800;
  line-height: 1.1;
  color: #c0392b;
}
.calendar-tile-1x1 .week-text {
  font-size: 11px;
  color: #7f8c8d;
}

/* 1x2 */
.calendar-tile-1x2 {
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
  gap: 8px;
}
.tile-date-block {
  display: flex;
  align-items: center;
  gap: 6px;
  border-right: 1px solid rgba(74, 55, 40, 0.15);
  padding-right: 8px;
  flex-shrink: 0;
}
.tile-date-block .day-num {
  font-size: 30px;
  font-weight: 800;
  color: #c0392b;
  line-height: 1;
}
.tile-date-meta {
  display: flex;
  flex-direction: column;
}
.tile-date-meta .month-week {
  font-size: 10px;
  font-weight: bold;
  white-space: nowrap;
  line-height: 1.2;
}
.tile-date-meta .lunar-text {
  font-size: 9px;
  color: #7f8c8d;
  white-space: nowrap;
  line-height: 1.2;
}
.tile-event-block {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
  flex: 1;
}
.tile-event-block .event-title {
  font-size: 9px;
  color: #95a5a6;
  font-weight: bold;
  white-space: nowrap;
  line-height: 1.2;
}
.tile-event-block .event-desc {
  font-size: 11px;
  color: #2c3e50;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 2px;
  line-height: 1.2;
}

/* 2x1 */
.calendar-tile-2x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
}
.calendar-tile-2x1 .tile-header {
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid rgba(74, 55, 40, 0.12);
  padding-bottom: 4px;
}
.calendar-tile-2x1 .tile-header .month-label {
  font-weight: bold;
}
.calendar-tile-2x1 .tile-header .week-label {
  color: #7f8c8d;
}
.calendar-tile-2x1 .tile-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 0;
}
.calendar-tile-2x1 .tile-body .day-num {
  font-size: 38px;
  font-weight: 900;
  color: #c0392b;
}
.calendar-tile-2x1 .tile-body .lunar-text {
  font-size: 11px;
  color: #7f8c8d;
}
.calendar-tile-2x1 .tile-footer {
  border-top: 1px solid rgba(74, 55, 40, 0.12);
  padding-top: 4px;
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 2x2 */
.calendar-tile-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.tile-header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  border-bottom: 1px solid rgba(74, 55, 40, 0.15);
  padding-bottom: 4px;
}
.tile-header-bar .date-label {
  font-weight: 800;
  font-size: 14px;
}
.tile-header-bar .lunar-tag {
  font-size: 11px;
  color: #c0392b;
  font-weight: bold;
}
.mini-grid-weeks {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
  font-size: 10px;
  color: #7f8c8d;
  margin-bottom: 4px;
}
.mini-grid-days {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-template-rows: repeat(5, 1fr);
  gap: 2px;
  flex: 1;
}
.mini-day-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: bold;
  border-radius: 4px;
  position: relative;
}
.mini-day-cell .solar-num {
  z-index: 1;
}
.mini-day-cell.not-current {
  opacity: 0.35;
}
.mini-day-cell.is-today {
  background: #c0392b;
  color: #fff;
  border-radius: 50%;
}
.mini-day-cell.has-events::after {
  content: '';
  position: absolute;
  bottom: 2px;
  width: 3px;
  height: 3px;
  background: #e67e22;
  border-radius: 50%;
}

/* 2x4 */
.calendar-tile-2x4 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  height: 100%;
  gap: 16px;
}
.grid-left-side {
  display: flex;
  flex-direction: column;
}
.grid-right-side {
  border-left: 1px dashed rgba(74, 55, 40, 0.2);
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.side-title {
  font-size: 12px;
  font-weight: 800;
  margin: 0 0 8px 0;
  color: #c0392b;
}
.side-event-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  overflow: hidden;
}
.empty-tip {
  font-size: 11px;
  color: #7f8c8d;
  text-align: center;
  margin-top: 16px;
}
.side-event-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  background: rgba(74, 55, 40, 0.05);
  padding: 4px 8px;
  border-radius: 6px;
}
.side-event-item.completed {
  opacity: 0.5;
  text-decoration: line-through;
}
.side-event-item .time-badge {
  font-weight: bold;
  color: #c0392b;
}
.side-event-item .item-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
