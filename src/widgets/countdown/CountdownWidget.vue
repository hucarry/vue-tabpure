<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetPanel from '../../components/itab/WidgetPanel.vue'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useItabStore } from '../../stores/itab'
import { useWidgetStorage } from '../../composables/useWidgetStorage'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const itabStore = useItabStore()

// State
const showDetailPanel = ref(false)
const templateSize = ref<'2x2' | '2x4'>('2x2')

// Pointer logic is handled by useWidgetClick below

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
  fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
  themeType: 'memorial',
}

// 使用增强版 useWidgetStorage 替代手写 localStorage 逻辑
const settings = useWidgetStorage<CountdownSettings>(
  'itab-countdown-settings',
  defaultSettings,
  {
    widgetId: props.widgetId,
    scope: 'widget', // 按实例隔离
  }
)

// Form editing temporary state
const formState = ref<CountdownSettings>({ ...defaultSettings })

// 处理点击打开详情面板
function handleWidgetClick() {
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
      fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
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
      fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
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
      fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
      themeType: 'love',
    },
  },
  {
    name: '考试备考',
    label: '考试备考',
    settings: {
      title: '考试备考',
      eventName: '距离研究生考试还有',
      targetDate: `${new Date().getFullYear()}-12-21`,
      repeat: 'none',
      fontColor: '#ffffff',
      backgroundType: 'image',
      backgroundColor: '#ffffff',
      backgroundImage: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
      themeType: 'countdown',
    },
  },
  {
    name: '下一个假期',
    label: '下一个假期',
    settings: {
      title: '下一个假期',
      eventName: '距离国庆节放假还有',
      targetDate: `${new Date().getFullYear()}-10-01`,
      repeat: 'none',
      fontColor: '#065f46',
      backgroundType: 'color',
      backgroundColor: '#e6f4ea',
      backgroundImage: '',
      fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
      themeType: 'countdown',
    },
  },
  {
    name: '新年倒计时',
    label: '新年倒计时',
    settings: {
      title: '新年倒计时',
      eventName: '距离元旦跨年还有',
      targetDate: `${new Date().getFullYear() + 1}-01-01`,
      repeat: 'none',
      fontColor: '#fef08a',
      backgroundType: 'image',
      backgroundColor: '#ffffff',
      backgroundImage: 'linear-gradient(135deg, #b91c1c 0%, #7f1d1d 100%)',
      fontFamily: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif",
      themeType: 'countdown',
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
  { name: '鸿蒙字体', value: "'HarmonyOS Sans SC', 'HarmonyOS Sans', system-ui, sans-serif" },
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

function getThemeIcon(s: CountdownSettings) {
  const name = s.eventName || ''
  if (s.themeType === 'love' || name.includes('爱') || name.includes('婚') || name.includes('相识')) {
    return 'favorite'
  }
  if (name.includes('工资') || name.includes('钱') || name.includes('税') || name.includes('薪')) {
    return 'payments'
  }
  if (name.includes('考') || name.includes('学') || name.includes('课') || name.includes('读')) {
    return 'school'
  }
  if (name.includes('假') || name.includes('玩') || name.includes('旅') || name.includes('休')) {
    return 'beach_access'
  }
  if (name.includes('年') || name.includes('节') || name.includes('诞') || name.includes('春')) {
    return 'celebration'
  }
  if (name.includes('生') || name.includes('日')) {
    return 'cake'
  }
  return 'calendar_today'
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="settings.title" @dblclick="handleWidgetClick">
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
    >
      <WidgetLayout :layout-size="layoutSize">
        <template #2x4>
          <div class="layout-body-2x4">
            <!-- Left half: Countdown main info -->
            <div class="countdown-info-pane">
              <!-- Top bar block for Countdown theme -->
              <div v-if="settings.themeType === 'countdown'" class="countdown-header-band">
                {{ settings.eventName }}
              </div>

              <div class="countdown-main-content">
                <!-- Watermark background icon -->
                <span class="material-symbols-outlined theme-bg-icon">{{ getThemeIcon(settings) }}</span>
                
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
                <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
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

        <template #1x1>
          <div class="layout-body-1x1">
            <span class="material-symbols-outlined icon-1x1">
              {{ getThemeIcon(settings) }}
            </span>
            <span class="countdown-1x1-val">{{ computedDays.value }}</span>
          </div>
        </template>

        <template #2x2>
          <div class="layout-body-standard">
            <!-- Top bar block for Countdown theme -->
            <div v-if="settings.themeType === 'countdown'" class="countdown-header-band">
              {{ settings.eventName }}
            </div>

            <div class="countdown-main-content">
              <!-- Watermark background icon -->
              <span class="material-symbols-outlined theme-bg-icon">{{ getThemeIcon(settings) }}</span>
              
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
      </WidgetLayout>
    </article>

    <!-- Label below card in Desktop view -->
    

    <!-- Teleport modal overlay for editing -->
    <WidgetPanel
      v-model:show="showDetailPanel"
      title="编辑倒数日"
      type="horizontal"
    >
      <main class="modal-layout">
            <!-- Left pane: Preview & Templates -->
            <section class="modal-left-pane">
              <!-- Live Preview area -->
              <h3 class="pane-title">实时预览</h3>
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
                        <!-- Watermark background icon -->
                        <span class="material-symbols-outlined theme-bg-icon">{{ getThemeIcon(formState) }}</span>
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
                        <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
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
                      <!-- Watermark background icon -->
                      <span class="material-symbols-outlined theme-bg-icon">{{ getThemeIcon(formState) }}</span>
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

              <div class="templates-header-row">
                <h3 class="pane-title">选择预设模板</h3>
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
              </div>

              <!-- Template Items Row (horizontal side-by-side) -->
              <div class="templates-row">
                <div
                  v-for="tpl in templates"
                  :key="tpl.name"
                  class="template-item-card-mini"
                  :class="{ active: formState.themeType === tpl.settings.themeType }"
                  @click="applyTemplate(tpl)"
                >
                  <!-- Template Card Preview -->
                  <div
                    class="template-card-preview-mini"
                    :class="{ 'is-countdown-theme': tpl.settings.themeType === 'countdown' }"
                    :style="[
                      getBackgroundStyle(tpl.settings),
                      { color: tpl.settings.fontColor, fontFamily: tpl.settings.fontFamily },
                    ]"
                  >
                    <div class="mini-preview-content">
                      <span class="mini-event-name">{{ tpl.settings.eventName }}</span>
                      <div class="mini-number-row">
                        <span class="mini-number">10</span>
                        <span class="mini-unit">天</span>
                      </div>
                    </div>
                  </div>
                  <span class="template-label">{{ tpl.label }}</span>
                </div>
              </div>
            </section>

            <!-- Right pane: Editor Form only -->
            <section class="modal-right-pane">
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
      <template #footer>
        <button class="footer-btn primary-btn" type="button" @click="handleSave">
          修改完成
        </button>
        <button class="footer-btn secondary-btn" type="button" @click="handleAdd">
          添加为新组件
        </button>
      </template>
    </WidgetPanel>
  </WidgetShell>
</template>

<style scoped>
/* Widget Base Styles */










.countdown-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  border-radius: var(--widget-radius) !important;
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  border: 0;
  
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.25),
    0 20px 48px rgba(0, 0, 0, 0.15);
  transition:
    filter 220ms ease,
    transform 220ms ease;
  transform-origin: left top;
  cursor: pointer;
  touch-action: none;
  
  
}

