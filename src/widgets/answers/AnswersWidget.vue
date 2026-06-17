<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import WidgetPanel from '../../components/itab/WidgetPanel.vue'
import { useWidgetStorage } from '../../composables/useWidgetStorage'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '答案之书'

// 禅意回答列表
const zenAnswers = [
  '顺其自然，莫要强求',
  '答案已在你心中',
  '当下并不是最好的时机，再等等',
  '换个方向，或许豁然开朗',
  '倾听内心的声音，勇敢迈出那一步',
  '结果可能出乎你的意料，但也是种收获',
  '保持耐心，时间会给你最好的答案',
  '不必过分纠结，去行动吧',
  '与过去和解，向未来看',
  '此时不宜轻举妄动',
  '相信你的直觉',
  '寻找盟友，你不需要独自面对',
  '退一步，海阔天空',
  '这件事情需要你付出更多努力',
  '现在是专注自身的最好时刻',
  '保持警惕，注意细节',
  '这会是一个美妙的开始',
  '释怀吧，它已经不重要了',
  '全力以赴，无需保留',
  '静心，答案自现',
  '多听听他人的建议',
  '坚持你最初的选择',
  '现在放手是明智的',
  '前方会有转机',
  '不要被眼前的迷雾所遮蔽',
  '给彼此一些空间和时间',
  '换个角度看，这其实是件好事',
  '专注当下，做好手头的事',
  '有些事，慢就是快',
  '这需要莫大的勇气，但值得',
  '别回头，直面它',
  '适当的妥协并非软弱',
]

// 1x1 尺寸的单字神谕
const singleOracles = [
  { word: '吉', desc: '事事顺遂' },
  { word: '等', desc: '静待时机' },
  { word: '变', desc: '寻求突破' },
  { word: '行', desc: '即刻出发' },
  { word: '止', desc: '暂缓行动' },
  { word: '顺', desc: '随遇而安' },
  { word: '专', desc: '心无旁骛' },
  { word: '和', desc: '以和为贵' },
  { word: '舍', desc: '有舍有得' },
  { word: '诚', desc: '真诚面对' },
]

// 状态管理
const showDetailPanel = ref(false)
const questionText = ref('')
const currentAnswer = ref('')
const currentOracle = ref(singleOracles[0]!)
const isFlipped = ref(false)
const history = useWidgetStorage<{ question: string; answer: string; time: string }[]>(
  'itab:answers-history',
  [],
  {
    widgetId: props.widgetId,
    debounce: 300,
  }
)

// 预设问题启发
const presetQuestions = [
  '我该坚持现在的选择吗？',
  '今天适合去表白或谈合作吗？',
  '我心中的那个愿望能实现吗？',
  '当下的困惑能迎刃而解吗？',
]

// 随机初始化
onMounted(() => {
  currentOracle.value = singleOracles[Math.floor(Math.random() * singleOracles.length)]!
})

// 提问并翻牌
function askQuestion() {
  const trimmed = questionText.value.trim()
  if (!trimmed) return
  const randomIdx = Math.floor(Math.random() * zenAnswers.length)
  currentAnswer.value = zenAnswers[randomIdx]!
  isFlipped.value = true

  // 写入历史记录
  const timeStr = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  history.value.unshift({
    question: trimmed,
    answer: currentAnswer.value,
    time: timeStr
  })
  if (history.value.length > 30) history.value.pop()
}

// 1x1 翻转
function flip1x1() {
  currentOracle.value = singleOracles[Math.floor(Math.random() * singleOracles.length)]!
  isFlipped.value = !isFlipped.value
}

// 重置卡片
function resetCard() {
  isFlipped.value = false
  questionText.value = ''
}

// 预设点击
function selectPreset(q: string) {
  questionText.value = q
}

