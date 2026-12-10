<script setup lang="ts">
import { computed } from 'vue'
import type { LayoutSize } from '../../../types/itab'
import type { OffworkConfig } from '../types'
import WorkCatIllustration from './WorkCatIllustration.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  config: OffworkConfig
  countdown: { text: string; hours: string; mins: string; secs: string; status: string }
  daysToPayday: number
  daysToFriday: number
  nextHoliday: { name: string; days: number }
  todayIncome: string
}>()

const cardStyle = computed(() => {
  const base: Record<string, string> = {
    color: props.config.fontColor,
    fontFamily: props.config.fontFamily,
  }
  if (props.config.bgType === 'image' && props.config.bgImage) {
    base.backgroundImage = `url("${props.config.bgImage}")`
    base.backgroundSize = 'cover'
    base.backgroundPosition = 'center'
    base.backgroundColor = '#ffffff'
  } else if (props.config.bgColor.startsWith('linear-gradient')) {
    base.backgroundImage = props.config.bgColor
    base.backgroundColor = 'transparent'
  } else {
    base.backgroundColor = props.config.bgColor
    base.backgroundImage = 'none'
  }
  return base
})
</script>

<template>
  <article
    class="offwork-card"
    :class="[`offwork-card-${layoutSize}`, { 'is-chinese-format': config.timeFormat === 'chinese' }]"
    :style="cardStyle"
  >
    <!-- 1x1：根据粒度与格式自适应居中排版 -->
    <div v-if="layoutSize === '1x1'" class="tile-1x1">
      <div
        v-if="countdown.status === 'working' && config.timeFormat === 'chinese' && config.timePrecision === 'hms'"
        class="time-1x1-stacked"
      >
        <span>{{ countdown.hours }}<small>时</small>{{ countdown.mins }}<small>分</small></span>
        <span class="sec-line">{{ countdown.secs }}<small>秒</small></span>
      </div>
      <span
        v-else
        class="time-1x1"
        :class="`precision-${config.timePrecision}`"
      >{{ countdown.text }}</span>
    </div>

    <!-- 1x2：左“下班还有 + 倒计时”，右搬砖小猫 -->
    <div v-else-if="layoutSize === '1x2'" class="tile-1x2">
      <div class="left-col">
        <span class="sub-label">下班还有</span>
        <span class="time-1x2">{{ countdown.text }}</span>
      </div>
      <div class="cat-1x2">
        <WorkCatIllustration />
      </div>
    </div>

    <!-- 2x1：上竖排时/分/秒，下搬砖小猫 -->
    <div v-else-if="layoutSize === '2x1'" class="tile-2x1">
      <div v-if="countdown.status === 'working'" class="vertical-time">
        <span>{{ countdown.hours }}<small v-if="config.timeFormat === 'chinese'">时</small></span>
        <span v-if="config.timePrecision !== 'h'">
          {{ countdown.mins }}<small v-if="config.timeFormat === 'chinese'">分</small>
        </span>
        <span v-if="config.timePrecision === 'hms'">
          {{ countdown.secs }}<small v-if="config.timeFormat === 'chinese'">秒</small>
        </span>
      </div>
      <div v-else class="vertical-status">{{ countdown.text }}</div>
      <div class="cat-2x1">
        <WorkCatIllustration />
      </div>
    </div>

    <!-- 2x2：上居中“下班还有 + 倒计时”，下居中搬砖小猫 -->
    <div v-else-if="layoutSize === '2x2'" class="tile-2x2">
      <div class="top-center">
        <span class="sub-label">下班还有</span>
        <span class="time-2x2">{{ countdown.text }}</span>
      </div>
      <div class="cat-2x2">
        <WorkCatIllustration />
      </div>
    </div>

    <!-- 2x4：左“下班还有 + 大倒计时 + 4个统计块”，右搬砖小猫 -->
    <div v-else class="tile-2x4">
      <div class="left-2x4">
        <div class="header-2x4">
          <span class="sub-label">下班还有</span>
          <span class="time-2x4">{{ countdown.text }}</span>
        </div>

        <div class="stats-grid">
          <div v-if="config.showPayday" class="stat-pill">
            <span class="stat-name">发薪</span>
            <span class="stat-val">{{ daysToPayday }}</span>
            <span class="stat-unit">天</span>
          </div>
          <div v-if="config.showFriday" class="stat-pill">
            <span class="stat-name">周五</span>
            <span class="stat-val">{{ daysToFriday }}</span>
            <span class="stat-unit">天</span>
          </div>
          <div v-if="config.showHoliday" class="stat-pill">
            <span class="stat-name">{{ nextHoliday.name }}</span>
            <span class="stat-val">{{ nextHoliday.days }}</span>
            <span class="stat-unit">天</span>
          </div>
          <div v-if="config.showIncome" class="stat-pill">
            <span class="stat-name">今天赚了</span>
            <span class="stat-val stat-money">{{ todayIncome }}</span>
            <span class="stat-unit">¥</span>
          </div>
        </div>
      </div>

      <div class="cat-2x4">
        <WorkCatIllustration />
      </div>
    </div>
  </article>
