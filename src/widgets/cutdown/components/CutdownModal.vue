<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import WidgetDialog from '../../../components/itab/WidgetDialog.vue'
import { getWidgetIndexedDbValue } from '../../../utils/widgetIndexedDb'
import type { CutdownEngine } from '../composables/useCutdownEngine'
import type { CutdownCalculated, CutdownCategory, CutdownItem } from '../types'
import { categoryNames, parseDate, repeats } from '../dates'
import { themeOptions } from '../presets'
import EventForm from './EventForm.vue'

const props = defineProps<{ engine: CutdownEngine }>()
const { items, settings, activeItem, dialog, status, removeItem, setActiveItem, togglePin, stats } =
  props.engine

const mode = ref<'workbench' | 'edit'>('workbench')
const editing = ref<CutdownItem>()
const category = ref<'' | CutdownCategory>('')
const timeFilter = ref<'all' | 'upcoming' | 'past'>('all')
const detailUnit = ref<'day' | 'week' | 'month' | 'year'>('day')
const showMilestones = ref(false)
const showSettingsMenu = ref(false)
const selectedId = ref(activeItem.value?.id ?? items.value[0]?.id ?? '')
const heroPhoto = ref('')
const selectedPhoto = ref('')

const categoryMeta: Record<CutdownCategory, { color: string; icon: string }> = {
  love: { color: '#ef4444', icon: 'favorite' },
  birthday: { color: '#f59e0b', icon: 'cake' },
  holiday: { color: '#f97316', icon: 'redeem' },
  exam: { color: '#3b82f6', icon: 'school' },
  special: { color: '#8b5cf6', icon: 'auto_awesome' },
  custom: { color: '#6b7280', icon: 'flag' },
}

const cardStyleOptions = [
  { value: 'illustration', label: '插画' },
  { value: 'glass', label: '玻璃' },
  { value: 'minimal', label: '纯色' },
  { value: 'gradient', label: '渐变' },
  { value: 'flip', label: '翻牌数字' },
  { value: 'calendar', label: '日历页眉' },
  { value: 'frame', label: '取景框' },
] as const

const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
function formatDateWithWeek(ymd: string) {
  const d = parseDate(ymd)
  return d ? `${ymd} ${weekdays[d.getDay()]}` : ymd
}

const enriched = computed(() => items.value.map((item) => ({ item, result: stats(item) })))

const categoryCounts = computed(() => {
  const counts: Record<string, number> = { all: items.value.length }
  for (const key of Object.keys(categoryNames)) counts[key] = 0
  for (const item of items.value) counts[item.category] = (counts[item.category] ?? 0) + 1
  return counts
})

const filtered = computed(() => {
  return enriched.value
    .filter(({ item, result }) => {
      if (category.value && item.category !== category.value) return false
      if (timeFilter.value === 'upcoming') return !result?.isPassed
      if (timeFilter.value === 'past') return !!result?.isPassed
      return true
    })
    .sort((a, b) => {
      if (!!a.item.isPinned !== !!b.item.isPinned) return a.item.isPinned ? -1 : 1
      const da = a.result
        ? a.result.isPassed
          ? 100000 + a.result.diffDays
          : a.result.diffDays
        : 999999
      const db = b.result
        ? b.result.isPassed
          ? 100000 + b.result.diffDays
          : b.result.diffDays
        : 999999
      return da - db
    })
})

const heroEntry = computed(() => filtered.value[0] ?? null)
const restEntries = computed(() => filtered.value.slice(1))

watch(
  filtered,
  (list) => {
    if (!list.some((e) => e.item.id === selectedId.value)) {
      selectedId.value = list[0]?.item.id ?? ''
    }
  },
  { immediate: true },
)

const selectedEntry = computed(
  () => filtered.value.find((e) => e.item.id === selectedId.value) ?? filtered.value[0] ?? null,
)

function getItemBg(item?: CutdownItem) {
  if (!item) return 'linear-gradient(135deg, #1e293b, #0f172a)'
  if (item.color) {
    return `linear-gradient(135deg, ${item.color}, color-mix(in srgb, ${item.color} 55%, #0f172a))`
  }
  return themeOptions.find((t) => t.id === item.theme)?.bg ?? themeOptions[2]!.bg
}

