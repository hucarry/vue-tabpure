<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import WidgetPanel from '../../../components/itab/WidgetPanel.vue'
import type { CountdownSettings, PresetTemplate } from '../types'
import {
  templates,
  fontColors,
  bgColors,
  bgImages,
  fontFamilies,
  commonEvents,
} from '../data/presets'
import {
  calculateDays,
  getBackgroundStyle,
  getThemeIcon,
  getCalendarData,
} from '../composables/useCountdownEngine'

const props = defineProps<{
  show: boolean
  settings: CountdownSettings
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
  (e: 'save', settings: CountdownSettings): void
  (e: 'add-new'): void
}>()

const templateSize = ref<'2x2' | '2x4'>('2x2')
const formState = ref<CountdownSettings>({ ...props.settings })
const showCommonEvents = ref(false)

watch(
  () => props.settings,
  (val) => {
    formState.value = JSON.parse(JSON.stringify(val))
  },
  { deep: true, immediate: true }
)

const calendarData = computed(() => getCalendarData())

const previewDays = computed(() => {
  return calculateDays(formState.value.targetDate, formState.value.repeat)
})

function applyTemplate(tpl: PresetTemplate) {
  formState.value = JSON.parse(JSON.stringify(tpl.settings))
}

function selectCommonEvent(eventStr: string) {
  formState.value.eventName = eventStr
  showCommonEvents.value = false
}

function handleSave() {
  emit('save', JSON.parse(JSON.stringify(formState.value)))
  emit('update:show', false)
}

function handleAdd() {
  emit('add-new')
  emit('update:show', false)
}
</script>

<template>
  <WidgetPanel
    :show="props.show"
    title="编辑倒数日"
    type="horizontal"
    @update:show="emit('update:show', $event)"
  >
    <main class="modal-layout">
      <!-- Left pane: Preview & Templates -->
      <section class="modal-left-pane">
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
                <div v-if="formState.themeType === 'countdown'" class="countdown-header-band">
                  {{ formState.eventName }}
                </div>
                <div class="countdown-main-content">
                  <span class="material-symbols-outlined theme-bg-icon">{{
                    getThemeIcon(formState)
                  }}</span>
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
                <span class="material-symbols-outlined theme-bg-icon">{{
                  getThemeIcon(formState)
                }}</span>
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

        <div class="templates-row">
          <div
            v-for="tpl in templates"
            :key="tpl.name"
            class="template-item-card-mini"
            :class="{ active: formState.themeType === tpl.settings.themeType }"
            @click="applyTemplate(tpl)"
          >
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

      <!-- Right pane: Editor Form -->
      <section class="modal-right-pane">
        <div class="editor-form">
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

            <div v-else class="gradient-picker-row">
              <button
                v-for="img in bgImages"
                :key="img.name"
                class="gradient-option-btn"
                :style="{ background: img.value }"
                :class="{ active: formState.backgroundImage === img.value }"
                type="button"
                :title="img.name"
                @click="formState.backgroundImage = img.value"
              ></button>
            </div>
          </div>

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
</template>

<style scoped>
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

.modal-right-pane {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow-y: auto;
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
  width: 140px;
  height: 140px;
}
.preview-widget.countdown-widget-2x4 {
  width: 290px;
  height: 140px;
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

/* Card inner styles in preview */
.countdown-header-band {
  background: rgba(0, 0, 0, 0.06);
  color: inherit;
  height: 32px;
  display: flex;
  align-items: center;
  padding: 0 12px;
  font-size: 11px;
  font-weight: 700;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.countdown-main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 12px;
  gap: 4px;
  position: relative;
  overflow: hidden;
}

.is-countdown-theme .countdown-main-content {
  align-items: center;
}

.countdown-event-name {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  opacity: 0.85;
}

.countdown-number-row {
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.countdown-number {
  font-size: 28px;
  font-weight: 900;
  line-height: 1;
}

.countdown-unit {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.8;
}

.countdown-date-footer {
  font-size: 9px;
  opacity: 0.5;
  margin-top: auto;
}

.theme-bg-icon {
  position: absolute;
  bottom: -6px;
  right: -6px;
  font-size: 56px !important;
  opacity: 0.08;
  pointer-events: none;
}

.layout-body-2x4 {
  display: grid;
  grid-template-columns: 1.1fr 1.3fr;
  height: 100%;
  width: 100%;
}

.layout-body-standard {
  display: flex;
  flex-direction: column;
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
  padding: 8px 10px;
  justify-content: space-between;
  height: 100%;
  box-sizing: border-box;
}

.calendar-header {
  font-size: 10px;
  font-weight: 700;
  text-align: right;
  opacity: 0.8;
}

.calendar-week-labels {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
  font-size: 8px;
  font-weight: 700;
  opacity: 0.6;
  margin: 2px 0;
}

.calendar-days-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-auto-rows: 14px;
  gap: 1px;
  text-align: center;
  font-size: 8px;
}

.calendar-day {
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  border-radius: 50%;
  width: 14px;
  height: 14px;
  margin: auto;
}

.calendar-day.is-other-month {
  opacity: 0.3;
}

.calendar-day.is-today {
  background: #f43f5e;
  color: #fff !important;
}
</style>
