<script setup lang="ts">
import { ref, computed } from 'vue'
import WidgetPanel from '../../../components/itab/WidgetPanel.vue'
import type { useAnswerbookEngine } from '../composables/useAnswerbookEngine'
import type { AnswerCategory } from '../types'
import { builtinAnswers } from '../data/answers'

const props = defineProps<{
  show: boolean
  engine: ReturnType<typeof useAnswerbookEngine>
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
}>()

const activeTab = ref<'reading' | 'history' | 'custom'>('reading')
const showOnlyFavorites = ref(false)
const newCustomText = ref('')
const newCustomCategory = ref('classic')

const {
  history,
  customAnswers,
  isFlipped,
  isShuffling,
  questionText,
  currentAnswer,
  activeCategory,
  presetQuestions,
  askQuestion,
  resetCard,
  toggleFavorite,
  removeHistoryItem,
  clearHistory,
  addCustomAnswer,
  removeCustomAnswer,
} = props.engine

const displayedHistory = computed(() => {
  if (showOnlyFavorites.value) {
    return history.value.filter((item) => item.isFavorite)
  }
  return history.value
})

const categories: { label: string; value: AnswerCategory }[] = [
  { label: '全部灵感', value: 'all' },
  { label: '禅意哲理', value: 'zen' },
  { label: '治愈温暖', value: 'healing' },
  { label: '理性建议', value: 'rational' },
  { label: '幽默轻松', value: 'humorous' },
]

function handleAddCustom() {
  if (!newCustomText.value.trim()) return
  addCustomAnswer(newCustomText.value, newCustomCategory.value)
  newCustomText.value = ''
}

function formatTime(timestamp: number) {
  const date = new Date(timestamp)
  return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}
</script>