watch(
  () => heroEntry.value?.item.photo,
  async (key, _, cleanup) => {
    let stale = false
    cleanup(() => {
      stale = true
    })
    heroPhoto.value = ''
    if (!key?.startsWith('itab-cutdown-photo:')) return
    const data = await getWidgetIndexedDbValue<string>(key).catch(() => '')
    if (!stale && typeof data === 'string' && data.startsWith('data:image/')) heroPhoto.value = data
  },
  { immediate: true },
)

watch(
  () => selectedEntry.value?.item.photo,
  async (key, _, cleanup) => {
    let stale = false
    cleanup(() => {
      stale = true
    })
    selectedPhoto.value = ''
    if (!key?.startsWith('itab-cutdown-photo:')) return
    const data = await getWidgetIndexedDbValue<string>(key).catch(() => '')
    if (!stale && typeof data === 'string' && data.startsWith('data:image/'))
      selectedPhoto.value = data
  },
  { immediate: true },
)

function formatUnitParts(result: CutdownCalculated, unit: typeof detailUnit.value) {
  const days = result.diffDays
  if (result.isToday) return [{ value: '今天', label: '' }]
  if (unit === 'day') return [{ value: String(days), label: '天' }]
  if (unit === 'week') {
    const weeks = Math.floor(days / 7)
    const rem = days % 7
    return weeks > 0
      ? [
          { value: String(weeks), label: '周' },
          ...(rem ? [{ value: String(rem), label: '天' }] : []),
        ]
      : [{ value: String(days), label: '天' }]
  }
  if (unit === 'month') {
    const months = Math.floor(days / 30)
    const rem = days % 30
    return months > 0
      ? [
          { value: String(months), label: '个月' },
          ...(rem ? [{ value: String(rem), label: '天' }] : []),
        ]
      : [{ value: String(days), label: '天' }]
  }
  const years = Math.floor(days / 365)
  const months = Math.floor((days % 365) / 30)
  const rem = (days % 365) % 30
  const parts: Array<{ value: string; label: string }> = []
  if (years) parts.push({ value: String(years), label: '年' })
  if (months) parts.push({ value: String(months), label: '个月' })
  if (rem || !parts.length) parts.push({ value: String(rem), label: '天' })
  return parts
}

function selectEvent(id: string) {
  selectedId.value = id
  setActiveItem(id)
  showMilestones.value = false
}

function edit(item?: CutdownItem) {
  editing.value = item
  mode.value = 'edit'
}

function finish() {
  category.value = ''
  timeFilter.value = 'all'
  mode.value = 'workbench'
}

function remove(item: CutdownItem) {
  if (window.confirm(`删除“${item.title}”？`)) removeItem(item.id)
}
</script>

