<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import { getWidgetIndexedDbValue } from '../../utils/widgetIndexedDb'
import { useCutdownEngine } from './composables/useCutdownEngine'
import CutdownIllustration from './components/CutdownIllustration.vue'
import CutdownModal from './components/CutdownModal.vue'
import { themeOptions } from './presets'
const props = defineProps<{ layoutSize: LayoutSize; widgetId?: string; preview?: boolean }>()
const engine = useCutdownEngine(props.widgetId, props.preview)
const {
  items,
  settings,
  dialog,
  activeItem: item,
  activeStats: stats,
  switchPrevItem,
  switchNextItem,
} = engine
const photo = ref('')
watch(
  () => item.value?.photo,
  async (key, _, cleanup) => {
    let stale = false
    cleanup(() => {
      stale = true
    })
    photo.value = ''
    if (!key?.startsWith('itab-cutdown-photo:')) return
    const data = await getWidgetIndexedDbValue<string>(key).catch(() => '')
    if (!stale && typeof data === 'string' && data.startsWith('data:image/')) photo.value = data
  },
  { immediate: true },
)
const large = computed(() => ['2x2', '2x4'].includes(props.layoutSize))
const cardStyle = computed(() => settings.value.cardStyle || 'illustration')
const theme = computed(
  () => themeOptions.find((t) => t.id === item.value?.theme) ?? themeOptions[2]!,
)
const accentColor = computed(
  () => item.value?.color || theme.value.bg.match(/#[a-f0-9]{6}/i)?.[0] || '#2563eb',
)
const background = computed(() => {
  if (cardStyle.value === 'glass' && !photo.value) return 'var(--app-surface)'
  if (cardStyle.value === 'calendar' && !photo.value) return 'var(--app-surface-strong)'
  if (cardStyle.value === 'minimal') return accentColor.value
  return item.value?.color
    ? `linear-gradient(140deg,${accentColor.value},color-mix(in srgb,${accentColor.value} 55%,#15213d))`
    : theme.value.bg
})
const flipDigits = computed(() => {
  if (!stats.value) return []
  return stats.value.isToday ? ['今', '天'] : String(stats.value.diffDays).split('')
})
const other = computed(() =>
  items.value
    .filter((i) => i.id !== item.value?.id)
    .slice(0, 3)
    .map((i) => ({ item: i, stats: engine.stats(i) })),
)
function open() {
  if (!props.preview) dialog.value = true
}
</script>
<template>
  <WidgetShell :layout-size="layoutSize" title="倒计时" @click="open" @dblclick="open">
    <article
      class="cutdown-widget"
      :class="[
        'date-' + layoutSize,
        'style-' + cardStyle,
        {
          glass: cardStyle === 'glass' && !photo,
          'calendar-light': cardStyle === 'calendar' && !photo,
        },
      ]"
      :style="{ background }"
      :tabindex="preview ? -1 : 0"
      aria-label="管理倒计时与纪念日"
      @keydown.enter.self.prevent="open"
      @keydown.space.self.prevent="open"
    >
      <img v-if="photo" :src="photo" alt="" class="photo" draggable="false" />
      <template v-if="cardStyle === 'frame' && item && stats">
        <span class="frame-corner tl" aria-hidden="true" />
        <span class="frame-corner tr" aria-hidden="true" />
        <span class="frame-corner bl" aria-hidden="true" />
        <span class="frame-corner br" aria-hidden="true" />
      </template>
      <div v-if="!item" class="no-date">
        <span class="material-symbols-outlined">event</span
        ><strong>{{ layoutSize === '1x1' ? '添加' : '添加纪念日' }}</strong>
      </div>
      <div v-else-if="!stats" class="no-date">请检查日期</div>
      <template v-else>
        <div class="date-content">
          <div
            class="headline"
            :class="{ 'cal-header': cardStyle === 'calendar' && large }"
            :style="cardStyle === 'calendar' && large ? { background: accentColor } : undefined"
          >
            <span v-if="item.icon">{{ item.icon }}</span
            ><strong :title="item.title">{{ item.title }}</strong>
          </div>
          <div v-if="cardStyle === 'flip' && large" class="flip-row">
            <small v-if="!stats.isToday" class="flip-prefix">{{ stats.prefix }}</small>
            <div class="flip-digits">
              <span v-for="(digit, idx) in flipDigits" :key="idx" class="flip-digit">{{
                digit
              }}</span>
            </div>
            <small v-if="!stats.isToday" class="flip-unit">天</small>
          </div>
          <div v-else class="number">
            <small v-if="layoutSize !== '1x1' && !stats.isToday">{{ stats.prefix }}</small
            ><b :class="{ long: stats.diffDays >= 1000 }">{{
              stats.isToday ? '今天' : stats.diffDays
            }}</b
            ><small v-if="!stats.isToday">天</small>
          </div>
          <small v-if="large">{{ stats.actualTargetDateStr }}</small>
          <div v-if="large && item.notes" class="caption">{{ item.notes }}</div>
          <div v-if="large && items.length > 1" class="arrows">
            <button class="widget-action" aria-label="上一个事件" @click.stop="switchPrevItem">
              ‹</button
            ><span>{{ items.findIndex((i) => i.id === item?.id) + 1 }} / {{ items.length }}</span
            ><button class="widget-action" aria-label="下一个事件" @click.stop="switchNextItem">
              ›
            </button>
          </div>
        </div>
        <div v-if="layoutSize === '2x4' && other.length" class="other">
          <button
            v-for="entry in other"
            class="widget-action"
            :key="entry.item.id"
            @click.stop="engine.setActiveItem(entry.item.id)"
          >
            <span>{{ entry.item.title }}</span
            ><b>{{
              entry.stats?.isToday ? '今天' : entry.stats ? `${entry.stats.diffDays} 天` : '—'
            }}</b>
          </button>
        </div>
        <CutdownIllustration
          v-else-if="
            large && (!settings.cardStyle || settings.cardStyle === 'illustration') && !photo
          "
          class="drawing"
          :type="item.illustration"
          :size="layoutSize === '2x4' ? 98 : 52"
          :animated="false"
        />
      </template>
    </article>
    <CutdownModal v-if="dialog" :engine="engine" />
  </WidgetShell>