</template>

<style scoped>
.offwork-card {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  border-radius: inherit;
  font-variant-numeric: tabular-nums;
}

.sub-label {
  font-size: 13px;
  font-weight: 500;
  opacity: 0.85;
  line-height: 1.2;
  white-space: nowrap;
}

/* 1x1 */
.tile-1x1 {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px;
}
.time-1x1 {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.02em;
  white-space: nowrap;
}
.time-1x1.precision-hm {
  font-size: 18px;
}
.time-1x1.precision-h {
  font-size: 24px;
}
.is-chinese-format .time-1x1.precision-hm {
  font-size: 13px;
}
.is-chinese-format .time-1x1.precision-h {
  font-size: 20px;
}
.time-1x1-stacked {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.15;
  white-space: nowrap;
}
.time-1x1-stacked small {
  font-size: 10px;
  font-weight: 500;
  opacity: 0.85;
  margin: 0 1px;
}
.time-1x1-stacked .sec-line {
  font-size: 13px;
}

/* 1x2 */
.tile-1x2 {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px 8px 14px;
  gap: 8px;
}
.tile-1x2 .left-col {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 4px;
  min-width: 0;
}
.tile-1x2 .sub-label {
  font-size: 12px;
}
.time-1x2 {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.05;
  white-space: nowrap;
}
.is-chinese-format .time-1x2 {
  font-size: 15px;
}
.cat-1x2 {
  width: 58px;
  height: 58px;
  flex-shrink: 0;
}

/* 2x1 */
.tile-2x1 {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 14px 8px 10px;
}
.vertical-time {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 22px;
  font-weight: 600;
  line-height: 1.05;
}
.vertical-time small {
  font-size: 12px;
  font-weight: 500;
  margin-left: 1px;
  opacity: 0.85;
}
.vertical-status {
  font-size: 14px;
  font-weight: 700;
  text-align: center;
  margin-top: 24px;
}
.cat-2x1 {
  width: 60px;
  height: 60px;
  flex-shrink: 0;
}

/* 2x2 */
.tile-2x2 {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 14px 12px 8px;
}
.top-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}
.time-2x2 {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.1;
  white-space: nowrap;
}
.is-chinese-format .time-2x2 {
  font-size: 18px;
}
.cat-2x2 {
  width: 96px;
  height: 96px;
  flex-shrink: 0;
}

/* 2x4 */
.tile-2x4 {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  padding: 14px 14px 14px 18px;
  gap: 10px;
}
.left-2x4 {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.header-2x4 {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.time-2x4 {
  font-size: 34px;
  font-weight: 600;
  line-height: 1.05;
  letter-spacing: -0.02em;
  white-space: nowrap;
}
.is-chinese-format .time-2x4 {
  font-size: 26px;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}
.stat-pill {
  background: rgba(128, 128, 128, 0.14);
  border-radius: 10px;
  padding: 6px 2px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-width: 0;
}
.stat-name {
  font-size: 10px;
  opacity: 0.82;
  white-space: nowrap;
  max-width: 100%;
}
.stat-val {
  font-size: 16px;
  font-weight: 700;
  line-height: 1.15;
  white-space: nowrap;
}
.stat-money {
  font-size: 12px;
}
.stat-unit {
  font-size: 11px;
  opacity: 0.78;
}
.cat-2x4 {
  width: 116px;
  height: 116px;
  align-self: flex-end;
  flex-shrink: 0;
}
</style>