<template>
  <WidgetDialog v-model="dialog" size="xl" title="倒数日">
    <template #header>
      <div class="wb-dialog-header">
        <span class="wb-app-badge">
          <span class="material-symbols-outlined">calendar_today</span>
        </span>
        <h3 class="wb-app-title">倒数日</h3>
      </div>
    </template>

    <div v-if="mode === 'edit'" class="organizer edit-wrap">
      <EventForm :engine="engine" :item="editing" @finish="finish" @cancel="mode = 'workbench'" />
    </div>

    <div v-else class="workbench">
      <!-- 左栏：分类导航卡片 -->
      <aside class="wb-sidebar-card">
        <div class="wb-cat-list">
          <button class="wb-cat-btn" :class="{ active: category === '' }" @click="category = ''">
            <span class="material-symbols-outlined cat-icon" style="color: #2563eb">grid_view</span>
            <span class="cat-name">全部分类</span>
            <span class="cat-count">{{ categoryCounts.all }}</span>
          </button>
          <button
            v-for="(label, key) in categoryNames"
            :key="key"
            class="wb-cat-btn"
            :class="{ active: category === key }"
            @click="category = key as CutdownCategory"
          >
            <span
              class="material-symbols-outlined cat-icon"
              :style="{ color: categoryMeta[key as CutdownCategory].color }"
            >
              {{ categoryMeta[key as CutdownCategory].icon }}
            </span>
            <span class="cat-name">{{ label }}</span>
            <span class="cat-count">{{ categoryCounts[key] ?? 0 }}</span>
          </button>
        </div>

        <div class="wb-sidebar-bottom">
          <button
            class="wb-more-btn"
            type="button"
            aria-label="组件外观与轮播设置"
            @click="showSettingsMenu = !showSettingsMenu"
          >
            <span class="material-symbols-outlined">more_horiz</span>
          </button>
          <div v-if="showSettingsMenu" class="wb-settings-pop">
            <label class="wb-setting">
              <span>卡片样式</span>
              <select
                :value="settings.cardStyle || 'illustration'"
                @change="
                  settings.cardStyle = ($event.target as HTMLSelectElement)
                    .value as typeof settings.cardStyle
                "
              >
                <option v-for="opt in cardStyleOptions" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </option>
              </select>
            </label>
            <label class="wb-setting">
              <span>自动轮播</span>
              <select
                :value="settings.rotateSeconds || 0"
                @change="
                  settings.rotateSeconds = Number(($event.target as HTMLSelectElement).value)
                "
              >
                <option value="0">关闭</option>
                <option v-for="n in [5, 10, 30, 60]" :key="n" :value="n">每 {{ n }} 秒</option>
              </select>
            </label>
            <span class="wb-status" role="status">{{ status }}</span>
          </div>
        </div>
      </aside>

      <!-- 中栏：顶部 Tab + 首卡 Banner + 列表 -->
      <section class="wb-center-col">
        <div class="wb-toolbar">
          <div class="wb-tabs" role="tablist" aria-label="时间筛选">
            <button :class="{ active: timeFilter === 'all' }" @click="timeFilter = 'all'">
              全部
            </button>
            <button :class="{ active: timeFilter === 'upcoming' }" @click="timeFilter = 'upcoming'">
              即将到来
            </button>
            <button :class="{ active: timeFilter === 'past' }" @click="timeFilter = 'past'">
              已过去
            </button>
          </div>
          <button class="wb-create-btn" @click="edit()">＋ 新建 倒数日</button>
        </div>

        <div class="wb-list-scroll">
          <div v-if="!filtered.length" class="wb-empty-list">
            <p>{{ items.length ? '当前筛选暂无事件' : '添加生日、考试或想要记住的日子' }}</p>
            <button class="wb-create-btn" @click="edit()">＋ 新建 倒数日</button>
          </div>

          <template v-else>
            <!-- 首条大图 Banner 卡片 -->
            <button
              v-if="heroEntry && heroEntry.result"
              class="wb-featured-card"
              :class="{ selected: selectedEntry?.item.id === heroEntry.item.id }"
              :style="{ background: getItemBg(heroEntry.item) }"
              @click="selectEvent(heroEntry.item.id)"
            >
              <img v-if="heroPhoto" :src="heroPhoto" alt="" class="wb-card-photo" />
              <div class="wb-featured-scrim" />
              <div class="wb-featured-content">
                <div class="wb-featured-title">
                  {{ heroEntry.item.title }} {{ heroEntry.result.prefix }}
                </div>
                <div class="wb-featured-num">
                  <b>{{ heroEntry.result.isToday ? '今天' : heroEntry.result.diffDays }}</b>
                  <span v-if="!heroEntry.result.isToday">天</span>
                </div>
                <div class="wb-featured-date">
                  {{ formatDateWithWeek(heroEntry.result.actualTargetDateStr) }}
                </div>
              </div>
            </button>

            <!-- 其余事件列表卡片 -->
            <button
              v-for="{ item, result } in restEntries"
              :key="item.id"
              class="wb-event-card"
              :class="{ selected: selectedEntry?.item.id === item.id }"
              @click="selectEvent(item.id)"
            >
              <span
                class="wb-event-badge"
                :style="{
                  background: categoryMeta[item.category].color + '1a',
                  color: categoryMeta[item.category].color,
                }"
              >
                <span v-if="item.icon">{{ item.icon }}</span>
                <span v-else class="material-symbols-outlined">{{
                  categoryMeta[item.category].icon
                }}</span>
              </span>
              <div class="wb-event-main">
                <strong>{{ item.title }}</strong>
                <small>{{
                  result ? formatDateWithWeek(result.actualTargetDateStr) : '日期异常'
                }}</small>
              </div>
              <div
                v-if="result"
                class="wb-event-right"
                :class="{
                  today: result.isToday,
                  past: result.isPassed && !result.isToday,
                }"
              >
                <template v-if="result.isToday">
                  <span class="wb-days-num">今天</span>
                </template>
                <template v-else>
                  <span class="wb-days-prefix">{{ result.prefix }}</span>
                  <span class="wb-days-num">{{ result.diffDays }}</span>
                  <span class="wb-days-unit">天</span>
                </template>
                <span class="material-symbols-outlined wb-chevron">chevron_right</span>
              </div>
            </button>
          </template>
        </div>
      </section>

      <!-- 右栏：独立详情卡片 -->
      <aside class="wb-detail-card">
        <template v-if="selectedEntry && selectedEntry.result">
          <div class="wb-detail-cover" :style="{ background: getItemBg(selectedEntry.item) }">
            <img v-if="selectedPhoto" :src="selectedPhoto" alt="" class="wb-card-photo" />
          </div>

          <div class="wb-detail-body">
            <div class="wb-detail-heading">
              <span class="wb-detail-title">{{ selectedEntry.item.title }}</span>
              <span class="wb-detail-prefix">{{ selectedEntry.result.prefix }}</span>
            </div>

            <div
              class="wb-detail-big"
              :class="{
                past: selectedEntry.result.isPassed && !selectedEntry.result.isToday,
              }"
            >
              <span
                v-for="(part, idx) in formatUnitParts(selectedEntry.result, detailUnit)"
                :key="idx"
                class="wb-unit-part"
              >
                <b>{{ part.value }}</b>
                <small v-if="part.label">{{ part.label }}</small>
              </span>
            </div>

            <div class="wb-detail-date">
              {{ formatDateWithWeek(selectedEntry.result.actualTargetDateStr) }}
            </div>

            <div class="wb-unit-tabs" role="group" aria-label="时间单位切换">
              <button
                v-for="u in [
                  { id: 'day', label: '日' },
                  { id: 'week', label: '周' },
                  { id: 'month', label: '月' },
                  { id: 'year', label: '年' },
                ] as const"
                :key="u.id"
                :class="{ active: detailUnit === u.id }"
                @click="detailUnit = u.id"
              >
                {{ u.label }}
              </button>
            </div>

            <div class="wb-meta-list">
              <div class="wb-meta-row">
                <span>目标日</span>
                <strong>{{ formatDateWithWeek(selectedEntry.result.actualTargetDateStr) }}</strong>
              </div>
              <div class="wb-meta-row">
                <span>重复</span>
                <strong>{{
                  selectedEntry.item.countMode === 'countup'
                    ? '正计时'
                    : (selectedEntry.item.lunar ? '农历 · ' : '') +
                      repeats[selectedEntry.item.repeat]
                }}</strong>
              </div>
              <div class="wb-meta-row">
                <span>置顶</span>
                <button
                  class="wb-switch"
                  type="button"
                  role="switch"
                  aria-label="置顶事件"
                  :aria-checked="!!selectedEntry.item.isPinned"
                  @click="togglePin(selectedEntry.item.id)"
                >
                  <span class="wb-switch-thumb" />
                </button>
              </div>
            </div>

            <div v-if="selectedEntry.result.nextMilestones.length" class="wb-milestones">
              <button class="wb-milestone-toggle" @click="showMilestones = !showMilestones">
                <span>纪念里程碑 ({{ selectedEntry.result.nextMilestones.length }})</span>
                <span>{{ showMilestones ? '收起' : '展开' }}</span>
              </button>
              <div v-if="showMilestones" class="wb-milestone-list">
                <div
                  v-for="m in selectedEntry.result.nextMilestones"
                  :key="m.label"
                  class="wb-milestone-row"
                >
                  <span>{{ m.label }}</span>
                  <small>{{ m.targetDateStr }}</small>
                  <b>{{
                    m.daysDiff === 0 ? '今天' : m.isAchieved ? '已达成' : `${m.daysDiff}天`
                  }}</b>
                </div>
              </div>
            </div>

            <div class="wb-detail-actions">
              <button class="wb-edit-btn" @click="edit(selectedEntry.item)">
                <span class="material-symbols-outlined">edit</span>
                <span>编辑</span>
              </button>
              <button class="wb-del-btn" aria-label="删除事件" @click="remove(selectedEntry.item)">
                <span class="material-symbols-outlined">delete</span>
              </button>
            </div>
          </div>
        </template>
        <div v-else class="wb-empty-detail">
          <span class="material-symbols-outlined">event_note</span>
          <p>选择事件查看详情</p>
        </div>
      </aside>
    </div>
  </WidgetDialog>