<template>
  <WidgetPanel
    :show="props.show"
    title="答案之书 · 禅意解惑与灵感空间"
    type="horizontal"
    @update:show="emit('update:show', $event)"
  >
    <div class="answerbook-modal-root">
      <!-- 顶部导航切换 -->
      <nav class="modal-tabs-header">
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'reading' }"
          @click="activeTab = 'reading'"
        >
          <span class="material-symbols-outlined tab-icon">auto_stories</span>
          <span>沉浸解惑</span>
        </button>
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'history' }"
          @click="activeTab = 'history'"
        >
          <span class="material-symbols-outlined tab-icon">history_edu</span>
          <span>问答足迹 ({{ history.length }})</span>
        </button>
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'custom' }"
          @click="activeTab = 'custom'"
        >
          <span class="material-symbols-outlined tab-icon">edit_note</span>
          <span>自定义词库 ({{ customAnswers.length }})</span>
        </button>
      </nav>

      <!-- TAB 1: 沉浸解惑 -->
      <div v-if="activeTab === 'reading'" class="tab-pane pane-reading">
        <div class="reading-container">
          <!-- 3D 翻牌大卡片 -->
          <div class="immersive-card-wrapper" :class="{ 'is-flipped': isFlipped }">
            <div class="immersive-card-inner">
              <!-- 正面：提问与准备 -->
              <div class="card-face face-front">
                <div class="front-content">
                  <div class="symbol-aura">
                    <span class="material-symbols-outlined book-emblem">menu_book</span>
                  </div>
                  <h2 class="book-title">心中默念你的困惑</h2>
                  <p class="book-subtitle">放空杂念，在下方输入或选择灵感，随后翻开指引</p>

                  <div class="input-glow-wrapper">
                    <input
                      v-model="questionText"
                      type="text"
                      placeholder="写下你心中的问题..."
                      class="large-question-input"
                      @keydown.enter="askQuestion(questionText, activeCategory)"
                    />
                    <button
                      type="button"
                      class="flip-action-btn"
                      :disabled="isShuffling"
                      @click="askQuestion(questionText, activeCategory)"
                    >
                      <span class="material-symbols-outlined" :class="{ 'spin-anim': isShuffling }">auto_awesome</span>
                      <span>翻开答案</span>
                    </button>
                  </div>

                  <!-- 分类筛选器 -->
                  <div class="category-pills">
                    <button
                      v-for="cat in categories"
                      :key="cat.value"
                      type="button"
                      class="cat-pill"
                      :class="{ active: activeCategory === cat.value }"
                      @click="activeCategory = cat.value"
                    >
                      {{ cat.label }}
                    </button>
                  </div>

                  <!-- 预设灵感气泡 -->
                  <div class="presets-flow">
                    <span class="preset-label">灵感探索：</span>
                    <button
                      v-for="preset in presetQuestions.slice(0, 4)"
                      :key="preset"
                      type="button"
                      class="preset-bubble"
                      @click="askQuestion(preset, activeCategory)"
                    >
                      {{ preset }}
                    </button>
                  </div>
                </div>
              </div>

              <!-- 反面：金箔光芒答案 -->
              <div class="card-face face-back">
                <div class="back-content">
                  <div class="back-header">
                    <span class="question-quote-chip">「 {{ questionText || '心中的默念' }} 」</span>
                  </div>

                  <div class="oracle-revelation-box">
                    <span class="material-symbols-outlined gold-sparkle">flare</span>
                    <h1 class="revelation-text">{{ currentAnswer }}</h1>
                  </div>

                  <div class="back-footer-actions">
                    <button
                      type="button"
                      class="btn-back-action"
                      @click="resetCard"
                    >
                      <span class="material-symbols-outlined">restart_alt</span>
                      <span>再问一次</span>
                    </button>
                    <button
                      type="button"
                      class="btn-back-action btn-fav"
                      @click="toggleFavorite(history[0]?.id || '')"
                    >
                      <span class="material-symbols-outlined">{{ history[0]?.isFavorite ? 'favorite' : 'favorite_border' }}</span>
                      <span>{{ history[0]?.isFavorite ? '已收藏' : '收藏此签' }}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 2: 历史足迹 -->
      <div v-else-if="activeTab === 'history'" class="tab-pane pane-history">
        <div class="history-controls">
          <div class="filter-group">
            <button
              type="button"
              class="filter-chip"
              :class="{ active: !showOnlyFavorites }"
              @click="showOnlyFavorites = false"
            >
              全部记录 ({{ history.length }})
            </button>
            <button
              type="button"
              class="filter-chip"
              :class="{ active: showOnlyFavorites }"
              @click="showOnlyFavorites = true"
            >
              <span class="material-symbols-outlined chip-icon">favorite</span>
              仅看收藏 ({{ history.filter(h => h.isFavorite).length }})
            </button>
          </div>
          <button
            v-if="history.length > 0"
            type="button"
            class="clear-all-btn"
            @click="clearHistory"
          >
            <span class="material-symbols-outlined">delete_sweep</span>
            <span>清空记录</span>
          </button>
        </div>

        <div v-if="displayedHistory.length === 0" class="empty-state">
          <span class="material-symbols-outlined empty-icon">auto_stories</span>
          <p>暂无问答记录，去翻开属于你的答案吧~</p>
        </div>

        <div v-else class="history-cards-grid">
          <div
            v-for="item in displayedHistory"
            :key="item.id"
            class="history-card-item"
          >
            <div class="card-item-header">
              <span class="time-stamp">{{ formatTime(item.timestamp) }}</span>
              <div class="item-actions">
                <button
                  type="button"
                  class="fav-toggle-btn"
                  :class="{ 'is-fav': item.isFavorite }"
                  @click="toggleFavorite(item.id)"
                  :title="item.isFavorite ? '取消收藏' : '加入收藏'"
                >
                  <span class="material-symbols-outlined">{{ item.isFavorite ? 'favorite' : 'favorite_border' }}</span>
                </button>
                <button
                  type="button"
                  class="del-item-btn"
                  @click="removeHistoryItem(item.id)"
                  title="删除该条"
                >
                  <span class="material-symbols-outlined">close</span>
                </button>
              </div>
            </div>
            <div class="card-question-box">
              <span class="q-tag">问</span>
              <p class="q-text">{{ item.question }}</p>
            </div>
            <div class="card-answer-box">
              <span class="a-tag">答</span>
              <p class="a-text">{{ item.answer }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 3: 自定义词库 -->
      <div v-else-if="activeTab === 'custom'" class="tab-pane pane-custom">
        <div class="custom-creator-card">
          <h3 class="creator-title">添加自定义专属答案</h3>
          <p class="creator-desc">将你喜欢的人生格言、幽默金句或座右铭注入答案之书</p>
          <div class="creator-form-row">
            <input
              v-model="newCustomText"
              type="text"
              placeholder="输入答案语句，例如：‘去热爱生活中的每一件小事’"
              class="custom-text-input"
              @keydown.enter="handleAddCustom"
            />
            <select v-model="newCustomCategory" class="custom-category-select">
              <option value="classic">经典原版</option>
              <option value="zen">禅意哲理</option>
              <option value="healing">治愈温暖</option>
              <option value="rational">理性建议</option>
              <option value="humorous">幽默风趣</option>
            </select>
            <button
              type="button"
              class="add-custom-btn"
              :disabled="!newCustomText.trim()"
              @click="handleAddCustom"
            >
              <span class="material-symbols-outlined">add</span>
              <span>添加</span>
            </button>
          </div>
        </div>

        <div class="custom-list-section">
          <div class="custom-list-header">
            <span class="list-title">已添加的自定义答案 ({{ customAnswers.length }})</span>
            <span class="builtin-count-hint">系统内置答案：{{ builtinAnswers.length }} 条</span>
          </div>

          <div v-if="customAnswers.length === 0" class="empty-custom">
            <p>还没有添加自定义语句，输入上方内容即可扩展词库。</p>
          </div>

          <div v-else class="custom-tags-grid">
            <div
              v-for="item in customAnswers"
              :key="item.id"
              class="custom-tag-item"
            >
              <span class="custom-category-badge">{{ item.category }}</span>
              <span class="custom-tag-text">{{ item.text }}</span>
              <button
                type="button"
                class="remove-custom-btn"
                @click="removeCustomAnswer(item.id)"
                title="删除"
              >
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </WidgetPanel>
</template>

<style scoped>
.answerbook-modal-root {
  display: flex;
  flex-direction: column;
  height: 100%;
  box-sizing: border-box;
}

/* 顶部 Tab 导航 */
.modal-tabs-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background: rgba(0, 0, 0, 0.03);
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 999px;
  color: #64748b;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 180ms ease;
}

