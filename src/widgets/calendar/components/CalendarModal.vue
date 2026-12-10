<script setup lang="ts">
import WidgetDialog from '../../../components/itab/WidgetDialog.vue'
import type { useCalendarEngine } from '../composables/useCalendarEngine'

const props = defineProps<{
  show: boolean
  engine: ReturnType<typeof useCalendarEngine>
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
}>()

const {
  currentYear,
  currentMonth,
  selectedDateStr,
  newEventTime,
  newEventText,
  selectedDateInfo,
  calendarDays,
  activeDateSchedules,
  prevMonthAction,
  nextMonthAction,
  toToday,
  selectDay,
  addEvent,
  toggleEvent,
  removeEvent,
} = props.engine
</script>

<template>
  <WidgetDialog
    :model-value="props.show"
    size="lg"
    :show-header="false"
    aria-label="万年历"
    panel-class="calendar-dialog-panel"
    @update:model-value="emit('update:show', $event)"
  >
    <div class="calendar-detail-window">
          <!-- Left: Calendar -->
          <div class="detail-calendar-panel">
            <header class="panel-header">
              <h2>万年历</h2>
              <div class="month-switcher">
                <button class="arrow-btn" type="button" @click="prevMonthAction">
                  <span class="material-symbols-outlined">chevron_left</span>
                </button>
                <span class="month-title">{{ currentYear }}年{{ currentMonth + 1 }}月</span>
                <button class="arrow-btn" type="button" @click="nextMonthAction">
                  <span class="material-symbols-outlined">chevron_right</span>
                </button>
                <button class="today-btn" type="button" @click="toToday">今天</button>
              </div>
            </header>

            <div class="calendar-table-head">
              <span>周日</span><span>周一</span><span>周二</span><span>周三</span><span>周四</span
              ><span>周五</span><span>周六</span>
            </div>

            <div class="calendar-table-body">
              <div
                v-for="d in calendarDays"
                :key="d.dateStr"
                class="calendar-table-cell"
                :class="{
                  'not-current-month': !d.isCurrentMonth,
                  'is-today': d.isToday,
                  'is-selected': d.dateStr === selectedDateStr,
                  'has-events': d.hasEvents,
                }"
                @click="selectDay(d.dateStr)"
              >
                <span class="cell-solar">{{ d.day }}</span>
                <span class="cell-lunar" :class="{ 'is-term': d.isTerm }">{{ d.lunarText }}</span>
                <span v-if="d.hasEvents" class="event-dot"></span>
              </div>
            </div>
          </div>

          <!-- Right: Schedule & Lunar Info -->
          <div class="detail-schedule-panel">
            <button class="close-window-btn" type="button" @click="emit('update:show', false)">
              <span class="material-symbols-outlined">close</span>
            </button>

            <header class="schedule-header">
              <div class="solar-row">
                <span class="day-large">{{ selectedDateInfo.day }}</span>
                <div class="solar-meta">
                  <span class="year-month"
                    >{{ selectedDateInfo.year }}年{{ selectedDateInfo.month }}月</span
                  >
                  <span class="weekday-lbl">{{ selectedDateInfo.weekDay }}</span>
                </div>
              </div>

              <div class="lunar-row">
                <span class="lunar-lbl"
                  >农历 {{ selectedDateInfo.lunarMonth }}{{ selectedDateInfo.lunarDay }}</span
                >
                <span class="lunar-gz"
                  >{{ selectedDateInfo.gzYear }}年 【属{{ selectedDateInfo.animal }}】</span
                >
                <span v-if="selectedDateInfo.term" class="term-lbl">{{
                  selectedDateInfo.term
                }}</span>
              </div>

              <!-- Auspicious details -->
              <div class="yiji-box">
                <div class="yi-item">
                  <span class="badge yi">宜</span><span class="val">{{ selectedDateInfo.yi }}</span>
                </div>
                <div class="ji-item">
                  <span class="badge ji">忌</span><span class="val">{{ selectedDateInfo.ji }}</span>
                </div>
              </div>
            </header>

            <main class="schedule-main">
              <h3>日程安排</h3>
              <div class="add-event-form">
                <input v-model="newEventTime" type="time" class="time-input" />
                <input
                  v-model="newEventText"
                  type="text"
                  class="text-input"
                  placeholder="输入日程内容..."
                  @keydown.enter="addEvent"
                />
                <button class="add-btn" type="button" @click="addEvent">添加</button>
              </div>

              <div class="event-list-container">
                <div v-if="activeDateSchedules.length === 0" class="empty-events-tip">
                  这天暂无行程安排
                </div>
                <div
                  v-for="item in activeDateSchedules"
                  :key="item.id"
                  class="event-list-item"
                  :class="{ completed: item.completed }"
                >
                  <input
                    type="checkbox"
                    :checked="item.completed"
                    class="event-checkbox"
                    @change="toggleEvent(item)"
                  />
                  <span class="event-time">{{ item.time }}</span>
                  <span class="event-text">{{ item.text }}</span>
                  <button class="delete-btn" type="button" @click="removeEvent(item.id)">
                    <span class="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </div>
            </main>
          </div>
    </div>
  </WidgetDialog>
</template>

<style scoped>
:global(.calendar-dialog-panel) {
  background: #fff;
  color: #2c3e50;
  border: 0;
}

.calendar-detail-window {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  width: 100%;
  height: 100%;
  flex: 1;
  min-height: 0;
  background: #fff;
  overflow: hidden;
  color: #2c3e50;
}

