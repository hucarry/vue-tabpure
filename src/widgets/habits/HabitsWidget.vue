<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useDialogFocus } from '../../components/itab/useDialogFocus'
import { useWidgetStorage } from '../../composables/useWidgetStorage'
import {
  computeHabitStreak,
  getDateKey,
  getDefaultHabits,
  isHabitDoneOnDate,
  toggleHabitDate,
  type HabitsState,
} from './habitsEngine'

defineProps<{ layoutSize: LayoutSize; widgetId?: string }>()

const title = '习惯打卡'
const showDetail = ref(false)
const newHabitTitle = ref('')
const { dialogRef, handleDialogKeydown } = useDialogFocus(showDetail)

const state = useWidgetStorage<HabitsState>('itab-habits-widget', {
  items: getDefaultHabits(),
})

const todayKey = computed(() => getDateKey())
const doneCount = computed(
  () => state.value.items.filter((h) => isHabitDoneOnDate(h, todayKey.value)).length,
)
const totalCount = computed(() => state.value.items.length)
const progressPercent = computed(() =>
  totalCount.value ? Math.round((doneCount.value / totalCount.value) * 100) : 0,
)

function toggleHabit(id: string) {
  state.value = {
    items: state.value.items.map((h) => (h.id === id ? toggleHabitDate(h, todayKey.value) : h)),
  }
}

function addHabit() {
  const clean = newHabitTitle.value.trim()
  if (!clean) return
  state.value = {
    items: [
      ...state.value.items,
      { id: `habit-${Date.now()}`, title: clean, icon: '✨', completedDates: [] },
    ],
  }
  newHabitTitle.value = ''
}

