<script setup lang="ts">
import { computed, ref } from 'vue'
import solarLunar from 'solarlunar'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
}>()

const title = '万年历'

// 日程数据结构
interface ScheduleItem {
  id: string
  time: string // 格式: "HH:MM"
  text: string
  completed: boolean
}

// 存储结构：以 "YYYY-MM-DD" 为 key
type ScheduleData = Record<string, ScheduleItem[]>

const storageKey = 'itab-calendar-events'

const loadSchedules = (): ScheduleData => {
  try {
    const raw = localStorage.getItem(storageKey)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

const schedules = ref<ScheduleData>(loadSchedules())

const saveSchedules = () => {
  localStorage.setItem(storageKey, JSON.stringify(schedules.value))
}

// 时间状态
const today = new Date()
const currentYear = ref(today.getFullYear())
const currentMonth = ref(today.getMonth()) // 0 - 11
const selectedDateStr = ref(
  `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
)

// 详情面板弹窗控制
const showDetailPanel = ref(false)

// 新增日程输入
const newEventTime = ref('09:00')
const newEventText = ref('')

// 宜忌静态字典
const YI_LIST = [
  '祭祀',
  '祈福',
  '嫁娶',
  '出行',
  '开市',
  '交易',
  '纳财',
  '动土',
  '安葬',
  '修造',
  '立券',
  '栽种',
  '入学',
]
const JI_LIST = [
  '词讼',
  '安床',
  '作灶',
  '针灸',
  '掘井',
  '盖屋',
  '入殓',
  '移徙',
  '分居',
  '纳畜',
  '词讼',
  '探病',
  '出火',
]

interface SolarLunarResult {
  lYear: number
  lMonth: number
  lDay: number
  animal: string
  monthCn: string
  dayCn: string
  cYear: number
  cMonth: number
  cDay: number
  nWeek: number
  ncWeek: string
  isLeap: boolean
  term?: string
  gzYear?: string
  gzMonth?: string
  gzDay?: string
}

function getLunarInfo(y: number, m: number, d: number): SolarLunarResult {
  const res = solarLunar.solar2lunar(y, m, d)
  if (res === -1 || !res) {
    return {
      lYear: y,
      lMonth: m,
      lDay: d,
      animal: '',
      monthCn: '',
      dayCn: '',
      cYear: y,
      cMonth: m,
      cDay: d,
      nWeek: 1,
      ncWeek: '',
      isLeap: false,
      term: '',
      gzYear: '',
      gzMonth: '',
      gzDay: '',
    }
  }
  return res as SolarLunarResult
}

// 根据日期生成确定性的宜忌（哈希）
function getYiJi(year: number, month: number, day: number) {
  const seed = year * 10000 + month * 100 + day
  const hash = (seed * 9301 + 49297) % 233280
  const r1 = hash % YI_LIST.length
  const r2 = (hash + 3) % YI_LIST.length
  const r3 = hash % JI_LIST.length
  const r4 = (hash + 5) % JI_LIST.length

  const yi = [YI_LIST[r1], YI_LIST[r2]].filter((v, i, a) => a.indexOf(v) === i)
  const ji = [JI_LIST[r3], JI_LIST[r4]].filter((v, i, a) => a.indexOf(v) === i)

  return {
    yi: yi.join('、'),
    ji: ji.join('、'),
  }
}

// 计算选定日期的农历详情
const selectedDateInfo = computed(() => {
  const parts = selectedDateStr.value.split('-').map(Number)
  const y = parts[0] ?? today.getFullYear()
  const m = parts[1] ?? today.getMonth() + 1
  const d = parts[2] ?? today.getDate()
  const lunar = getLunarInfo(y, m, d)
  const yiji = getYiJi(y, m, d)
  return {
    year: y,
    month: m,
    day: d,
    lunarMonth: lunar.monthCn,
    lunarDay: lunar.dayCn,
    animal: lunar.animal,
    term: lunar.term || '',
    weekDay: lunar.ncWeek,
    gzYear: lunar.gzYear || '',
    gzMonth: lunar.gzMonth || '',
    gzDay: lunar.gzDay || '',
    yi: yiji.yi,
    ji: yiji.ji,
  }
})

// 今天的数据详情
const todayInfo = computed(() => {
  const y = today.getFullYear()
  const m = today.getMonth() + 1
  const d = today.getDate()
  const lunar = getLunarInfo(y, m, d)
  return {
    year: y,
    month: m,
    day: d,
    dateStr: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    lunarMonth: lunar.monthCn,
    lunarDay: lunar.dayCn,
    term: lunar.term || '',
    weekDay: lunar.ncWeek,
  }
})

// 今日日程
const todaySchedules = computed(() => {
  return schedules.value[todayInfo.value.dateStr] || []
})

// 下一个待办日程
const nextSchedule = computed(() => {
  const allDates = Object.keys(schedules.value).sort()
  const todayStr = todayInfo.value.dateStr
  for (const dateStr of allDates) {
    if (dateStr >= todayStr) {
      const activeList = (schedules.value[dateStr] || []).filter((s) => !s.completed)
      if (activeList.length > 0) {
        const sorted = [...activeList].sort((a, b) => a.time.localeCompare(b.time))
        const dateDesc = dateStr === todayStr ? '今天' : dateStr.slice(5)
        const first = sorted[0]
        if (first) {
          return `${dateDesc} ${first.time} ${first.text}`
        }
      }
    }
  }
  return '暂无待办日程'
})

// 计算当前月份日历网格的数据（共42天）
const calendarDays = computed(() => {
  const firstDayOfMonth = new Date(currentYear.value, currentMonth.value, 1)
  const startDayOfWeek = firstDayOfMonth.getDay()

  const days = []

  const prevMonthEnd = new Date(currentYear.value, currentMonth.value, 0).getDate()
  const prevMonthYear: number = currentMonth.value === 0 ? currentYear.value - 1 : currentYear.value
  const prevMonth: number = currentMonth.value === 0 ? 11 : currentMonth.value - 1

  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const d = prevMonthEnd - i
    const dateStr = `${prevMonthYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const lunar = getLunarInfo(prevMonthYear, prevMonth + 1, d)
    days.push({
      year: prevMonthYear,
      month: prevMonth,
      day: d,
      dateStr,
      isCurrentMonth: false,
      isToday: false,
      lunarText: lunar.term || lunar.dayCn,
      isTerm: !!lunar.term,
      hasEvents: (schedules.value[dateStr] || []).length > 0,
    })
  }

  const currentMonthEnd = new Date(currentYear.value, currentMonth.value + 1, 0).getDate()
  for (let d = 1; d <= currentMonthEnd; d++) {
    const dateStr = `${currentYear.value}-${String(currentMonth.value + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const isToday =
      currentYear.value === today.getFullYear() &&
      currentMonth.value === today.getMonth() &&
      d === today.getDate()
    const lunar = getLunarInfo(currentYear.value, currentMonth.value + 1, d)
    days.push({
      year: currentYear.value,
      month: currentMonth.value,
      day: d,
      dateStr,
      isCurrentMonth: true,
      isToday,
      lunarText: lunar.term || lunar.dayCn,
      isTerm: !!lunar.term,
      hasEvents: (schedules.value[dateStr] || []).length > 0,
    })
  }

  const remainingCells = 42 - days.length
  const nextMonthYear: number =
    currentMonth.value === 11 ? currentYear.value + 1 : currentYear.value
  const nextMonth: number = currentMonth.value === 11 ? 0 : currentMonth.value + 1

  for (let d = 1; d <= remainingCells; d++) {
    const dateStr = `${nextMonthYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const lunar = getLunarInfo(nextMonthYear, nextMonth + 1, d)
    days.push({
      year: nextMonthYear,
      month: nextMonth,
      day: d,
      dateStr,
      isCurrentMonth: false,
      isToday: false,
      lunarText: lunar.term || lunar.dayCn,
      isTerm: !!lunar.term,
      hasEvents: (schedules.value[dateStr] || []).length > 0,
    })
  }

  return days
})

// 月份操作
function prevMonthAction() {
  if (currentMonth.value === 0) {
    currentMonth.value = 11
    currentYear.value -= 1
  } else {
    currentMonth.value -= 1
  }
}

function nextMonthAction() {
  if (currentMonth.value === 11) {
    currentMonth.value = 0
    currentYear.value += 1
  } else {
    currentMonth.value += 1
  }
}

function toToday() {
  currentYear.value = today.getFullYear()
  currentMonth.value = today.getMonth()
  selectedDateStr.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
}

function selectDay(dateStr: string) {
  selectedDateStr.value = dateStr
}

const activeDateSchedules = computed(() => {
  return schedules.value[selectedDateStr.value] || []
})

function addEvent() {
  if (!newEventText.value.trim()) return
  const item: ScheduleItem = {
    id: `event_${Date.now()}`,
    time: newEventTime.value,
    text: newEventText.value.trim(),
    completed: false,
  }

  if (!schedules.value[selectedDateStr.value]) {
    schedules.value[selectedDateStr.value] = []
  }

  const list = schedules.value[selectedDateStr.value]
  if (list) {
    list.push(item)
    list.sort((a, b) => a.time.localeCompare(b.time))
  }
  saveSchedules()
  newEventText.value = ''
}

function toggleEvent(item: ScheduleItem) {
  item.completed = !item.completed
  saveSchedules()
}

function removeEvent(itemId: string) {
  const list = schedules.value[selectedDateStr.value]
  if (list) {
    schedules.value[selectedDateStr.value] = list.filter((item) => item.id !== itemId)
    if (schedules.value[selectedDateStr.value]?.length === 0) {
      delete schedules.value[selectedDateStr.value]
    }
    saveSchedules()
  }
}

// 解决拖拽冲突的 pointer 监控逻辑
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)
const dragClickThreshold = 6

function handlePointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  pointerStart.value = { x: event.clientX, y: event.clientY }
  hasDragged.value = false
}

