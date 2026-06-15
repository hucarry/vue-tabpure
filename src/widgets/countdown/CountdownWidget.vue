<script setup lang="ts">
import { computed, ref, onMounted, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'
import { useItabStore } from '../../stores/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const itabStore = useItabStore()

// State
const showDetailPanel = ref(false)
const templateSize = ref<'2x2' | '2x4'>('2x2')

// Drag protection
const dragClickThreshold = 5
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)

function isPrimaryPointer(event: PointerEvent | MouseEvent) {
  return event.button === 0
}

function getPointerDistance(event: PointerEvent | MouseEvent) {
  if (!pointerStart.value) return 0
  const dx = event.clientX - pointerStart.value.x
  const dy = event.clientY - pointerStart.value.y
  return Math.sqrt(dx * dx + dy * dy)
}

function handlePointerDown(event: PointerEvent) {
  if (!isPrimaryPointer(event)) return
  pointerStart.value = { x: event.clientX, y: event.clientY }
  hasDragged.value = false
}

function handlePointerMove(event: PointerEvent) {
  if (getPointerDistance(event) > dragClickThreshold) {
    hasDragged.value = true
  }
}

function handlePointerCancel() {
  pointerStart.value = null
  hasDragged.value = false
}

// Settings Structure
interface CountdownSettings {
  title: string
  eventName: string
  targetDate: string
  repeat: 'none' | 'yearly' | 'monthly' | 'weekly'
  fontColor: string
  backgroundType: 'color' | 'image'
  backgroundColor: string
  backgroundImage: string
  fontFamily: string
  themeType?: 'memorial' | 'countdown' | 'love'
}

const defaultSettings: CountdownSettings = {
  title: '纪念日',
  eventName: '你在世界已经',
  targetDate: '1997-10-01',
  repeat: 'none',
  fontColor: '#000000',
  backgroundType: 'color',
  backgroundColor: '#f2ebd9',
  backgroundImage: '',
  fontFamily: 'system-ui',
  themeType: 'memorial',
}

const settings = ref<CountdownSettings>({ ...defaultSettings })

// Load settings for specific widgetId instance
function loadSettings() {
  if (!props.widgetId) {
    settings.value = { ...defaultSettings }
    return
  }
  const key = `itab-countdown-settings-${props.widgetId}`
  const saved = localStorage.getItem(key)
  if (saved) {
    try {
      settings.value = JSON.parse(saved)
    } catch (e) {
      settings.value = { ...defaultSettings }
    }
  } else {
    settings.value = { ...defaultSettings }
  }
}

function saveSettings() {
  if (!props.widgetId) return
  const key = `itab-countdown-settings-${props.widgetId}`
  localStorage.setItem(key, JSON.stringify(settings.value))
}

onMounted(() => {
  loadSettings()
})

watch(
  () => props.widgetId,
  () => {
    loadSettings()
  },
)

// Form editing temporary state
const formState = ref<CountdownSettings>({ ...defaultSettings })

function openDetailPanel(event: PointerEvent | MouseEvent) {
  if (!isPrimaryPointer(event)) {
    pointerStart.value = null
    hasDragged.value = false
    return
  }

  const isDragClick = hasDragged.value || getPointerDistance(event) > dragClickThreshold
  pointerStart.value = null
  hasDragged.value = false

  if (isDragClick) {
    event.preventDefault()
    event.stopPropagation()
    return
  }

  // Prevent opening if clicked inside control buttons
  const target = event.target as HTMLElement
  if (target.closest('button') || target.closest('input')) {
    return
  }

  loadSettings()
  formState.value = JSON.parse(JSON.stringify(settings.value))
  showDetailPanel.value = true
}

function closeDetailPanel() {
  showDetailPanel.value = false
}

// Preset templates list
interface PresetTemplate {
  name: string
  label: string
  settings: CountdownSettings
}