.countdown-widget:hover {
  filter: saturate(1.05) brightness(1.05);
  transform: scale(1.02);
}











/* 1x1 Layout styles */
.layout-body-1x1 {
  display: flex;
  flex-direction: row;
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
  line-height: 1.1;
}

/* 1x2 Layout styles */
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
  flex-shrink: 0;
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
  flex-shrink: 0;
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

/* 2x1 Layout styles */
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
  max-width: 100%;
}

.countdown-2x1-title {
  font-size: 10px;
  font-weight: 500;
  opacity: 0.8;
  width: 100%;
  max-height: 2.4em;
  line-height: 1.2;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  text-overflow: ellipsis;
  word-break: break-all;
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

.countdown-2x1-date {
  font-size: 10px;
  opacity: 0.5;
}

/* 2x4 Layout styles */
.layout-body-2x4 {
  display: grid;
  grid-template-columns: 1.1fr 1.3fr;
  height: 100%;
  width: 100%;
}

/* 2x2 / Standard Layout styles */
.layout-body-standard {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  box-sizing: border-box;
}

/* Layout rendering inside widget */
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
  backdrop-filter: blur(5px);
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
  justify-content: center;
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
  align-items: flex-baseline;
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
  user-select: none;
}

/* 2x4 Calendar styling */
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



/* Edit Modal Layout Styling */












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
  font-size: 14px;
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

.templates-header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 4px;
}

.templates-header-row .pane-title {
  margin: 0;
}

.templates-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  padding-top: 4px;
}

.template-item-card-mini {
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
}

.template-card-preview-mini {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
  border: 2px solid transparent;
  transition: all 0.2s;
  pointer-events: none;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
  box-sizing: border-box;
}

.template-item-card-mini.active .template-card-preview-mini {
  border-color: #3b82f6;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.2);
}

.mini-preview-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  transform: scale(0.8);
  width: 100%;
}

.mini-event-name {
  font-size: 10px;
  font-weight: bold;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  margin-bottom: 2px;
}

.mini-number-row {
  display: flex;
  align-items: baseline;
  gap: 1px;
}

.mini-number {
  font-size: 14px;
  font-weight: 900;
  line-height: 1;
}

.mini-unit {
  font-size: 8px;
  font-weight: 600;
  opacity: 0.8;
}

.template-label {
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  color: #334155;
}

/* Right pane styling */
.modal-right-pane {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  background: transparent;
}

.live-preview-box {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 10px;
  background: #f8fafc;
  border-radius: 16px;
  min-height: 140px;
  border: 1px solid #e2e8f0;
  margin-top: 4px;
}

.preview-widget {
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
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
  background: #ffffff;
  color: #0f172a;
  transition: all 0.2s;
  box-sizing: border-box;
}

.form-input:focus {
  border-color: #3b82f6;
  background: #ffffff;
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
  color: #334155;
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
  background: #ffffff;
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
  color: #334155;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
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
  background: #ffffff;
  color: #0f172a;
  padding: 0 8px;
  font-size: 13px;
  outline: none;
  font-weight: 600;
}

.form-select option {
  background: #ffffff;
  color: #0f172a;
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
  background: #ffffff;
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
  background: #ffffff;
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