.detail-calendar-panel {
  padding: 24px;
  background: #fdfaf7;
  border-right: 1px solid #f2e6dc;
  display: flex;
  flex-direction: column;
}
.detail-calendar-panel .panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.detail-calendar-panel .panel-header h2 {
  font-size: 20px;
  font-weight: 800;
  color: #c0392b;
  margin: 0;
}
.month-switcher {
  display: flex;
  align-items: center;
  gap: 8px;
}
.month-switcher .arrow-btn {
  background: none;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #2c3e50;
}
.month-switcher .arrow-btn:hover {
  background: rgba(0, 0, 0, 0.05);
}
.month-switcher .month-title {
  font-weight: bold;
  font-size: 16px;
  min-width: 90px;
  text-align: center;
}
.month-switcher .today-btn {
  border: 1px solid #c0392b;
  background: transparent;
  color: #c0392b;
  border-radius: 16px;
  padding: 4px 12px;
  font-size: 12px;
  cursor: pointer;
  font-weight: bold;
}
.month-switcher .today-btn:hover {
  background: #c0392b;
  color: #fff;
}

.calendar-table-head {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
  font-size: 13px;
  font-weight: bold;
  color: #7f8c8d;
  margin-bottom: 8px;
}

.calendar-table-body {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-template-rows: repeat(6, 1fr);
  gap: 5px;
  flex: 1;
  min-height: 0;
}

.calendar-table-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  cursor: pointer;
  transition: all 150ms ease;
  position: relative;
  border: 1px solid transparent;
}
.calendar-table-cell:hover {
  background: rgba(192, 57, 43, 0.08);
}
.calendar-table-cell.not-current-month {
  opacity: 0.3;
}
.calendar-table-cell.is-selected {
  border-color: #c0392b;
  background: rgba(192, 57, 43, 0.05);
}
.calendar-table-cell.is-today {
  background: #c0392b;
  color: #fff !important;
}
.calendar-table-cell.is-today .cell-lunar {
  color: rgba(255, 255, 255, 0.8);
}
.calendar-table-cell .cell-solar {
  font-size: 16px;
  font-weight: bold;
}
.calendar-table-cell .cell-lunar {
  font-size: 10px;
  color: #7f8c8d;
  margin-top: 2px;
}
.calendar-table-cell .cell-lunar.is-term {
  color: #e67e22;
  font-weight: bold;
}
.calendar-table-cell.is-today .cell-lunar.is-term {
  color: #fff;
}
.calendar-table-cell .event-dot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 5px;
  height: 5px;
  background: #e67e22;
  border-radius: 50%;
}

.detail-schedule-panel {
  padding: 24px;
  display: flex;
  flex-direction: column;
  position: relative;
  min-height: 0;
}
.close-window-btn {
  position: absolute;
  top: 22px;
  right: 24px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #f3f4f6;
  border: 1px solid rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #64748b;
  transition:
    background 0.2s,
    color 0.2s;
}
.close-window-btn:hover {
  background: #e5e7eb;
  color: #1e293b;
}
.close-window-btn .material-symbols-outlined {
  font-size: 18px;
}

.schedule-header {
  border-bottom: 1px solid #f2f5f8;
  padding-bottom: 16px;
  margin-bottom: 16px;
}
.solar-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.solar-row .day-large {
  font-size: 48px;
  font-weight: 950;
  color: #c0392b;
  line-height: 1;
}
.solar-meta {
  display: flex;
  flex-direction: column;
}
.solar-meta .year-month {
  font-weight: 800;
  font-size: 14px;
}
.solar-meta .weekday-lbl {
  font-size: 12px;
  color: #7f8c8d;
}

.lunar-row {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.lunar-lbl {
  font-size: 14px;
  font-weight: bold;
}
.lunar-gz {
  font-size: 12px;
  color: #7f8c8d;
}
.term-lbl {
  background: #e67e22;
  color: #fff;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 10px;
  font-weight: bold;
}

.yiji-box {
  margin-top: 12px;
  background: #fdfaf7;
  border: 1px solid #f2e6dc;
  border-radius: 12px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.yi-item,
.ji-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}
.badge {
  font-weight: bold;
  padding: 1px 6px;
  border-radius: 4px;
  color: #fff;
}
.badge.yi {
  background: #2ecc71;
}
.badge.ji {
  background: #e74c3c;
}
.yiji-box .val {
  color: #555;
}

.schedule-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.schedule-main h3 {
  font-size: 14px;
  margin: 0 0 10px 0;
  font-weight: bold;
}
.add-event-form {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
.time-input {
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 8px;
  padding: 6px;
  outline: none;
  font-size: 13px;
}
.text-input {
  flex: 1;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 8px;
  padding: 6px 12px;
  outline: none;
  font-size: 13px;
}
.text-input:focus {
  border-color: #c0392b;
}
.add-event-form .add-btn {
  background: #c0392b;
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 6px 16px;
  font-size: 13px;
  cursor: pointer;
  font-weight: bold;
}
.add-event-form .add-btn:hover {
  background: #a93226;
}

.event-list-container {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-right: 4px;
}
.empty-events-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 120px;
  border: 1px dashed #e2e8f0;
  border-radius: 12px;
  background: #fafafa;
  color: #94a3b8;
  font-size: 13px;
}
.event-list-item {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #f8f9fa;
  padding: 10px 12px;
  border-radius: 10px;
  border-left: 3px solid #c0392b;
}
.event-list-item.completed {
  opacity: 0.5;
  border-left-color: #bdc3c7;
}
.event-list-item.completed .event-text {
  text-decoration: line-through;
}
.event-checkbox {
  cursor: pointer;
}
.event-time {
  font-weight: bold;
  font-size: 13px;
  color: #c0392b;
}
.event-text {
  flex: 1;
  font-size: 13px;
}
.event-list-item .delete-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: #bdc3c7;
  display: flex;
  align-items: center;
}
.event-list-item .delete-btn:hover {
  color: #e74c3c;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.22s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
