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
<style scoped src="./CutdownModal.css"></style>