.tab-btn:hover {
  color: #1e293b;
  background: rgba(0, 0, 0, 0.04);
}

.tab-btn.active {
  color: #4f46e5;
  background: rgba(79, 70, 229, 0.1);
  border-color: rgba(79, 70, 229, 0.2);
  font-weight: 600;
}

.tab-icon {
  font-size: 18px;
}

/* 面板主体区域 */
.tab-pane {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  min-height: 0;
}

/* ================== TAB 1: 沉浸解惑 ================== */
.reading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 400px;
  perspective: 1200px;
}

.immersive-card-wrapper {
  width: min(600px, 94%);
  min-height: 380px;
}

.immersive-card-inner {
  position: relative;
  width: 100%;
  min-height: 380px;
  transition: transform 0.7s cubic-bezier(0.4, 0, 0.2, 1);
  transform-style: preserve-3d;
}

.immersive-card-wrapper.is-flipped .immersive-card-inner {
  transform: rotateY(180deg);
}

.card-face {
  position: absolute;
  inset: 0;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  border-radius: 20px;
  padding: 32px 28px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.12);
}

/* 正面：深邃星空紫渐变 */
.face-front {
  background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.15);
}

.front-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  width: 100%;
}

.symbol-aura {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
  box-shadow: 0 0 24px rgba(129, 140, 248, 0.4);
}