function removeHabit(id: string) {
  state.value = { items: state.value.items.filter((h) => h.id !== id) }
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @click="showDetail = true">
    <article class="hb-card" :class="`hb-size-${layoutSize}`">
      <WidgetLayout :layout-size="layoutSize">
        <template #1x1>
          <div class="hb-1x1">
            <strong class="hb-pct">{{ progressPercent }}%</strong>
            <span class="hb-sub">{{ doneCount }}/{{ totalCount }}</span>
          </div>
        </template>
        <template #1x2>
          <div class="hb-1x2">
            <span class="hb-label">今日打卡</span>
            <strong class="hb-pct-md">{{ doneCount }} / {{ totalCount }}</strong>
          </div>
        </template>
        <template #2x1>
          <div class="hb-2x1">
            <span class="hb-label">打卡</span>
            <strong class="hb-pct">{{ progressPercent }}%</strong>
            <span class="hb-sub">{{ doneCount }}/{{ totalCount }} 项</span>
          </div>
        </template>
        <template #2x2>
          <div class="hb-2x2">
            <header class="hb-head">
              <span>习惯打卡</span>
              <span class="hb-badge">{{ doneCount }}/{{ totalCount }}</span>
            </header>
            <div class="hb-list">
              <button
                v-for="h in state.items.slice(0, 3)"
                :key="h.id"
                type="button"
                class="hb-item"
                :class="{ done: isHabitDoneOnDate(h, todayKey) }"
                @click.stop="toggleHabit(h.id)"
              >
                <span>{{ h.icon }} {{ h.title }}</span>
                <span>{{ isHabitDoneOnDate(h, todayKey) ? '✓' : '○' }}</span>
              </button>
            </div>
          </div>
        </template>
        <template #2x4>
          <div class="hb-2x4">
            <div class="hb-summary">
              <span class="hb-label">今日完成度</span>
              <strong class="hb-pct-lg">{{ progressPercent }}%</strong>
              <span class="hb-sub">{{ doneCount }} / {{ totalCount }} 已打卡</span>
            </div>
            <div class="hb-list">
              <button
                v-for="h in state.items.slice(0, 3)"
                :key="h.id"
                type="button"
                class="hb-item"
                :class="{ done: isHabitDoneOnDate(h, todayKey) }"
                @click.stop="toggleHabit(h.id)"
              >
                <span>{{ h.icon }} {{ h.title }}</span>
                <span class="hb-streak">连签 {{ computeHabitStreak(h) }} 天</span>
              </button>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <Teleport to="body">
      <div
        v-if="showDetail"
        class="hb-modal-overlay"
        @click.self="showDetail = false"
        @keydown.esc.stop="showDetail = false"
        @keydown="handleDialogKeydown"
      >
        <section
          ref="dialogRef"
          class="hb-modal"
          role="dialog"
          aria-modal="true"
          aria-label="每日习惯打卡"
          tabindex="-1"
        >
          <header class="hb-modal-head">
            <h2>每日习惯打卡 ({{ doneCount }}/{{ totalCount }})</h2>
            <button
              type="button"
              class="hb-close-btn"
              aria-label="关闭弹窗"
              data-dialog-initial-focus
              @click="showDetail = false"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </header>

          <form class="hb-add-form" @submit.prevent="addHabit">
            <input
              v-model="newHabitTitle"
              type="text"
              placeholder="新增习惯，如：早睡 / 背单词 30 个"
              aria-label="新增习惯名称"
            />
            <button type="submit">添加</button>
          </form>

          <div class="hb-modal-list">
            <div
              v-for="h in state.items"
              :key="h.id"
              class="hb-modal-row"
              :class="{ done: isHabitDoneOnDate(h, todayKey) }"
            >
              <button type="button" class="hb-check-btn" @click="toggleHabit(h.id)">
                <span>{{ isHabitDoneOnDate(h, todayKey) ? '☑' : '☐' }}</span>
                <span>{{ h.icon }} {{ h.title }}</span>
              </button>
              <span class="hb-streak">连续 {{ computeHabitStreak(h) }} 天</span>
              <button
                type="button"
                class="hb-del-btn"
                aria-label="删除习惯"
                @click="removeHabit(h.id)"
              >
                ×
              </button>
            </div>
          </div>
        </section>
      </div>
    </Teleport>
  </WidgetShell>
</template>

<style scoped>
.hb-card {
  width: 100%;
  height: 100%;
  background: linear-gradient(145deg, #132a1e 0%, #0f172a 100%);
  color: #f8fafc;
  cursor: pointer;
  user-select: none;
}
.hb-1x1,
.hb-2x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  height: 100%;
}
.hb-pct,
.hb-pct-md,
.hb-pct-lg {
  color: #4ade80;
  font-variant-numeric: tabular-nums;
}
.hb-pct {
  font-size: 20px;
}
.hb-pct-md {
  font-size: 18px;
}
.hb-pct-lg {
  font-size: 28px;
}
.hb-sub,
.hb-label {
  font-size: 11.5px;
  color: #cbd5e1;
}
.hb-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}
.hb-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 100%;
  height: 100%;
}
.hb-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #94a3b8;
}
.hb-badge {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(74, 222, 128, 0.18);
  color: #86efac;
  font-size: 11px;
}
.hb-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.hb-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 8px;
  border-radius: 8px;
  border: none;
  background: rgba(255, 255, 255, 0.06);
  color: #f1f5f9;
  font-size: 12px;
  cursor: pointer;
}
.hb-item.done {
  background: rgba(74, 222, 128, 0.18);
  color: #86efac;
}
.hb-2x4 {
  display: grid;
  grid-template-columns: 0.9fr 1.3fr;
  gap: 14px;
  width: 100%;
  height: 100%;
  align-items: center;
}
.hb-summary {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.hb-streak {
  font-size: 11px;
  color: #94a3b8;
}
.hb-modal-overlay {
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
.hb-modal {
  width: min(500px, 100%);
  padding: 20px;
  border-radius: 16px;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 12px;
  outline: none;
}
.hb-modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.hb-modal-head h2 {
  margin: 0;
  font-size: 16.5px;
}
.hb-close-btn {
  background: rgba(255, 255, 255, 0.08);
  border: none;
  color: #e2e8f0;
  border-radius: 8px;
  padding: 4px;
  cursor: pointer;
}
.hb-add-form {
  display: flex;
  gap: 8px;
}
.hb-add-form input {
  flex: 1;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(15, 23, 42, 0.9);
  color: #f8fafc;
}
.hb-add-form button {
  padding: 0 14px;
  border-radius: 8px;
  border: 1px solid rgba(74, 222, 128, 0.4);
  background: rgba(74, 222, 128, 0.18);
  color: #86efac;
  cursor: pointer;
}
.hb-modal-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.hb-modal-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
}
.hb-modal-row.done {
  background: rgba(74, 222, 128, 0.12);
}
.hb-check-btn {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  background: none;
  border: none;
  color: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}
.hb-del-btn {
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  font-size: 16px;
}
</style>
