<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useCutdownEngine } from './composables/useCutdownEngine'
import CutdownModal from './components/CutdownModal.vue'
import CutdownIllustration from './components/CutdownIllustration.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const showDetail = ref(false)

const engine = useCutdownEngine(props.widgetId)
const {
  items,
  activeItem,
  activeStats,
  switchNextItem,
  setActiveItem,
} = engine

function handleClick(size: LayoutSize) {
  // 1x1 或小型尺寸点击时可快速轮播下一个纪念日
  if (size === '1x1' && items.value.length > 1) {
    switchNextItem()
  }
}
</script>

<template>
  <WidgetShell
    :layout-size="layoutSize"
    :title="activeItem.title || '倒计时'"
    @click="handleClick(layoutSize)"
    @dblclick="showDetail = true"
  >
    <article
      class="cutdown-widget-root"
      :class="[`cutdown-widget-${layoutSize}`, `theme-${activeItem.theme}`]"
    >
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 极简磁贴布局 -->
        <template #1x1>
          <div
            class="tile-1x1"
            :title="`双击打开详情管理\n${activeItem.title}: ${activeStats.prefix} ${activeStats.diffDays} 天`"
          >
            <div class="mini-header">
              <span class="mini-badge">{{ activeStats.categoryLabel }}</span>
              <CutdownIllustration :type="activeItem.illustration" :size="24" :animated="false" />
            </div>
            <div class="mini-count-box">
              <span class="mini-days-num">{{ activeStats.diffDays }}</span>
              <span class="mini-days-unit">天</span>
            </div>
            <span class="mini-title-text">{{ activeItem.title }}</span>
          </div>
        </template>

        <!-- 1x2 横向胶囊条布局 -->
        <template #1x2>
          <div class="tile-1x2">
            <div class="tile-1x2-left">
              <div class="mini-icon-circle">
                <CutdownIllustration :type="activeItem.illustration" :size="32" />
              </div>
              <div class="tile-1x2-info">
                <div class="tag-title-row">
                  <span class="pill-category">{{ activeStats.categoryLabel }}</span>
                  <span class="tile-1x2-title">{{ activeItem.title }}</span>
                </div>
                <span class="tile-1x2-date">{{ activeStats.formattedTargetDate }}</span>
              </div>
            </div>
            <div class="tile-1x2-right">
              <span class="mini-prefix">{{ activeStats.prefix }}</span>
              <div class="digits-box">
                <span class="digits-val">{{ activeStats.diffDays }}</span>
                <span class="digits-unit">天</span>
              </div>
            </div>
          </div>
        </template>

        <!-- 2x1 竖向卡片布局 -->
        <template #2x1>
          <div class="tile-2x1">
            <div class="tile-2x1-top">
              <span class="pill-category">{{ activeStats.categoryLabel }}</span>
              <CutdownIllustration :type="activeItem.illustration" :size="40" />
            </div>
            <div class="tile-2x1-mid">
              <span class="prefix-text">{{ activeStats.prefix }}</span>
              <div class="count-large">
                <span class="num">{{ activeStats.diffDays }}</span>
                <span class="unit">天</span>
              </div>
            </div>
            <div class="tile-2x1-bottom">
              <span class="event-name">{{ activeItem.title }}</span>
            </div>
          </div>
        </template>

        <!-- 2x2 标准主卡片布局 -->
        <template #2x2>
          <div class="tile-2x2">
            <!-- 头部操作区 -->
            <header class="tile-2x2-header">
              <div class="header-left">
                <span class="category-chip">{{ activeStats.categoryLabel }}</span>
                <span v-if="activeItem.repeat === 'yearly'" class="repeat-chip">每年</span>
              </div>
              <div class="header-right">
                <button
                  v-if="items.length > 1"
                  type="button"
                  class="icon-btn"
                  title="切换下一个纪念日"
                  @click.stop="switchNextItem"
                >
                  <span class="material-symbols-outlined">swap_horiz</span>
                </button>
                <button
                  type="button"
                  class="icon-btn"
                  title="管理倒计时"
                  @click.stop="showDetail = true"
                >
                  <span class="material-symbols-outlined">settings</span>
                </button>
              </div>
            </header>

            <!-- 中部大展示区 (插画 + 巨大天数) -->
            <main class="tile-2x2-body">
              <div class="illustration-slot">
                <CutdownIllustration :type="activeItem.illustration" :size="64" />
              </div>
              <div class="digits-slot">
                <span class="count-prefix">{{ activeStats.prefix }}</span>
                <div class="count-digits">
                  <span class="bignum">{{ activeStats.diffDays }}</span>
                  <span class="unit">天</span>
                </div>
              </div>
            </main>

            <!-- 底部信息 (事件名 + 目标日期 + 备忘) -->
            <footer class="tile-2x2-footer">
              <div class="footer-title-row">
                <h3 class="event-title">{{ activeItem.title }}</h3>
                <span class="date-hint">{{ activeStats.formattedTargetDate }}</span>
              </div>
              <p v-if="activeItem.notes" class="footer-notes">
                {{ activeItem.notes }}
              </p>
            </footer>
          </div>
        </template>

        <!-- 2x4 全景宽幅看板布局 -->
        <template #2x4>
          <div class="tile-2x4">
            <!-- 左侧主焦点展示 -->
            <div class="tile-2x4-left">
              <div class="hero-header">
                <span class="category-chip">{{ activeStats.categoryLabel }}</span>
                <span class="date-chip">目标: {{ activeStats.formattedTargetDate }}</span>
              </div>
              <div class="hero-content">
                <CutdownIllustration :type="activeItem.illustration" :size="72" />
                <div class="hero-digits-wrap">
                  <span class="hero-prefix">{{ activeStats.prefix }}</span>
                  <div class="hero-digits">
                    <span class="hero-bignum">{{ activeStats.diffDays }}</span>
                    <span class="hero-unit">天</span>
                  </div>
                </div>
              </div>
              <div class="hero-footer">
                <h2 class="hero-title">{{ activeItem.title }}</h2>
                <p v-if="activeItem.notes" class="hero-notes">{{ activeItem.notes }}</p>
              </div>
            </div>

            <!-- 右侧事件速览与切换列表 -->
            <div class="tile-2x4-right">
              <div class="right-header">
                <span class="right-title">我的纪念日库 ({{ items.length }})</span>
                <button
                  type="button"
                  class="manage-btn"
                  @click.stop="showDetail = true"
                >
                  <span class="material-symbols-outlined">dashboard_customize</span>
                  <span>管理</span>
                </button>
              </div>

              <div class="mini-cards-list">
                <div
                  v-for="item in items.slice(0, 3)"
                  :key="item.id"
                  class="mini-item-card"
                  :class="{ 'is-selected': item.id === activeItem.id }"
                  @click.stop="setActiveItem(item.id)"
                >
                  <CutdownIllustration :type="item.illustration" :size="24" :animated="false" />
                  <div class="mini-card-info">
                    <span class="mini-card-title">{{ item.title }}</span>
                    <span class="mini-card-sub">{{ item.category === 'love' ? '已相爱' : '剩余' }} {{ engine.calculateCutdownStats(item).diffDays }}天</span>
                  </div>
                  <span
                    v-if="item.id === activeItem.id"
                    class="material-symbols-outlined selected-dot"
                  >
                    radio_button_checked
                  </span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- 弹窗详情管理 -->
    <CutdownModal
      v-if="showDetail"
      v-model:show="showDetail"
      :engine="engine"
    />
  </WidgetShell>