</template>
<style scoped>
.widget-shell .cutdown-widget {
  isolation: isolate;
  position: relative;
  color: white;
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 14px;
  gap: 10px;
  font-size: 13px;
  line-height: 1.35;
  container-type: size;
  text-shadow: 0 1px 4px #0003;
}
.cutdown-widget:not(.glass)::before,
.photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  object-fit: cover;
  pointer-events: none;
}
.cutdown-widget:not(.glass)::before {
  content: '';
  background: linear-gradient(105deg, #08183038, #08183014);
}
.photo {
  filter: brightness(0.56);
  z-index: -2;
}
.widget-shell .glass,
.widget-shell .calendar-light {
  color: var(--app-text-primary);
  text-shadow: none;
}
.cutdown-widget.calendar-light::before {
  display: none;
}
.cutdown-widget.style-calendar.date-2x2,
.cutdown-widget.style-calendar.date-2x4 {
  padding-top: 0;
}
.headline.cal-header {
  margin: 0 -14px 4px;
  padding: 7px 14px;
  color: #fff;
  font-size: 13px;
  justify-content: center;
  border-radius: 0;
}
.cutdown-widget.style-calendar .number b {
  color: var(--app-text-primary);
}
.flip-row {
  display: flex;
  align-items: baseline;
  gap: 5px;
  flex-wrap: wrap;
}
.flip-digits {
  display: inline-flex;
  gap: 4px;
}
.flip-digit {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 34px;
  padding: 0 5px;
  border-radius: 7px;
  background: rgba(12, 18, 34, 0.52);
  border: 1px solid rgba(255, 255, 255, 0.22);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.2);
  font-size: 20px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #fff;
}
.flip-digit::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background: rgba(255, 255, 255, 0.18);
  pointer-events: none;
}
.frame-corner {
  position: absolute;
  width: 14px;
  height: 14px;
  border-color: rgba(255, 255, 255, 0.72);
  border-style: solid;
  pointer-events: none;
}
.frame-corner.tl {
  top: 8px;
  left: 8px;
  border-width: 2px 0 0 2px;
  border-top-left-radius: 4px;
}
.frame-corner.tr {
  top: 8px;
  right: 8px;
  border-width: 2px 2px 0 0;
  border-top-right-radius: 4px;
}
.frame-corner.bl {
  bottom: 8px;
  left: 8px;
  border-width: 0 0 2px 2px;
  border-bottom-left-radius: 4px;
}
.frame-corner.br {
  bottom: 8px;
  right: 8px;
  border-width: 0 2px 2px 0;
  border-bottom-right-radius: 4px;
}
.no-date {
  display: grid;
  justify-items: center;
  gap: 4px;
  margin: auto;
  text-align: center;
}
.no-date span {
  font-size: 26px;
}
.date-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  position: relative;
}
.headline,
.number,
.arrows {
  display: flex;
  align-items: center;
  gap: 5px;
}
.headline {
  font-size: 15px;
}
.headline strong,
.caption,
.other span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.caption {
  font-size: 12px;
  opacity: 0.9;
}
.number {
  align-items: baseline;
  gap: 3px;
}
.number b {
  font-size: clamp(20px, 22cqw, 44px);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}
.number b.long {
  font-size: clamp(13px, 15cqw, 28px);
}
.number small,
small {
  font-size: 12px;
}
.arrows {
  font-size: 11px;
  gap: 10px;
  margin-top: 2px;
}
.arrows button,
.other button {
  background: #ffffff26;
  border: 0;
  color: inherit;
  cursor: pointer;
  border-radius: 9px;
}
.arrows button {
  font-size: 20px;
  line-height: 21px;
  width: 26px;
}
.drawing {
  position: absolute;
  right: 8px;
  bottom: 12px;
  pointer-events: none;
}
.date-2x2 .drawing {
  opacity: 0.55;
  z-index: -1;
}
.other {
  display: grid;
  gap: 6px;
  width: 48%;
  min-width: 0;
}
.other button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  padding: 9px;
  font-size: 12px;
  min-width: 0;
}
.other b {
  white-space: nowrap;
}
.widget-shell :is(.date-1x1, .date-2x1, .date-1x2) {
  padding: 6px;
  text-align: center;
}
.date-1x2 .date-content {
  flex-direction: row;
  align-items: center;
  justify-content: space-around;
}
.date-1x2 .headline {
  min-width: 0;
}
.date-1x2 .number {
  flex: none;
}
.date-1x2 .number b {
  font-size: 22px;
}
.date-1x2 .number b.long {
  font-size: 16px;
}
:is(.date-1x1, .date-2x1) .headline,
:is(.date-1x1, .date-2x1) .number {
  justify-content: center;
}
:is(.date-1x1, .date-2x1, .date-1x2) .headline {
  font-size: 12px;
}
.date-2x1 .number {
  flex-direction: column;
  align-items: center;
}
.date-2x1 .headline strong {
  white-space: normal;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}
@container (width<45px) {
  .headline,
  .number small,
  .no-date strong {
    display: none;
  }
  .number b {
    font-size: 14px;
  }
}
@container (height<100px) {
  .number small:first-child {
    display: none;
  }
}
</style>