const templates: PresetTemplate[] = [
  {
    name: '纪念日',
    label: '纪念日',
    settings: {
      title: '纪念日',
      eventName: '你在世界已经',
      targetDate: '1997-10-01',
      repeat: 'none',
      fontColor: '#51675f',
      backgroundType: 'color',
      backgroundColor: '#f2ebd9',
      backgroundImage: '',
      fontFamily: 'system-ui',
      themeType: 'memorial',
    },
  },
  {
    name: '倒数日',
    label: '倒数日',
    settings: {
      title: '倒数日',
      eventName: '发工资还有',
      targetDate: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-25`,
      repeat: 'monthly',
      fontColor: '#1d4ed8',
      backgroundType: 'color',
      backgroundColor: '#ffffff',
      backgroundImage: '',
      fontFamily: 'system-ui',
      themeType: 'countdown',
    },
  },
  {
    name: '恋爱日期',
    label: '恋爱日期',
    settings: {
      title: '恋爱日期',
      eventName: '和她❤️恋爱已经',
      targetDate: '2021-02-28',
      repeat: 'none',
      fontColor: '#ef4444',
      backgroundType: 'color',
      backgroundColor: '#fff5f5',
      backgroundImage: '',
      fontFamily: 'system-ui',
      themeType: 'love',
    },
  },
]

function applyTemplate(tpl: PresetTemplate) {
  formState.value = JSON.parse(JSON.stringify(tpl.settings))
}

// Palette Options
const fontColors = [
  '#ffffff',
  '#000000',
  '#3b82f6',
  '#f43f5e',
  '#06b6d4',
  '#a78bfa',
  '#ec4899',
  '#fef08a',
  '#d97706',
  '#22c55e',
]

const bgColors = [
  '#ffffff',
  '#facc15',
  '#ef4444',
  '#451a03',
  '#22c55e',
  '#1d4ed8',
  '#f2ebd9',
  '#f3f4f6',
  '#111827',
  '#b91c1c',
  '#0284c7',
  '#0d9488',
  '#14b8a6',
]

const bgImages = [
  { name: '晨曦', value: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)' },
  { name: '幽蓝', value: 'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)' },
  { name: '麦田', value: 'linear-gradient(120deg, #fdfbf7 0%, #e1dec9 100%)' },
  { name: '夕阳', value: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)' },
  { name: '幻境', value: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)' },
  { name: '极光', value: 'linear-gradient(to top, #9890e3 0%, #b1f2ff 100%)' },
]

const fontFamilies = [
  { name: '系统默认', value: 'system-ui, sans-serif' },
  { name: '优雅仿宋', value: 'FangSong, STFangsong, serif' },
  { name: '硬朗黑体', value: '"SimHei", "STHeiti", sans-serif' },
  { name: '古雅宋体', value: '"SimSun", "STSong", serif' },
  { name: '华文行楷', value: '"STXingkai", cursive' },
]

const commonEvents = [
  '生日',
  '放假',
  '发工资',
  '新年',
  '结婚纪念日',
  '相识纪念日',
  '高考',
  '立冬',
  '中秋节',
]

const showCommonEvents = ref(false)

function selectCommonEvent(eventStr: string) {
  formState.value.eventName = eventStr
  showCommonEvents.value = false
}

// Save & Add functions
function handleSave() {
  settings.value = JSON.parse(JSON.stringify(formState.value))
  saveSettings()
  closeDetailPanel()
}

function handleAdd() {
  // Save settings first, then trigger addition of a new instance
  itabStore.addWidgetToTab(itabStore.activeTab, 'component:countdown')
  // For the newly created widget instance, it will be rendered on the desktop and load its own defaultSettings
  closeDetailPanel()
}

// Days Calculation Helper
function calculateDays(eventName: string, targetDateStr: string, repeat: string) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let target = new Date(targetDateStr)
  target.setHours(0, 0, 0, 0)

  // Handle Repeat calculations to get next target date
  if (repeat !== 'none') {
    if (repeat === 'yearly') {
      const next = new Date(target)
      next.setFullYear(today.getFullYear())
      if (next.getTime() < today.getTime()) {
        next.setFullYear(today.getFullYear() + 1)
      }
      target = next
    } else if (repeat === 'monthly') {
      const next = new Date(target)
      next.setFullYear(today.getFullYear())
      next.setMonth(today.getMonth())
      if (next.getTime() < today.getTime()) {
        next.setMonth(today.getMonth() + 1)
      }
      target = next
    } else if (repeat === 'weekly') {
      const next = new Date(today)
      const currentDay = today.getDay()
      const targetDay = target.getDay()
      let diffDays = targetDay - currentDay
      if (diffDays <= 0) {
        diffDays += 7
      }
      next.setDate(today.getDate() + diffDays)
      target = next
    }
  }

  const timeDiff = target.getTime() - today.getTime()
  const daysDiff = Math.round(timeDiff / (24 * 3600 * 1000))

  if (daysDiff === 0) {
    return { value: 0, label: '今天', type: 'today' }
  } else if (daysDiff < 0) {
    // Past date (Memorial day)
    return { value: Math.abs(daysDiff), label: '天', type: 'memorial' }
  } else {
    // Future date (Countdown)
    return { value: daysDiff, label: '天', type: 'countdown' }
  }
}

const computedDays = computed(() => {
  return calculateDays(settings.value.eventName, settings.value.targetDate, settings.value.repeat)
})

// Preview computed days
const previewDays = computed(() => {
  return calculateDays(
    formState.value.eventName,
    formState.value.targetDate,
    formState.value.repeat,
  )
})

// Mini Calendar Calculations for 2x4
const calendarData = computed(() => {
  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth()

  const firstDay = new Date(year, month, 1)
  const startDayOfWeek = firstDay.getDay() // 0 is Sunday
  const totalDays = new Date(year, month + 1, 0).getDate()

  const days = []

  // Previous month padding
  const prevMonthDays = new Date(year, month, 0).getDate()
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    days.push({
      day: prevMonthDays - i,
      isCurrentMonth: false,
    })
  }

  // Current month days
  for (let d = 1; d <= totalDays; d++) {
    days.push({
      day: d,
      isCurrentMonth: true,
      isToday: d === today.getDate(),
    })
  }

  // Next month padding
  const remaining = 42 - days.length
  for (let i = 1; i <= remaining; i++) {
    days.push({
      day: i,
      isCurrentMonth: false,
    })
  }

  return {
    year,
    month: month + 1,
    days,
  }
})

// Background styling computing helper
function getBackgroundStyle(s: CountdownSettings) {
  if (s.backgroundType === 'image') {
    return {
      background: s.backgroundImage || 'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
    }
  }
  return {
    backgroundColor: s.backgroundColor || '#ffffff',
  }
}
</script>

<template>
  <div class="countdown-widget-shell" :class="`countdown-widget-shell-${layoutSize}`">
    <!-- Main Widget Card -->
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
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointercancel="handlePointerCancel"
      @dblclick.stop="openDetailPanel"
    >
      <!-- Widget Content Wrapper based on Layout Sizes -->
      <div v-if="layoutSize === '2x4'" class="layout-body-2x4">
        <!-- Left half: Countdown main info -->
        <div class="countdown-info-pane">
          <!-- Top bar block for Countdown theme -->
          <div v-if="settings.themeType === 'countdown'" class="countdown-header-band">
            {{ settings.eventName }}
          </div>

          <div class="countdown-main-content">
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

        <!-- Right half: Mini Calendar -->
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

      <!-- Layout 1x2 (horizontal card) -->
      <div v-else-if="layoutSize === '1x2'" class="layout-body-1x2">
        <span class="countdown-1x2-title">{{ settings.eventName }}</span>
        <span class="countdown-1x2-val">{{ computedDays.value }}{{ computedDays.label }}</span>
      </div>

      <!-- Layout 2x1 (vertical card) -->
      <div v-else-if="layoutSize === '2x1'" class="layout-body-2x1">
        <span class="countdown-2x1-title">{{ settings.eventName }}</span>
        <span class="countdown-2x1-val">{{ computedDays.value }}</span>
        <span class="countdown-2x1-date">{{ settings.targetDate }}</span>
      </div>

      <!-- Layout 1x1 (small tile) -->
      <div v-else-if="layoutSize === '1x1'" class="layout-body-1x1">
        <span class="material-symbols-outlined icon-1x1">
          {{ settings.themeType === 'love' ? 'favorite' : 'calendar_today' }}
        </span>
        <span class="countdown-1x1-val">{{ computedDays.value }}</span>
      </div>

      <!-- 2x2 Standard layout -->
      <div v-else class="layout-body-standard">
        <!-- Top bar block for Countdown theme -->
        <div v-if="settings.themeType === 'countdown'" class="countdown-header-band">
          {{ settings.eventName }}
        </div>

        <div class="countdown-main-content">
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
    </article>

    <!-- Label below card in Desktop view -->
    <span class="countdown-widget-label">{{ settings.title }}</span>

    <!-- Teleport modal overlay for editing -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showDetailPanel" class="countdown-modal-overlay" @click.self="closeDetailPanel">
          <div class="countdown-modal-container">
            <header class="modal-header">
              <h2>编辑倒数日</h2>
              <button class="modal-close-btn" type="button" @click="closeDetailPanel">
                <span class="material-symbols-outlined">close</span>
              </button>
            </header>

            <main class="modal-layout">
              <!-- Left pane: Template lists -->
              <section class="modal-left-pane">
                <h3 class="pane-title">组件模板列表</h3>

                <!-- Layout size tabs -->
                <div class="size-tabs">
                  <button
                    class="size-tab-btn"
                    :class="{ active: templateSize === '2x2' }"
                    type="button"
                    @click="templateSize = '2x2'"
                  >
                    2x2
                  </button>
                  <button
                    class="size-tab-btn"
                    :class="{ active: templateSize === '2x4' }"
                    type="button"
                    @click="templateSize = '2x4'"
                  >
                    2x4
                  </button>
                </div>

                <!-- Template Items Grid -->
                <div class="templates-grid">
                  <div
                    v-for="tpl in templates"
                    :key="tpl.name"
                    class="template-item-card"
                    :class="{ active: formState.themeType === tpl.settings.themeType }"
                    @click="applyTemplate(tpl)"
                  >
                    <!-- Template Card Preview -->
                    <div
                      class="template-card-preview"
                      :class="[
                        `preview-${templateSize}`,
                        { 'is-countdown-theme': tpl.settings.themeType === 'countdown' },
                      ]"
                      :style="[
                        getBackgroundStyle(tpl.settings),
                        { color: tpl.settings.fontColor, fontFamily: tpl.settings.fontFamily },
                      ]"
                    >
                      <div v-if="templateSize === '2x4'" class="layout-body-2x4">
                        <div class="countdown-info-pane">
                          <div
                            v-if="tpl.settings.themeType === 'countdown'"
                            class="countdown-header-band"
                          >
                            {{ tpl.settings.eventName }}
                          </div>
                          <div class="countdown-main-content">
                            <span
                              v-if="tpl.settings.themeType !== 'countdown'"
                              class="countdown-event-name"
                              >{{ tpl.settings.eventName }}</span
                            >
                            <div class="countdown-number-row">
                              <span class="countdown-number">1024</span>
                              <span class="countdown-unit">天</span>
                            </div>
                          </div>
                        </div>
                        <div class="calendar-pane">
                          <div class="calendar-week-labels">
                            <span>日</span><span>一</span><span>二</span><span>三</span
                            ><span>四</span><span>五</span><span>六</span>
                          </div>
                          <div class="calendar-days-grid">
                            <span class="calendar-day">1</span><span class="calendar-day">2</span
                            ><span class="calendar-day">3</span><span class="calendar-day">4</span
                            ><span class="calendar-day">5</span>
                          </div>
                        </div>
                      </div>

                      <div v-else class="layout-body-standard">
                        <div
                          v-if="tpl.settings.themeType === 'countdown'"
                          class="countdown-header-band"
                        >
                          {{ tpl.settings.eventName }}
                        </div>
                        <div class="countdown-main-content">
                          <span
                            v-if="tpl.settings.themeType !== 'countdown'"
                            class="countdown-event-name"
                            >{{ tpl.settings.eventName }}</span
                          >
                          <div class="countdown-number-row">
                            <span class="countdown-number">1024</span>
                            <span class="countdown-unit">天</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <span class="template-label">{{ tpl.label }}</span>
                  </div>
                </div>
              </section>

              <!-- Right pane: Live Preview & Editor Form -->
              <section class="modal-right-pane">
                <!-- Live Preview area -->
                <div class="live-preview-box">
                  <div
                    class="preview-widget"
                    :class="[
                      `countdown-widget-${templateSize}`,
                      { 'is-countdown-theme': formState.themeType === 'countdown' },
                    ]"
                    :style="[
                      getBackgroundStyle(formState),
                      { color: formState.fontColor, fontFamily: formState.fontFamily },
                    ]"
                  >
                    <div v-if="templateSize === '2x4'" class="layout-body-2x4">
                      <div class="countdown-info-pane">
                        <div
                          v-if="formState.themeType === 'countdown'"
                          class="countdown-header-band"
                        >
                          {{ formState.eventName }}
                        </div>
                        <div class="countdown-main-content">
                          <h3
                            v-if="formState.themeType !== 'countdown'"
                            class="countdown-event-name"
                          >
                            {{ formState.eventName }}
                          </h3>
                          <div class="countdown-number-row">
                            <span class="countdown-number">{{ previewDays.value }}</span>
                            <span class="countdown-unit">{{ previewDays.label }}</span>
                          </div>
                          <span class="countdown-date-footer">{{ formState.targetDate }}</span>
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

                    <div v-else class="layout-body-standard">
                      <div v-if="formState.themeType === 'countdown'" class="countdown-header-band">
                        {{ formState.eventName }}
                      </div>
                      <div class="countdown-main-content">
                        <h3 v-if="formState.themeType !== 'countdown'" class="countdown-event-name">
                          {{ formState.eventName }}
                        </h3>
                        <div class="countdown-number-row">
                          <span class="countdown-number">{{ previewDays.value }}</span>
                          <span class="countdown-unit">{{ previewDays.label }}</span>
                        </div>
                        <span class="countdown-date-footer">{{ formState.targetDate }}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Form Controls -->
                <div class="editor-form">
                  <!-- Event Name -->
                  <div class="form-row">
                    <label class="form-label">事件名称</label>
                    <div class="input-with-dropdown">
                      <input
                        v-model="formState.eventName"
                        class="form-input"
                        placeholder="输入事件名称"
                      />
                      <button
                        class="common-events-btn"
                        type="button"
                        @click="showCommonEvents = !showCommonEvents"
                      >
                        常用事件
                      </button>

                      <!-- Common Events Dropdown -->
                      <div v-if="showCommonEvents" class="common-events-dropdown">
                        <span
                          v-for="ev in commonEvents"
                          :key="ev"
                          class="common-event-option"
                          @click="selectCommonEvent(ev)"
                        >
                          {{ ev }}
                        </span>
                      </div>
                    </div>
                  </div>

                  <!-- Date selection -->
                  <div class="form-row">
                    <label class="form-label">日期</label>
                    <div class="date-picker-row">
                      <input
                        v-model="formState.targetDate"
                        type="date"
                        class="form-input date-input"
                      />
                      <select v-model="formState.repeat" class="form-select">
                        <option value="none">不重复</option>
                        <option value="yearly">每年</option>
                        <option value="monthly">每月</option>
                        <option value="weekly">每周</option>
                      </select>
                    </div>
                  </div>

                  <!-- Font Color Picker -->
                  <div class="form-row">
                    <label class="form-label">字体颜色</label>
                    <div class="color-picker-row">
                      <button
                        v-for="color in fontColors"
                        :key="color"
                        class="color-dot"
                        :style="{ backgroundColor: color }"
                        :class="{ active: formState.fontColor === color }"
                        type="button"
                        @click="formState.fontColor = color"
                      ></button>
                      <!-- Custom color input -->
                      <label class="color-dot custom-color-picker">
                        <input
                          v-model="formState.fontColor"
                          type="color"
                          class="hidden-color-input"
                        />
                        <span class="material-symbols-outlined picker-icon">palette</span>
                      </label>
                    </div>
                  </div>

                  <!-- Background selection -->
                  <div class="form-row">
                    <label class="form-label">背景</label>
                    <div class="bg-type-tabs">
                      <button
                        class="bg-type-btn"
                        :class="{ active: formState.backgroundType === 'color' }"
                        type="button"
                        @click="formState.backgroundType = 'color'"
                      >
                        颜色
                      </button>
                      <button
                        class="bg-type-btn"
                        :class="{ active: formState.backgroundType === 'image' }"
                        type="button"
                        @click="formState.backgroundType = 'image'"
                      >
                        渐变/图片
                      </button>
                    </div>

                    <!-- Background Colors -->
                    <div
                      v-if="formState.backgroundType === 'color'"
                      class="color-picker-row bg-picker-row"
                    >
                      <button
                        v-for="color in bgColors"
                        :key="color"
                        class="color-dot"
                        :style="{ backgroundColor: color }"
                        :class="{ active: formState.backgroundColor === color }"
                        type="button"
                        @click="formState.backgroundColor = color"
                      ></button>
                      <label class="color-dot custom-color-picker">
                        <input
                          v-model="formState.backgroundColor"
                          type="color"
                          class="hidden-color-input"
                        />
                        <span class="material-symbols-outlined picker-icon">palette</span>
                      </label>
                    </div>

                    <!-- Background Gradients -->
                    <div v-else class="gradient-picker-row">
                      <button
                        v-for="img in bgImages"
                        :key="img.name"
                        class="gradient-option-btn"
                        :style="{ background: img.value }"
                        :class="{ active: formState.backgroundImage === img.value }"
                        type="button"
                        @click="formState.backgroundImage = img.value"
                        :title="img.name"
                      ></button>
                    </div>
                  </div>

                  <!-- Font family selection -->
                  <div class="form-row">
                    <label class="form-label">字体</label>
                    <select v-model="formState.fontFamily" class="form-select font-family-select">
                      <option v-for="font in fontFamilies" :key="font.value" :value="font.value">
                        {{ font.name }}
                      </option>
                    </select>
                  </div>
                </div>
              </section>
            </main>

            <!-- Bottom action buttons -->
            <footer class="modal-footer">
              <button class="footer-btn primary-btn" type="button" @click="handleSave">
                修改完成
              </button>
              <button class="footer-btn secondary-btn" type="button" @click="handleAdd">
                添加为新组件
              </button>
            </footer>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
/* Widget Base Styles */
.countdown-widget-shell {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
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
  --widget-h-4: calc(3 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));
}

.countdown-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}

.countdown-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.countdown-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.countdown-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.countdown-widget {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  border: 0;
  border-radius: var(--widget-radius-2x2, 32px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.25),
    0 20px 48px rgba(0, 0, 0, 0.15);
  transition:
    filter 220ms ease,
    transform 220ms ease;
  transform-origin: left top;
  cursor: pointer;
  touch-action: none;
  width: 100%;
  height: 100%;
}

.countdown-widget:hover {
  filter: saturate(1.05) brightness(1.05);
  transform: scale(1.02);
}

.countdown-widget-1x1 {
  width: var(--icon-w) !important;
  min-width: var(--icon-w);
  height: var(--icon-w) !important;
  min-height: var(--icon-w);
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}

.countdown-widget-1x2 {
  width: var(--widget-w-2) !important;
  height: var(--icon-w) !important;
  border-radius: var(--widget-radius-1x2, 28px) !important;
}

.countdown-widget-2x1 {
  width: var(--icon-w) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x1, 30px) !important;
}

.countdown-widget-2x2 {
  width: var(--widget-w-2) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x2, 32px) !important;
}

.countdown-widget-2x4 {
  width: var(--widget-w-4) !important;
  height: var(--widget-h-2) !important;
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

/* 1x1 Layout styles */
.layout-body-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  width: 100%;
  gap: 2px;
  padding: 4px;
  box-sizing: border-box;
}

.icon-1x1 {
  font-size: 20px !important;
  opacity: 0.8;
}

.countdown-1x1-val {
  font-size: 15px;
  font-weight: 800;
  line-height: 1.1;
}

/* 1x2 Layout styles */
.layout-body-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  width: 100%;
  padding: 0 16px;
  box-sizing: border-box;
}

.countdown-1x2-title {
  font-size: 13px;
  font-weight: 700;
  opacity: 0.8;
  max-width: 60%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.countdown-1x2-val {
  font-size: 15px;
  font-weight: 800;
}

/* 2x1 Layout styles */
.layout-body-2x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  width: 100%;
  padding: 16px 8px;
  box-sizing: border-box;
  text-align: center;
}

.countdown-2x1-title {
  font-size: 12px;
  font-weight: 700;
  opacity: 0.8;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.countdown-2x1-val {
  font-size: 22px;
  font-weight: 900;
}

.countdown-2x1-date {
  font-size: 10px;
  opacity: 0.5;
}

/* Layout rendering inside widget */
.layout-body-standard {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  position: relative;
}

.layout-body-2x4 {
  display: grid;
  grid-template-columns: 1fr 1.1fr;
  height: 100%;
  width: 100%;
}

/* Header band for standard Countdown theme template */
.countdown-header-band {
  background: #3b82f6;
  color: #fff;
  height: 40px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  font-size: 15px;
  font-weight: 700;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.countdown-main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 16px;
  gap: 8px;
}

.is-countdown-theme .countdown-main-content {
  justify-content: center;
  align-items: center;
}

.countdown-event-name {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  opacity: 0.85;
}

.countdown-number-row {
  display: flex;
  align-items: flex-baseline;
  gap: 4px;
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
}

/* 2x4 Calendar styling */
.countdown-info-pane {
  display: flex;
  flex-direction: column;
  height: 100%;
  border-right: 1px solid rgba(255, 255, 255, 0.12);
}

.calendar-pane {
  display: flex;
  flex-direction: column;
  padding: 14px 16px;
  justify-content: space-between;
  height: 100%;
  box-sizing: border-box;
}

.calendar-header {
  font-size: 13px;
  font-weight: 700;
  text-align: right;
  opacity: 0.7;
}

.calendar-week-labels {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
  font-size: 10px;
  font-weight: 700;
  opacity: 0.5;
  margin: 6px 0;
}

.calendar-days-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-auto-rows: 20px;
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
}

.calendar-day.is-other-month {
  opacity: 0.25;
}

.calendar-day.is-today {
  background: #f43f5e;
  color: #fff !important;
  box-shadow: 0 2px 6px rgba(244, 63, 94, 0.3);
}

.countdown-widget-label {
  position: absolute;
  top: calc(100% + 0px);
  left: var(--label-center-x);
  display: flex;
  max-width: calc(100% + 32px);
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.72);
  font-size: 11.2px;
  font-weight: 700;
  line-height: 17.6px;
  text-overflow: ellipsis;
  transform: translateX(-50%);
  white-space: nowrap;
}

/* Edit Modal Layout Styling */
.countdown-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(12px);
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: fadeIn 250ms ease-out;
}

.countdown-modal-container {
  width: 900px;
  max-width: 95vw;
  height: 620px;
  background: #f8fafc;
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.35);
  overflow: hidden;
  color: #1e293b;
}

.modal-header {
  padding: 20px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e2e8f0;
}

.modal-header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}

.modal-close-btn {
  border: 0;
  background: #f1f5f9;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}

.modal-close-btn:hover {
  background: #e2e8f0;
}

.modal-layout {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  overflow: hidden;
}

.modal-left-pane {
  padding: 24px;
  border-right: 1px solid #e2e8f0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Custom sleek scrollbar to replace default clunky OS scrollbars */
.modal-left-pane::-webkit-scrollbar,
.modal-right-pane::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}

.modal-left-pane::-webkit-scrollbar-thumb,
.modal-right-pane::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.2);
  border-radius: 999px;
}

.modal-left-pane::-webkit-scrollbar-thumb:hover,
.modal-right-pane::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 116, 139, 0.35);
}

.modal-left-pane::-webkit-scrollbar-track,
.modal-right-pane::-webkit-scrollbar-track {
  background: transparent;
}

.pane-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #475569;
}

.size-tabs {
  display: flex;
  background: #e2e8f0;
  padding: 4px;
  border-radius: 10px;
}

.size-tab-btn {
  flex: 1;
  border: 0;
  background: transparent;
  padding: 6px 0;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  color: #64748b;
  transition: all 0.2s;
}

.size-tab-btn.active {
  background: #fff;
  color: #0f172a;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}

.templates-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 8px;
}

.template-item-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  cursor: pointer;
}

.template-card-preview {
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  border: 2px solid transparent;
  transition: all 0.2s;
  pointer-events: none;
}

.template-item-card.active .template-card-preview {
  border-color: #3b82f6;
  box-shadow: 0 4px 15px rgba(59, 130, 246, 0.2);
}

.preview-2x2 {
  width: 140px;
  height: 140px;
  margin: 0 auto;
}

.preview-2x4 {
  width: 280px;
  height: 140px;
  margin: 0 auto;
}

/* Adjust sizes for smaller preview boxes inside templates */
.template-card-preview .countdown-number {
  font-size: 28px;
}
.template-card-preview .countdown-event-name {
  font-size: 13px;
}
.template-card-preview .countdown-main-content {
  padding: 8px;
}
.template-card-preview .calendar-pane {
  padding: 8px;
}

.template-label {
  text-align: center;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
}

/* Right pane styling */
.modal-right-pane {
  padding: 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  background: #fff;
}

.live-preview-box {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 16px;
  background: #f8fafc;
  border-radius: 20px;
  min-height: 180px;
  border: 1px solid #e2e8f0;
}

.preview-widget {
  border-radius: 24px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.countdown-widget-2x2 {
  width: 180px;
  height: 180px;
}

.countdown-widget-2x4 {
  width: 360px;
  height: 180px;
}

.editor-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  font-size: 13px;
  font-weight: 700;
  color: #475569;
}

.form-input {
  height: 38px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 0 12px;
  font-size: 13px;
  outline: none;
  background: #f8fafc;
  transition: all 0.2s;
  box-sizing: border-box;
}

.form-input:focus {
  border-color: #3b82f6;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12);
}

.input-with-dropdown {
  position: relative;
  display: flex;
  gap: 8px;
}

.input-with-dropdown .form-input {
  flex: 1;
}

.common-events-btn {
  height: 38px;
  border: 0;
  background: #e2e8f0;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  padding: 0 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.common-events-btn:hover {
  background: #cbd5e1;
}

.common-events-dropdown {
  position: absolute;
  top: 42px;
  right: 0;
  width: 220px;
  background: #fff;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  padding: 10px;
  z-index: 100;
}

.common-event-option {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  font-size: 11px;
  background: #f1f5f9;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  color: #334155;
  font-weight: 600;
}

.common-event-option:hover {
  background: #3b82f6;
  color: #fff;
}

.date-picker-row {
  display: flex;
  gap: 12px;
}

.date-input {
  flex: 1.5;
}

.form-select {
  flex: 1;
  height: 38px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  background: #f8fafc;
  padding: 0 8px;
  font-size: 13px;
  outline: none;
  font-weight: 600;
}

.color-picker-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.color-dot {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
  transition: all 0.2s;
}

.color-dot.active {
  transform: scale(1.15);
  border-color: #3b82f6;
}

.custom-color-picker {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  position: relative;
}

.hidden-color-input {
  position: absolute;
  inset: 0;
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}

.picker-icon {
  font-size: 14px !important;
  color: #64748b;
}

.bg-type-tabs {
  display: flex;
  background: #f1f5f9;
  padding: 3px;
  border-radius: 8px;
  align-self: flex-start;
  margin-bottom: 6px;
}

.bg-type-btn {
  border: 0;
  background: transparent;
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
  border-radius: 6px;
  cursor: pointer;
}

.bg-type-btn.active {
  background: #fff;
  color: #0f172a;
}

.gradient-picker-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.gradient-option-btn {
  width: 38px;
  height: 38px;
  border-radius: 8px;
  border: 2px solid transparent;
  cursor: pointer;
  transition: all 0.2s;
}

.gradient-option-btn.active {
  border-color: #3b82f6;
  transform: scale(1.1);
}

.font-family-select {
  width: 100%;
}

.modal-footer {
  padding: 16px 24px;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  border-top: 1px solid #e2e8f0;
}

.footer-btn {
  height: 40px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 700;
  padding: 0 24px;
  cursor: pointer;
  transition: all 0.2s;
  border: 0;
}

.primary-btn {
  background: #3b82f6;
  color: #fff;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.25);
}

.primary-btn:hover {
  background: #2563eb;
  transform: translateY(-1px);
}

.secondary-btn {
  background: #fff;
  border: 1px solid #cbd5e1;
  color: #475569;
}

.secondary-btn:hover {
  background: #f8fafc;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