</template>

<style scoped>
.cutdown-widget-root {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  box-sizing: border-box;
  color: #ffffff;
  position: relative;
  overflow: hidden;
  user-select: none;
  transition: all 0.3s ease;
}

/* 主题渐变映射 */
.theme-rose {
  background: linear-gradient(135deg, #ff758c 0%, #ff4b2b 100%);
}
.theme-sunset {
  background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%);
}
.theme-blue {
  background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
}
.theme-cyan {
  background: linear-gradient(135deg, #06b6d4 0%, #0284c7 100%);
}
.theme-emerald {
  background: linear-gradient(135deg, #10b981 0%, #047857 100%);
}
.theme-purple {
  background: linear-gradient(135deg, #a855f7 0%, #6b21a8 100%);
}
.theme-amber {
  background: linear-gradient(135deg, #facc15 0%, #d97706 100%);
}
.theme-dark {
  background: linear-gradient(135deg, #334155 0%, #0f172a 100%);
}

/* ================= 1x1 布局 ================= */
.tile-1x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 10px;
  box-sizing: border-box;
}

.mini-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mini-badge {
  font-size: 9px;
  background: rgba(255, 255, 255, 0.22);
  padding: 1px 4px;
  border-radius: 4px;
  font-weight: 600;
}

.mini-count-box {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 1px;
}

.mini-days-num {
  font-size: 24px;
  font-weight: 900;
  font-family: monospace;
  line-height: 1;
}

.mini-days-unit {
  font-size: 10px;
  font-weight: 600;
  opacity: 0.85;
}

.mini-title-text {
  font-size: 11px;
  font-weight: 600;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ================= 1x2 布局 ================= */
.tile-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 14px;
  box-sizing: border-box;
}

.tile-1x2-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.mini-icon-circle {
  width: 38px;
  height: 38px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.tile-1x2-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.tag-title-row {
  display: flex;
  align-items: center;
  gap: 4px;
}

.pill-category {
  font-size: 9px;
  background: rgba(255, 255, 255, 0.25);
  padding: 1px 5px;
  border-radius: 4px;
  font-weight: 600;
  white-space: nowrap;
}

.tile-1x2-title {
  font-size: 13px;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tile-1x2-date {
  font-size: 10px;
  opacity: 0.75;
}

.tile-1x2-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  flex-shrink: 0;
}

.mini-prefix {
  font-size: 10px;
  opacity: 0.85;
}

.digits-box {
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.digits-val {
  font-size: 20px;
  font-weight: 900;
  font-family: monospace;
}

.digits-unit {
  font-size: 11px;
  font-weight: 600;
}

/* ================= 2x1 布局 ================= */
.tile-2x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  height: 100%;
  padding: 12px 8px;
  box-sizing: border-box;
  text-align: center;
}

.tile-2x1-top {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.tile-2x1-mid {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.prefix-text {
  font-size: 10px;
  opacity: 0.8;
}

.count-large {
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.count-large .num {
  font-size: 24px;
  font-weight: 900;
  font-family: monospace;
}

.count-large .unit {
  font-size: 11px;
  font-weight: 600;
}

.tile-2x1-bottom {
  max-width: 100%;
}

.event-name {
  font-size: 12px;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
}

/* ================= 2x2 布局 ================= */
.tile-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 14px;
  box-sizing: border-box;
}

.tile-2x2-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.category-chip, .repeat-chip {
  background: rgba(255, 255, 255, 0.22);
  backdrop-filter: blur(8px);
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
}

.header-right {
  display: flex;
  gap: 4px;
}

.icon-btn {
  background: rgba(255, 255, 255, 0.18);
  border: none;
  color: #ffffff;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 150ms;
}

.icon-btn:hover {
  background: rgba(255, 255, 255, 0.35);
}

.icon-btn span {
  font-size: 16px;
}

.tile-2x2-body {
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 4px 0;
}

.illustration-slot {
  display: flex;
  align-items: center;
  justify-content: center;
}

.digits-slot {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.count-prefix {
  font-size: 11px;
  opacity: 0.85;
  font-weight: 500;
}

.count-digits {
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.bignum {
  font-size: 38px;
  font-weight: 900;
  font-family: monospace;
  line-height: 1;
  text-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.unit {
  font-size: 13px;
  font-weight: 600;
}

.tile-2x2-footer {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.footer-title-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.event-title {
  font-size: 14px;
  font-weight: 800;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.date-hint {
  font-size: 10px;
  opacity: 0.75;
  flex-shrink: 0;
}

.footer-notes {
  font-size: 10px;
  opacity: 0.85;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ================= 2x4 布局 ================= */
.tile-2x4 {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  height: 100%;
}

.tile-2x4-left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 16px;
  box-sizing: border-box;
  border-right: 1px solid rgba(255, 255, 255, 0.15);
}

.hero-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.date-chip {
  font-size: 10px;
  opacity: 0.8;
}

.hero-content {
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 8px 0;
}

.hero-digits-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.hero-prefix {
  font-size: 12px;
  opacity: 0.85;
}

.hero-digits {
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.hero-bignum {
  font-size: 44px;
  font-weight: 900;
  font-family: monospace;
  line-height: 1;
}

.hero-unit {
  font-size: 14px;
  font-weight: 600;
}

.hero-footer {
  display: flex;
  flex-direction: column;
}

.hero-title {
  font-size: 16px;
  font-weight: 800;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero-notes {
  font-size: 11px;
  opacity: 0.85;
  margin: 2px 0 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 2x4 右侧列表 */
.tile-2x4-right {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 14px;
  background: rgba(0, 0, 0, 0.12);
  box-sizing: border-box;
}

.right-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.right-title {
  font-size: 11px;
  font-weight: 600;
  opacity: 0.9;
}

.manage-btn {
  display: flex;
  align-items: center;
  gap: 3px;
  background: rgba(255, 255, 255, 0.18);
  border: none;
  color: #ffffff;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10px;
  cursor: pointer;
  transition: all 150ms;
}

.manage-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.manage-btn span:first-child {
  font-size: 12px;
}

.mini-cards-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  justify-content: center;
}

.mini-item-card {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 6px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 150ms;
}

.mini-item-card:hover {
  background: rgba(255, 255, 255, 0.2);
}

.mini-item-card.is-selected {
  background: rgba(255, 255, 255, 0.28);
  border-color: rgba(255, 255, 255, 0.5);
}

.mini-card-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.mini-card-title {
  font-size: 11px;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mini-card-sub {
  font-size: 9px;
  opacity: 0.8;
}

.selected-dot {
  font-size: 14px;
  color: #ffffff;
}
</style>