.book-emblem {
  font-size: 32px;
  color: #c7d2fe;
}

.book-title {
  font-size: 20px;
  font-weight: 700;
  margin: 0 0 6px;
  letter-spacing: 0.5px;
}

.book-subtitle {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  margin: 0 0 20px;
}

.input-glow-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  max-width: 480px;
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  padding: 4px 6px;
  box-sizing: border-box;
  margin-bottom: 16px;
}

.large-question-input {
  flex: 1;
  background: transparent;
  border: none;
  color: #fff;
  font-size: 14px;
  padding: 8px 12px;
  outline: none;
}

.large-question-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.flip-action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  border: none;
  border-radius: 8px;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  padding: 8px 16px;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.35);
  transition: all 180ms ease;
  white-space: nowrap;
}

.flip-action-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(245, 158, 11, 0.5);
}

.category-pills {
  display: flex;
  gap: 6px;
  margin-bottom: 16px;
  flex-wrap: wrap;
  justify-content: center;
}

.cat-pill {
  padding: 4px 12px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 11px;
  cursor: pointer;
  transition: all 150ms ease;
}

.cat-pill.active {
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
  border-color: rgba(255, 255, 255, 0.4);
  font-weight: 600;
}

.presets-flow {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: center;
}

.preset-label {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
}

.preset-bubble {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: #c7d2fe;
  font-size: 11px;
  padding: 3px 8px;
  cursor: pointer;
  transition: all 150ms ease;
}

.preset-bubble:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
}

/* 反面：金色流光禅意面 */
.face-back {
  background: linear-gradient(135deg, #18181b 0%, #064e3b 50%, #065f46 100%);
  color: #ffffff;
  border: 1px solid rgba(16, 185, 129, 0.3);
  transform: rotateY(180deg);
}

.back-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  width: 100%;
  height: 100%;
  justify-content: space-between;
}

.question-quote-chip {
  display: inline-block;
  padding: 4px 14px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 999px;
  font-size: 12px;
  color: #a7f3d0;
  border: 1px solid rgba(16, 185, 129, 0.2);
}

.oracle-revelation-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 24px 0;
}

.gold-sparkle {
  font-size: 36px;
  color: #fbbf24;
  text-shadow: 0 0 16px rgba(251, 191, 36, 0.6);
  animation: pulse 2s infinite ease-in-out;
}

.revelation-text {
  font-size: 26px;
  font-weight: 700;
  color: #fef08a;
  text-shadow: 0 0 20px rgba(254, 240, 138, 0.4);
  margin: 0;
  line-height: 1.4;
  letter-spacing: 1px;
}

.back-footer-actions {
  display: flex;
  gap: 12px;
}

.btn-back-action {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  color: #fff;
  padding: 8px 16px;
  font-size: 12px;
  cursor: pointer;
  transition: all 180ms ease;
}

.btn-back-action:hover {
  background: rgba(255, 255, 255, 0.2);
}

.btn-fav {
  color: #f43f5e;
  border-color: rgba(244, 63, 94, 0.4);
  background: rgba(244, 63, 94, 0.15);
}

.btn-fav:hover {
  background: rgba(244, 63, 94, 0.3);
}

/* ================== TAB 2: 问答足迹 ================== */
.history-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.filter-group {
  display: flex;
  gap: 8px;
}

.filter-chip {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 12px;
  background: rgba(0, 0, 0, 0.04);
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 999px;
  font-size: 12px;
  color: #475569;
  cursor: pointer;
  transition: all 150ms ease;
}

.filter-chip.active {
  background: #4f46e5;
  border-color: #4f46e5;
  color: #fff;
}