function handlePointerMove(event: PointerEvent) {
  if (!pointerStart.value) return
  const dist = Math.hypot(
    event.clientX - pointerStart.value.x,
    event.clientY - pointerStart.value.y,
  )
  if (dist > dragClickThreshold) {
    hasDragged.value = true
  }
}

function handlePointerUp(event: PointerEvent) {
  if (event.button !== 0) return
  if (hasDragged.value) {
    pointerStart.value = null
    hasDragged.value = false
    return
  }
  pointerStart.value = null
  hasDragged.value = false

  const target = event.target as HTMLElement
  if (target.closest('button') || target.closest('input') || target.closest('textarea')) {
    return
  }

  showDetailPanel.value = true
}
</script>

<template>
  <div class="calendar-widget-shell" :class="`calendar-widget-shell-${layoutSize}`">
    <article
      class="calendar-widget"
      :class="`calendar-widget-${layoutSize}`"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <!-- 1x1 极小尺寸 -->
      <div v-if="layoutSize === '1x1'" class="calendar-tile-1x1">
        <span class="day-num">{{ todayInfo.day }}</span>
        <span class="week-text">{{ todayInfo.weekDay }}</span>
      </div>

      <!-- 1x2 扁长尺寸 -->
      <div v-else-if="layoutSize === '1x2'" class="calendar-tile-1x2">
        <div class="tile-date-block">
          <span class="day-num">{{ todayInfo.day }}</span>
          <div class="tile-date-meta">
            <span class="month-week"
              >{{ todayInfo.year }}年{{ todayInfo.month }}月 {{ todayInfo.weekDay }}</span
            >
            <span class="lunar-text">农历 {{ todayInfo.lunarMonth }}{{ todayInfo.lunarDay }}</span>
          </div>
        </div>
        <div class="tile-event-block">
          <span class="event-title">下个日程</span>
          <span class="event-desc">{{ nextSchedule }}</span>
        </div>
      </div>

      <!-- 2x1 窄高尺寸 -->
      <div v-else-if="layoutSize === '2x1'" class="calendar-tile-2x1">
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

      <!-- 2x2 标准网格尺寸 -->
      <div v-else-if="layoutSize === '2x2'" class="calendar-tile-2x2">
        <div class="tile-header-bar">
          <span class="date-label">{{ todayInfo.year }}年{{ todayInfo.month }}月</span>
          <span class="lunar-tag">{{ todayInfo.lunarMonth }}{{ todayInfo.lunarDay }}</span>
        </div>
        <div class="mini-grid-weeks">
          <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span
          ><span>六</span>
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

      <!-- 2x4 宽磁贴尺寸 -->
      <div v-else-if="layoutSize === '2x4'" class="calendar-tile-2x4">
        <!-- 左侧日历网格 -->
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
        <!-- 右侧今日日程 -->
        <div class="grid-right-side">
          <h3 class="side-title">今日日程 ({{ todaySchedules.length }})</h3>
          <div class="side-event-list">
            <div v-if="todaySchedules.length === 0" class="empty-tip">
              今日暂无行程，双击管理日程
            </div>
            <div
              v-for="item in todaySchedules.slice(0, 3)"
              :key="item.id"
              class="side-event-item"
              :class="{ completed: item.completed }"
            >
              <span class="time-badge">{{ item.time }}</span>
              <span class="item-text">{{ item.text }}</span>
            </div>
          </div>
        </div>
      </div>
    </article>

    <span class="calendar-widget-label">{{ title }}</span>

    <!-- 详情弹出面板 -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div
          v-if="showDetailPanel"
          class="calendar-detail-overlay"
          @click.self="showDetailPanel = false"
        >
          <div class="calendar-detail-window">
            <!-- 左侧万年历 -->
            <div class="detail-calendar-panel">
              <header class="panel-header">
                <h2>万年历</h2>
                <div class="month-switcher">
                  <button class="arrow-btn" @click="prevMonthAction">
                    <span class="material-symbols-outlined">chevron_left</span>
                  </button>
                  <span class="month-title">{{ currentYear }}年{{ currentMonth + 1 }}月</span>
                  <button class="arrow-btn" @click="nextMonthAction">
                    <span class="material-symbols-outlined">chevron_right</span>
                  </button>
                  <button class="today-btn" @click="toToday">今天</button>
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

            <!-- 右侧日程管理与黄历详情 -->
            <div class="detail-schedule-panel">
              <button class="close-window-btn" @click="showDetailPanel = false">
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

                <!-- 宜忌区 -->
                <div class="yiji-box">
                  <div class="yi-item">
                    <span class="badge yi">宜</span
                    ><span class="val">{{ selectedDateInfo.yi }}</span>
                  </div>
                  <div class="ji-item">
                    <span class="badge ji">忌</span
                    ><span class="val">{{ selectedDateInfo.ji }}</span>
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
                  <button class="add-btn" @click="addEvent">添加</button>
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
                    <button class="delete-btn" @click="removeEvent(item.id)">
                      <span class="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                </div>
              </main>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.calendar-widget-shell {
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
}

