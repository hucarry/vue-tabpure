<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useDialogFocus } from '../../components/itab/useDialogFocus'
import { useWidgetStorage } from '../../composables/useWidgetStorage'
import {
  WORLD_CITIES,
  formatCityTime,
  getCityOption,
  type WorldClockState,
} from './worldClockEngine'

defineProps<{ layoutSize: LayoutSize; widgetId?: string }>()

const title = '世界时钟'
const now = ref(new Date())
const showDetail = ref(false)
const { dialogRef, handleDialogKeydown } = useDialogFocus(showDetail)
let timer: ReturnType<typeof setInterval> | undefined

const state = useWidgetStorage<WorldClockState>('itab-worldclock-widget', {
  cities: ['shanghai', 'tokyo', 'london', 'newyork'],
  hour24: true,
})

const activeCities = computed(() => {
  const list = state.value.cities.length ? state.value.cities : ['shanghai']
  return list.map((id) => formatCityTime(getCityOption(id), now.value, state.value.hour24))
})

const primaryCity = computed(() => activeCities.value[0]!)
const secondaryCity = computed(() => activeCities.value[1] ?? activeCities.value[0]!)

function toggleCity(id: string) {
  const exists = state.value.cities.includes(id)
  if (exists && state.value.cities.length <= 1) return
  state.value = {
    ...state.value,
    cities: exists ? state.value.cities.filter((c) => c !== id) : [...state.value.cities, id],
  }
}

function toggleHour24() {
  state.value = { ...state.value, hour24: !state.value.hour24 }
}

