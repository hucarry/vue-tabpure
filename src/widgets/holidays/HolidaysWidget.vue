<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useDialogFocus } from '../../components/itab/useDialogFocus'
import { getNextHoliday, getUpcomingHolidays } from './holidaysEngine'

defineProps<{ layoutSize: LayoutSize; widgetId?: string }>()

const title = '节假日倒计时'
const showDetail = ref(false)
const { dialogRef, handleDialogKeydown } = useDialogFocus(showDetail)

const nextHoliday = computed(() => getNextHoliday())
const upcoming = computed(() => getUpcomingHolidays())
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @click="showDetail = true">
    <article class="hl-card" :class="`hl-size-${layoutSize}`">
      <WidgetLayout :layout-size="layoutSize">
        <template #1x1>
          <div class="hl-1x1">
            <span class="hl-name-sm">{{ nextHoliday.name }}</span>
            <strong class="hl-days-sm">{{ nextHoliday.daysLeft }}天</strong>
          </div>
        </template>
        <template #1x2>
          <div class="hl-1x2">
            <span class="hl-name-md">距 {{ nextHoliday.name }}</span>
            <strong class="hl-days-md">{{ nextHoliday.daysLeft }} 天</strong>
          </div>
        </template>
        <template #2x1>
          <div class="hl-2x1">
            <span class="hl-name-sm">距{{ nextHoliday.name }}</span>
            <strong class="hl-days-lg">{{ nextHoliday.daysLeft }}</strong>
            <span class="hl-sub">天 · 休{{ nextHoliday.daysOff }}天</span>
          </div>
        </template>
        <template #2x2>
          <div class="hl-2x2">
            <header class="hl-head">
              <span>下一假期</span>
              <span class="hl-pill">休 {{ nextHoliday.daysOff }} 天</span>
            </header>
            <div class="hl-main">
              <strong class="hl-days-xl">{{ nextHoliday.daysLeft }}</strong>
              <span class="hl-unit">天</span>
            </div>
            <footer class="hl-foot">
              <strong>{{ nextHoliday.name }}</strong>
              <span class="hl-sub">{{ nextHoliday.rangeText }}</span>
            </footer>
          </div>
        </template>
        <template #2x4>
          <div class="hl-2x4">
            <div class="hl-left">
              <span class="hl-pill">最近假期 · 休 {{ nextHoliday.daysOff }} 天</span>
              <div class="hl-main">
                <strong class="hl-days-xl">{{ nextHoliday.daysLeft }}</strong>
                <span class="hl-unit">天后 · {{ nextHoliday.name }}</span>
              </div>
              <span class="hl-sub">{{ nextHoliday.rangeText }}</span>
            </div>
            <div class="hl-right">
              <div v-for="h in upcoming.slice(1, 4)" :key="h.id" class="hl-row">
                <span>{{ h.name }}（休{{ h.daysOff }}天）</span>
                <strong>{{ h.daysLeft }} 天</strong>
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <Teleport to="body">
      <div
        v-if="showDetail"
        class="hl-modal-overlay"
        @click.self="showDetail = false"
        @keydown.esc.stop="showDetail = false"
        @keydown="handleDialogKeydown"
      >
        <section
          ref="dialogRef"
          class="hl-modal"
          role="dialog"
          aria-modal="true"
          aria-label="法定节假日日历"
          tabindex="-1"
        >
          <header class="hl-modal-head">
            <h2>法定节假日倒计时</h2>
            <button
              type="button"
              class="hl-close-btn"
              aria-label="关闭弹窗"
              data-dialog-initial-focus
              @click="showDetail = false"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </header>
          <div class="hl-modal-list">
            <div v-for="h in upcoming" :key="h.id" class="hl-modal-row">
              <div>
                <strong>{{ h.name }}</strong>
                <div class="hl-sub">{{ h.rangeText }} · 放假 {{ h.daysOff }} 天</div>
              </div>
              <strong class="hl-days-md">{{ h.daysLeft }} 天后</strong>
            </div>
          </div>
        </section>
      </div>
    </Teleport>
  </WidgetShell>
</template>

<style scoped>
.hl-card {
  width: 100%;
  height: 100%;
  background: linear-gradient(145deg, #3b0764 0%, #1e1b4b 100%);
  color: #faf5ff;
  cursor: pointer;
  user-select: none;
}
.hl-1x1,
.hl-2x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  height: 100%;
}
.hl-name-sm {
  font-size: 11.5px;
  color: #e9d5ff;
}
.hl-days-sm {
  font-size: 18px;
  color: #fbbf24;
}
.hl-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}
.hl-name-md {
  font-size: 13px;
}
.hl-days-md {
  font-size: 18px;
  color: #fbbf24;
}
.hl-days-lg {
  font-size: 28px;
  color: #fbbf24;
}
.hl-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 100%;
  height: 100%;
}
.hl-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #d8b4fe;
}
.hl-pill {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(251, 191, 36, 0.2);
  color: #fde68a;
  font-size: 11px;
  width: fit-content;
}
.hl-main {
  display: flex;
  align-items: baseline;
  gap: 5px;
}
.hl-days-xl {
  font-size: 32px;
  line-height: 1;
  color: #fbbf24;
}
.hl-unit {
  font-size: 13px;
  color: #e9d5ff;
}
.hl-foot {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.hl-sub {
  font-size: 11px;
  color: #cbd5e1;
}
.hl-2x4 {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: 14px;
  width: 100%;
  height: 100%;
  align-items: center;
}
.hl-left {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.hl-right {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-left: 14px;
  border-left: 1px solid rgba(255, 255, 255, 0.14);
}
.hl-row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
}
.hl-modal-overlay {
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
.hl-modal {
  width: min(480px, 100%);
  padding: 20px;
  border-radius: 16px;
  background: #1e1b4b;
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #faf5ff;
  display: flex;
  flex-direction: column;
  gap: 12px;
  outline: none;
}
.hl-modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.hl-modal-head h2 {
  margin: 0;
  font-size: 17px;
}
.hl-close-btn {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: #f3e8ff;
  border-radius: 8px;
  padding: 4px;
  cursor: pointer;
}
.hl-modal-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.hl-modal-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.06);
}
</style>