</template>

<style scoped src="../../organizer.css"></style>
<style scoped>
.wb-dialog-header {
  display: flex;
  align-items: center;
  gap: 10px;
}
.wb-app-badge {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: linear-gradient(135deg, #2563eb, #1d4ed8);
  color: #fff;
  display: grid;
  place-items: center;
}
.wb-app-badge .material-symbols-outlined {
  font-size: 16px;
}
.wb-app-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--app-text-primary);
}
.edit-wrap {
  padding: 18px;
  overflow: auto;
}
.workbench {
  display: grid;
  grid-template-columns: 174px minmax(0, 1fr) 278px;
  gap: 14px;
  padding: 14px;
  height: min(74vh, 590px);
  min-height: 460px;
  background: var(--app-surface-soft);
}
.wb-sidebar-card,
.wb-detail-card {
  border-radius: 16px;
  background: var(--app-surface-strong);
  border: 1px solid var(--app-border);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
}
.wb-sidebar-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 10px;
}
.wb-cat-list {
  display: grid;
  gap: 4px;
}
.wb-cat-btn {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--app-text-primary);
  font-size: 13px;
  cursor: pointer;
  text-align: left;
  transition: background 140ms ease;
}
.wb-cat-btn:hover {
  background: var(--app-hover);
}
.wb-cat-btn.active {
  background: color-mix(in srgb, #2563eb 12%, transparent);
  color: #2563eb;
  font-weight: 600;
}
.cat-icon {
  font-size: 17px;
  flex: none;
}
.cat-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cat-count {
  font-size: 12px;
  color: var(--app-text-secondary);
}
.wb-cat-btn.active .cat-count {
  color: #2563eb;
}
.wb-sidebar-bottom {
  position: relative;
  padding-top: 8px;
}
.wb-more-btn {
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--app-text-secondary);
  display: grid;
  place-items: center;
  cursor: pointer;
}
.wb-more-btn:hover {
  background: var(--app-hover);
  color: var(--app-text-primary);
}
.wb-settings-pop {
  position: absolute;
  left: 0;
  bottom: 40px;
  width: 196px;
  padding: 12px;
  border-radius: 12px;
  background: var(--app-surface-strong);
  border: 1px solid var(--app-border);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.16);
  display: grid;
  gap: 10px;
  z-index: 20;
}
.wb-setting {
  display: grid;
  gap: 4px;
  font-size: 11px;
  color: var(--app-text-secondary);
}
.wb-setting select {
  width: 100%;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text-primary);
  font-size: 12px;
}
.wb-status {
  font-size: 11px;
  color: var(--app-text-secondary);
}
.wb-center-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  overflow: hidden;
}
.wb-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.wb-tabs {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  background: var(--app-surface-strong);
  border: 1px solid var(--app-border);
  gap: 2px;
}
.wb-tabs button {
  padding: 5px 14px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--app-text-secondary);
  font-size: 12px;
  cursor: pointer;
}
.wb-tabs button.active {
  background: var(--app-surface-soft);
  color: #2563eb;
  font-weight: 600;
}
.wb-create-btn {
  padding: 7px 14px;
  border: 0;
  border-radius: 999px;
  background: #0f8dff;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.wb-create-btn:hover {
  background: #0b7be0;
}
.wb-list-scroll {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 2px;
}
.wb-empty-list {
  margin: auto;
  text-align: center;
  display: grid;
  gap: 12px;
  justify-items: center;
  color: var(--app-text-secondary);
  font-size: 13px;
}
.wb-featured-card {
  position: relative;
  width: 100%;
  min-height: 128px;
  padding: 16px 20px;
  border-radius: 16px;
  border: 2px solid transparent;
  color: #fff;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  flex: none;
}
.wb-featured-card.selected {
  border-color: #0f8dff;
}
.wb-card-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}
.wb-featured-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(95deg, rgba(8, 15, 30, 0.72), rgba(8, 15, 30, 0.2));
  pointer-events: none;
}
.wb-featured-content {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 4px;
}
.wb-featured-title {
  font-size: 13px;
  opacity: 0.92;
}
.wb-featured-num {
  display: flex;
  align-items: baseline;
  gap: 4px;
}
.wb-featured-num b {
  font-size: 38px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.wb-featured-num span {
  font-size: 16px;
  font-weight: 600;
}
.wb-featured-date {
  font-size: 11px;
  opacity: 0.85;
}
.wb-event-card {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px 14px;
  border-radius: 14px;
  border: 1px solid var(--app-border);
  background: var(--app-surface-strong);
  color: var(--app-text-primary);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 140ms ease,
    transform 140ms ease;
}
.wb-event-card:hover {
  border-color: color-mix(in srgb, #0f8dff 45%, var(--app-border));
}
.wb-event-card.selected {
  border-color: #0f8dff;
}
.wb-event-badge {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 18px;
  flex: none;
}
.wb-event-badge .material-symbols-outlined {
  font-size: 20px;
}
.wb-event-main {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 3px;
}
.wb-event-main strong {
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wb-event-main small {
  font-size: 12px;
  color: var(--app-text-secondary);
}
.wb-event-right {
  display: flex;
  align-items: baseline;
  gap: 3px;
  color: #0f8dff;
  flex: none;
}
.wb-event-right.past {
  color: #f69c0e;
}
.wb-event-right.today {
  color: #2563eb;
}
.wb-days-prefix,
.wb-days-unit {
  font-size: 12px;
  color: var(--app-text-secondary);
}
.wb-days-num {
  font-size: 20px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.wb-chevron {
  font-size: 18px;
  color: var(--app-text-secondary);
  margin-left: 2px;
  align-self: center;
}
.wb-detail-card {
  display: flex;
  flex-direction: column;
  padding: 12px;
  overflow-y: auto;
}
.wb-detail-cover {
  position: relative;
  height: 106px;
  border-radius: 12px;
  overflow: hidden;
  flex: none;
}
.wb-detail-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 14px 4px 2px;
  gap: 10px;
}
.wb-detail-heading {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.wb-detail-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--app-text-primary);
}
.wb-detail-prefix {
  font-size: 12px;
  color: var(--app-text-secondary);
}
.wb-detail-big {
  display: flex;
  align-items: baseline;
  gap: 6px;
  color: #0f8dff;
}
.wb-detail-big.past {
  color: #f69c0e;
}
.wb-unit-part b {
  font-size: 32px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  margin-right: 2px;
}
.wb-unit-part small {
  font-size: 14px;
  font-weight: 600;
}
.wb-detail-date {
  font-size: 12px;
  color: var(--app-text-secondary);
}
.wb-unit-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 3px;
  border-radius: 999px;
  background: var(--app-surface-soft);
  gap: 2px;
}
.wb-unit-tabs button {
  padding: 5px 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--app-text-secondary);
  font-size: 12px;
  cursor: pointer;
}
.wb-unit-tabs button.active {
  background: var(--app-surface-strong);
  color: #0f8dff;
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.wb-meta-list {
  display: grid;
  gap: 10px;
  padding-top: 6px;
  font-size: 12px;
}
.wb-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.wb-meta-row span {
  color: var(--app-text-secondary);
}
.wb-switch {
  position: relative;
  width: 36px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: var(--app-border);
  cursor: pointer;
  transition: background 160ms ease;
}
.wb-switch[aria-checked='true'] {
  background: #0f8dff;
}
.wb-switch-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 999px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
  transition: transform 160ms ease;
}
.wb-switch[aria-checked='true'] .wb-switch-thumb {
  transform: translateX(16px);
}
.wb-milestones {
  display: grid;
  gap: 6px;
}
.wb-milestone-toggle {
  display: flex;
  justify-content: space-between;
  width: 100%;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid var(--app-border);
  background: var(--app-surface-soft);
  color: var(--app-text-primary);
  font-size: 12px;
  cursor: pointer;
}
.wb-milestone-list {
  display: grid;
  gap: 4px;
  max-height: 110px;
  overflow-y: auto;
}
.wb-milestone-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11px;
  padding: 4px 6px;
  border-radius: 6px;
  background: var(--app-surface-soft);
}
.wb-milestone-row small {
  color: var(--app-text-secondary);
}
.wb-detail-actions {
  margin-top: auto;
  padding-top: 10px;
  display: flex;
  gap: 8px;
}
.wb-edit-btn {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 9px 14px;
  border-radius: 12px;
  border: 1px solid color-mix(in srgb, #0f8dff 28%, transparent);
  background: color-mix(in srgb, #0f8dff 10%, transparent);
  color: #0f8dff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.wb-edit-btn .material-symbols-outlined,
.wb-del-btn .material-symbols-outlined {
  font-size: 16px;
}
.wb-del-btn {
  width: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  border: 1px solid color-mix(in srgb, #ef4444 25%, transparent);
  background: color-mix(in srgb, #ef4444 10%, transparent);
  color: #ef4444;
  cursor: pointer;
}
.wb-empty-detail {
  margin: auto;
  text-align: center;
  color: var(--app-text-secondary);
  font-size: 13px;
}
.wb-empty-detail span {
  font-size: 32px;
  opacity: 0.6;
}
@media (max-width: 780px) {
  .workbench {
    grid-template-columns: 1fr;
    height: auto;
    max-height: 76vh;
    overflow-y: auto;
  }
  .wb-cat-list {
    grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  }
}
</style>