onMounted(() => {
  timer = setInterval(() => {
    now.value = new Date()
  }, 15_000)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @click="showDetail = true">
    <article class="wc-card" :class="`wc-size-${layoutSize}`">
      <WidgetLayout :layout-size="layoutSize">
        <template #1x1>
          <div class="wc-1x1">
            <span class="wc-city-tag">{{ primaryCity.name }}</span>
            <strong class="wc-time-sm">{{ primaryCity.timeText }}</strong>
          </div>
        </template>

        <template #1x2>
          <div class="wc-1x2">
            <span class="wc-city-name">{{ primaryCity.flag }} {{ primaryCity.name }}</span>
            <strong class="wc-time-md">{{ primaryCity.timeText }}</strong>
          </div>
        </template>

        <template #2x1>
          <div class="wc-2x1">
            <div class="wc-mini-block">
              <span class="wc-city-tag">{{ primaryCity.name }}</span>
              <strong class="wc-time-sm">{{ primaryCity.timeText }}</strong>
            </div>
            <div class="wc-mini-block">
              <span class="wc-city-tag">{{ secondaryCity.name }}</span>
              <strong class="wc-time-sm">{{ secondaryCity.timeText }}</strong>
            </div>
          </div>
        </template>

        <template #2x2>
          <div class="wc-2x2">
            <header class="wc-head">
              <span>世界时钟</span>
              <span class="material-symbols-outlined wc-icon" aria-hidden="true">public</span>
            </header>
            <div class="wc-list">
              <div v-for="c in activeCities.slice(0, 3)" :key="c.id" class="wc-row">
                <span class="wc-row-city">{{ c.flag }} {{ c.name }}</span>
                <strong class="wc-row-time">{{ c.timeText }}</strong>
              </div>
            </div>
          </div>
        </template>

        <template #2x4>
          <div class="wc-2x4">
            <div v-for="c in activeCities.slice(0, 4)" :key="c.id" class="wc-col">
              <span class="wc-col-city">{{ c.flag }} {{ c.name }}</span>
              <strong class="wc-col-time">{{ c.timeText }}</strong>
              <span class="wc-col-date">{{ c.dateText }}</span>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <Teleport to="body">
      <div
        v-if="showDetail"
        class="wc-modal-overlay"
        @click.self="showDetail = false"
        @keydown.esc.stop="showDetail = false"
        @keydown="handleDialogKeydown"
      >
        <section
          ref="dialogRef"
          class="wc-modal"
          role="dialog"
          aria-modal="true"
          aria-label="世界时钟设置"
          tabindex="-1"
        >
          <header class="wc-modal-head">
            <h2>世界时钟</h2>
            <div class="wc-modal-actions">
              <button type="button" class="wc-pill-btn" @click="toggleHour24">
                {{ state.hour24 ? '24 小时制' : '12 小时制' }}
              </button>
              <button
                type="button"
                class="wc-close-btn"
                aria-label="关闭弹窗"
                data-dialog-initial-focus
                @click="showDetail = false"
              >
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
          </header>
          <div class="wc-modal-grid">
            <button
              v-for="city in WORLD_CITIES"
              :key="city.id"
              type="button"
              class="wc-city-card"
              :class="{ active: state.cities.includes(city.id) }"
              @click="toggleCity(city.id)"
            >
              <div>
                <div class="wc-city-card-name">{{ city.flag }} {{ city.name }}</div>
                <div class="wc-city-card-date">
                  {{ formatCityTime(city, now, state.hour24).dateText }}
                </div>
              </div>
              <strong class="wc-city-card-time">
                {{ formatCityTime(city, now, state.hour24).timeText }}
              </strong>
            </button>
          </div>
        </section>
      </div>
    </Teleport>
  </WidgetShell>
</template>

<style scoped>
.wc-card {
  width: 100%;
  height: 100%;
  background: linear-gradient(150deg, #0f172a 0%, #1e293b 100%);
  color: #f8fafc;
  cursor: pointer;
  user-select: none;
}
.wc-1x1,
.wc-2x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  height: 100%;
}
.wc-2x1 {
  gap: 12px;
}
.wc-mini-block {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.wc-city-tag {
  font-size: 11px;
  color: #93c5fd;
}
.wc-time-sm {
  font-size: 17px;
  font-variant-numeric: tabular-nums;
}
.wc-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 0 4px;
}
.wc-city-name {
  font-size: 13px;
  font-weight: 600;
}
.wc-time-md {
  font-size: 20px;
  color: #60a5fa;
  font-variant-numeric: tabular-nums;
}
.wc-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 100%;
  height: 100%;
}
.wc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: #94a3b8;
  font-weight: 600;
}
.wc-icon {
  font-size: 16px;
  color: #60a5fa;
}
.wc-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.wc-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
}
.wc-row-time {
  color: #93c5fd;
  font-variant-numeric: tabular-nums;
}
.wc-2x4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  width: 100%;
  height: 100%;
  align-items: center;
}
.wc-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 4px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
}
.wc-col-city {
  font-size: 12px;
  color: #cbd5e1;
}
.wc-col-time {
  font-size: 20px;
  color: #60a5fa;
  font-variant-numeric: tabular-nums;
}
.wc-col-date {
  font-size: 11px;
  color: #94a3b8;
}
.wc-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(2, 6, 23, 0.72);
  backdrop-filter: blur(8px);
}
.wc-modal {
  width: min(560px, 100%);
  padding: 20px;
  border-radius: 16px;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 14px;
  outline: none;
}
.wc-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.wc-modal-head h2 {
  margin: 0;
  font-size: 17px;
}
.wc-modal-actions {
  display: flex;
  gap: 8px;
}
.wc-pill-btn,
.wc-close-btn {
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  padding: 5px 10px;
  font-size: 12px;
}
.wc-close-btn {
  display: inline-flex;
  align-items: center;
  padding: 4px;
}
.wc-modal-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.wc-city-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.03);
  color: #f8fafc;
  text-align: left;
  cursor: pointer;
}
.wc-city-card.active {
  border-color: #3b82f6;
  background: rgba(59, 130, 246, 0.16);
}
.wc-city-card-name {
  font-size: 13px;
  font-weight: 600;
}
.wc-city-card-date {
  font-size: 11px;
  color: #94a3b8;
}
.wc-city-card-time {
  font-size: 16px;
  color: #93c5fd;
  font-variant-numeric: tabular-nums;
}
</style>