// 清空历史
function clearHistory() {
  history.value = []
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @dblclick="showDetailPanel = true">
    <article
      class="answers-widget"
      :class="`answers-widget-${layoutSize}`"
    >
      <WidgetLayout :layout-size="layoutSize">
        <template #1x1>
          <div class="answers-icon-tile" aria-label="答案之书">
            <span class="material-symbols-outlined answers-icon">menu_book</span>
          </div>
        </template>

        <template #1x2>
          <div class="answers-icon-tile answers-icon-tile-horizontal" aria-label="答案之书">
            <span class="material-symbols-outlined answers-icon">menu_book</span>
          </div>
        </template>

        <template #2x1>
          <div class="answers-icon-tile answers-icon-tile-vertical" aria-label="答案之书">
            <span class="material-symbols-outlined answers-icon">menu_book</span>
          </div>
        </template>

        <template #2x2>
          <div class="answers-icon-tile answers-icon-tile-large" aria-label="答案之书">
            <span class="material-symbols-outlined answers-icon">menu_book</span>
          </div>
        </template>

        <template #2x4>
          <div class="answers-icon-tile answers-icon-tile-wide" aria-label="答案之书">
            <span class="material-symbols-outlined answers-icon">menu_book</span>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- Interactive Answers Modal Panel -->
    <WidgetPanel
      v-model:show="showDetailPanel"
      title="答案之书"
      type="vertical"
    >
      <div class="answers-modal-content">
        <div class="answers-widget answers-widget-2x2" :class="{ 'is-card-flipped': isFlipped }">
          <div class="card-inner">
            <!-- ==================== FRONT SIDE ==================== -->
            <div class="card-face card-front">
              <div class="tile-2x2">
                <div class="tile-header">
                  <span class="material-symbols-outlined header-icon">menu_book</span>
                  <span class="header-title">解答之书</span>
                </div>
                <div class="input-container">
                  <input
                    type="text"
                    v-model="questionText"
                    placeholder="输入心中的困惑..."
                    class="standard-input"
                    @keydown.enter="askQuestion"
                  />
                </div>
                <div class="presets-row">
                  <span
                    v-for="q in presetQuestions"
                    :key="q"
                    class="preset-chip"
                    @click.stop="selectPreset(q)"
                  >
                    {{ q }}
                  </span>
                </div>
                <button class="action-btn-primary" @click.stop="askQuestion">
                  <span class="material-symbols-outlined">flare</span>
                  <span>翻开解答</span>
                </button>
              </div>
            </div>

            <!-- ==================== BACK SIDE ==================== -->
            <div class="card-face card-back">
              <div class="tile-2x2-back">
                <div class="question-quote">“{{ questionText.trim() || '默默的思索' }}”</div>
                <div class="answer-container">
                  <span class="material-symbols-outlined answer-spark">auto_awesome</span>
                  <p class="answer-text">{{ currentAnswer }}</p>
                </div>
                <button class="action-btn-secondary" @click.stop="resetCard">
                  <span class="material-symbols-outlined">restart_alt</span>
                  <span>退回</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </WidgetPanel>
  </WidgetShell>
</template>
<style scoped>
.answers-widget {
  perspective: 1000px;
}

.answers-icon-tile {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  position: relative;
  background: transparent;
  color: inherit;
  padding: 0;
}

.answers-icon {
  font-size: 34px !important;
}

.answers-icon-tile-large .answers-icon,
.answers-icon-tile-wide .answers-icon {
  font-size: 42px !important;
}

.answers-modal-content {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px 20px;
  height: 100%;
}

.answers-modal-content .answers-widget {
  width: 300px;
  height: 300px;
  position: relative;
}







.card-inner {
  position: relative;
  width: 100%;
  height: 100%;
  text-align: center;
  transition: transform 0.8s cubic-bezier(0.4, 0, 0.2, 1);
  transform-style: preserve-3d;
  border-radius: inherit;
}

.answers-widget.is-card-flipped .card-inner {
  transform: rotateY(180deg);
}

.card-face {
  position: absolute;
  width: 100%;
  height: 100%;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  border-radius: inherit;
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  overflow: hidden;
}

/* 正面样式：深邃星空质感 */
.card-front {
  background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
  color: #f8fafc;
}

/* 反面样式：禅意流金质感 */
.card-back {
  background: linear-gradient(135deg, #111827 0%, #064e3b 100%);
  color: #f8fafc;
  transform: rotateY(180deg);
}

/* 尺寸适配 */












/* ==================== 1x1 布局 ==================== */
.tile-1x1 {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
}
.mystic-symbol {
  font-size: 32px;
  font-weight: 700;
  color: #a78bfa;
  text-shadow: 0 0 10px rgba(167, 139, 250, 0.5);
  margin-bottom: -4px;
}
.sub-label {
  font-size: 10px;
  color: #94a3b8;
}
.tile-1x1-back {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  background: linear-gradient(135deg, #1e1b4b 0%, #4c1d95 100%);
}
.oracle-word {
  font-size: 28px;
  font-weight: 800;
  color: #fbbf24;
  text-shadow: 0 0 8px rgba(251, 191, 36, 0.6);
}
.oracle-desc {
  font-size: 9px;
  color: #e2e8f0;
}

/* ==================== 1x2 布局 ==================== */
.tile-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 12px;
  gap: 8px;
}
.mini-input {
  flex: 1;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12px;
  color: #f8fafc;
  outline: none;
}
.mini-input:focus {
  border-color: #a78bfa;
}
.mini-ask-btn {
  background: #6d28d9;
  border: none;
  border-radius: 8px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  cursor: pointer;
  transition: background 0.2s;
}
.mini-ask-btn:hover {
  background: #7c3aed;
}
.tile-1x2-back {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 16px;
  background: linear-gradient(90deg, #064e3b 0%, #0f766e 100%);
}
.answer-text-mini {
  font-size: 12px;
  font-weight: 500;
  color: #f0fdf4;
  margin: 0;
  text-align: left;
}
.reset-icon-mini {
  color: #a7f3d0;
  font-size: 18px;
}

/* ==================== 2x1 布局 ==================== */
.tile-2x1 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 12px;
}
.glowing-icon {
  font-size: 24px;
  color: #a78bfa;
}
.v-textarea {
  flex: 1;
  width: 100%;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 6px;
  font-size: 11px;
  color: #cbd5e1;
  resize: none;
  outline: none;
  margin: 8px 0;
}
.v-textarea:focus {
  border-color: #a78bfa;
}
.action-btn-primary {
  width: 100%;
  background: linear-gradient(90deg, #6d28d9 0%, #4c1d95 100%);
  border: none;
  border-radius: 8px;
  padding: 6px 0;
  color: white;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  box-shadow: 0 4px 12px rgba(109, 40, 217, 0.3);
  transition: all 0.2s;
}
.action-btn-primary:hover {
  opacity: 0.95;
  transform: translateY(-1px);
}
.tile-2x1-back {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 12px;
}
.back-deco {
  font-size: 22px;
  color: #10b981;
}
.answer-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.answer-text {
  font-size: 13px;
  font-weight: 500;
  line-height: 1.5;
  color: #e6f4ea;
}
.action-btn-secondary {
  width: 100%;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  padding: 6px 0;
  color: #e2e8f0;
  font-size: 11px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
.action-btn-secondary:hover {
  background: rgba(255, 255, 255, 0.18);
}

/* ==================== 2x2 布局 ==================== */
.tile-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 16px;
}
.tile-header {
  display: flex;
  align-items: center;
  gap: 6px;
}
.header-title {
  font-size: 13px;
  font-weight: 600;
  color: #cbd5e1;
}
.input-container {
  margin: 10px 0;
}
.standard-input {
  width: 100%;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 8px 12px;
  font-size: 12px;
  color: #f8fafc;
  outline: none;
  transition: all 0.2s;
}
.standard-input:focus {
  border-color: #a78bfa;
  background: rgba(255, 255, 255, 0.08);
}
.presets-row {
  display: flex;
  gap: 6px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.preset-chip {
  font-size: 10px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  padding: 4px 8px;
  color: #94a3b8;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}
.preset-chip:hover {
  background: rgba(167, 139, 250, 0.1);
  border-color: rgba(167, 139, 250, 0.25);
  color: #a78bfa;
}
.tile-2x2-back {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 16px;
}
.question-quote {
  font-size: 11px;
  color: #86efac;
  font-style: italic;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.answer-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.answer-spark {
  color: #fcd34d;
  font-size: 20px;
  animation: pulse 2s infinite;
}

/* ==================== 2x4 布局 ==================== */
.tile-2x4,
.tile-2x4-back {
  display: grid;
  grid-template-columns: 1fr 1fr;
  height: 100%;
  padding: 16px;
  gap: 16px;
  text-align: left;
}
.panel-left {
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding-right: 16px;
  height: 100%;
}
.panel-title {
  font-size: 14px;
  font-weight: 600;
  color: #f8fafc;
  margin-bottom: 8px;
}
.input-wrapper {
  margin-bottom: 8px;
}
.history-section {
  margin-top: auto;
}
.history-header {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #64748b;
  margin-bottom: 6px;
}
.clear-btn {
  cursor: pointer;
}
.clear-btn:hover {
  color: #f43f5e;
}
.history-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 100px;
  overflow-y: auto;
}
.history-empty {
  font-size: 11px;
  color: #475569;
  font-style: italic;
}
.history-item {
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.03);
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 11px;
}
.hist-time {
  font-size: 9px;
  color: #475569;
}
.hist-q {
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.hist-a {
  color: #86efac;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.panel-right {
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}
.center-seal {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.02);
  border: 1px dashed rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  padding: 20px;
  width: 100%;
  height: 100%;
}
.master-seal-icon {
  font-size: 36px;
  color: #a78bfa;
  margin-bottom: 10px;
  animation: float 3s ease-in-out infinite;
}
.seal-desc {
  font-size: 11px;
  color: #64748b;
  text-align: center;
}
.panel-right-back {
  display: flex;
  align-items: center;
  justify-content: center;
}
.zen-reveal {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 12px;
  width: 100%;
}
.zen-icon {
  font-size: 32px;
  color: #34d399;
}
.question-quote-large {
  font-size: 12px;
  color: #a7f3d0;
  max-width: 90%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.answer-text-large {
  font-size: 18px;
  font-weight: 600;
  color: #ffffff;
  text-shadow: 0 0 10px rgba(52, 211, 153, 0.4);
}

/* Label at the bottom */


@keyframes float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-6px);
  }
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.8;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.1);
  }
}
</style>