.chip-icon {
  font-size: 14px;
}

.clear-all-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  background: transparent;
  border: none;
  color: #ef4444;
  font-size: 12px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
}

.clear-all-btn:hover {
  background: rgba(239, 68, 68, 0.1);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  color: #94a3b8;
  gap: 8px;
}

.empty-icon {
  font-size: 40px;
  color: #cbd5e1;
}

.history-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
}

.history-card-item {
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 12px;
  padding: 12px 14px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.card-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.time-stamp {
  font-size: 11px;
  color: #94a3b8;
}

.item-actions {
  display: flex;
  gap: 4px;
}

.fav-toggle-btn,
.del-item-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 2px;
  color: #94a3b8;
  display: flex;
  align-items: center;
  border-radius: 4px;
  transition: all 150ms ease;
}

.fav-toggle-btn:hover {
  color: #f43f5e;
}

.fav-toggle-btn.is-fav {
  color: #f43f5e;
}

.del-item-btn:hover {
  color: #ef4444;
  background: rgba(239, 68, 68, 0.1);
}

.fav-toggle-btn span,
.del-item-btn span {
  font-size: 16px;
}

.card-question-box,
.card-answer-box {
  display: flex;
  gap: 8px;
  align-items: flex-start;
}

.q-tag {
  background: #e0e7ff;
  color: #4338ca;
  font-size: 10px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 4px;
  flex-shrink: 0;
  margin-top: 1px;
}

.a-tag {
  background: #fef3c7;
  color: #b45309;
  font-size: 10px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 4px;
  flex-shrink: 0;
  margin-top: 1px;
}

.q-text {
  font-size: 12px;
  color: #334155;
  margin: 0;
  line-height: 1.4;
  word-break: break-all;
}

.a-text {
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
  margin: 0;
  line-height: 1.4;
  word-break: break-all;
}

/* ================== TAB 3: 自定义词库 ================== */
.custom-creator-card {
  background: #f8fafc;
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 14px;
  padding: 16px 20px;
  margin-bottom: 24px;
}

.creator-title {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 4px;
}

.creator-desc {
  font-size: 12px;
  color: #64748b;
  margin: 0 0 12px;
}

.creator-form-row {
  display: flex;
  gap: 8px;
}

.custom-text-input {
  flex: 1;
  background: #fff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 13px;
  outline: none;
}

.custom-text-input:focus {
  border-color: #4f46e5;
  box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.15);
}

.custom-category-select {
  background: #fff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 0 12px;
  font-size: 12px;
  color: #334155;
  outline: none;
}

.add-custom-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  background: #4f46e5;
  border: none;
  border-radius: 8px;
  color: #fff;
  padding: 0 16px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background 150ms ease;
}

.add-custom-btn:hover:not(:disabled) {
  background: #4338ca;
}

.add-custom-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.custom-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.list-title {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
}

.builtin-count-hint {
  font-size: 12px;
  color: #94a3b8;
}

.custom-tags-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.custom-tag-item {
  display: flex;
  align-items: center;
  gap: 6px;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 8px;
  padding: 6px 10px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
}

.custom-category-badge {
  font-size: 10px;
  background: #f1f5f9;
  color: #64748b;
  padding: 2px 6px;
  border-radius: 4px;
}

.custom-tag-text {
  font-size: 12px;
  color: #1e293b;
  font-weight: 500;
}

.remove-custom-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  color: #94a3b8;
  display: flex;
  align-items: center;
}

.remove-custom-btn:hover {
  color: #ef4444;
}

.remove-custom-btn span {
  font-size: 14px;
}

.empty-custom {
  color: #94a3b8;
  font-size: 12px;
  padding: 20px 0;
  text-align: center;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
    opacity: 0.85;
  }
  50% {
    transform: scale(1.15);
    opacity: 1;
  }
}

.spin-anim {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  100% {
    transform: rotate(360deg);
  }
}
</style>