.calendar-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
}
.calendar-widget-shell-2x1 {
  --tile-h: var(--widget-h-2);
}
.calendar-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.calendar-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}

.calendar-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  border-radius: var(--widget-radius-2x2, 32px);
  background: rgba(253, 246, 240, 0.82); /* 精美古风象牙白 */
  color: #4a3728;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.4),
    0 12px 36px rgba(0, 0, 0, 0.1);
  transition:
    transform 220ms ease,
    box-shadow 220ms ease;
  cursor: pointer;
  padding: 12px;
}

.calendar-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.calendar-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.calendar-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.calendar-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.calendar-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

.calendar-widget:hover {
  transform: scale(1.02);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.4),
    0 18px 48px rgba(0, 0, 0, 0.15);
}

.calendar-widget-label {
  position: absolute;
  top: calc(100% + 4px);
  left: 50%;
  color: rgba(255, 255, 255, 0.85);
  font-size: 11px;
  font-weight: bold;
  transform: translateX(-50%);
  white-space: nowrap;
}

/* 1x1 极小尺寸 */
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
  color: #c0392b; /* 中式红高亮 */
}
.calendar-tile-1x1 .week-text {
  font-size: 11px;
  color: #7f8c8d;
}

/* 1x2 扁长尺寸 */
.calendar-tile-1x2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  height: 100%;
  align-items: center;
}
.tile-date-block {
  display: flex;
  align-items: center;
  gap: 8px;
  border-right: 1px solid rgba(74, 55, 40, 0.15);
}
.tile-date-block .day-num {
  font-size: 36px;
  font-weight: 800;
  color: #c0392b;
}
.tile-date-meta {
  display: flex;
  flex-direction: column;
}
.tile-date-meta .month-week {
  font-size: 11px;
  font-weight: bold;
}
.tile-date-meta .lunar-text {
  font-size: 10px;
  color: #7f8c8d;
}
.tile-event-block {
  display: flex;
  flex-direction: column;
  padding-left: 12px;
  overflow: hidden;
}
.tile-event-block .event-title {
  font-size: 10px;
  color: #95a5a6;
  font-weight: bold;
}
.tile-event-block .event-desc {
  font-size: 12px;
  color: #2c3e50;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 2x1 窄高尺寸 */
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

/* 2x2 网格设计 */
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

/* 2x4 宽磁贴尺寸 */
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

/* ================== 详情面板 ================== */
.calendar-detail-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(10px);
  animation: fadeIn 220ms ease-out;
}

.calendar-detail-window {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  width: min(920px, calc(100vw - 48px));
  height: min(600px, calc(100vh - 48px));
  border-radius: 24px;
  background: #fff;
  overflow: hidden;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  color: #2c3e50;
  animation: zoomIn 220ms cubic-bezier(0.16, 1, 0.3, 1);
}

/* 详情左侧日历 */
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
  color: #8e44ad;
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
  margin-bottom: 12px;
}

.calendar-table-body {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-template-rows: repeat(6, 1fr);
  gap: 6px;
  flex: 1;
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

/* 详情右侧日程管理 */
.detail-schedule-panel {
  padding: 24px;
  display: flex;
  flex-direction: column;
  position: relative;
}
.close-window-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  background: none;
  border: none;
  cursor: pointer;
  color: #95a5a6;
}
.close-window-btn:hover {
  color: #2c3e50;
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

/* 日程管理主体 */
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
  text-align: center;
  color: #bdc3c7;
  font-size: 13px;
  margin-top: 32px;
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

/* 动效 */
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes zoomIn {
  from {
    transform: scale(0.95);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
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
