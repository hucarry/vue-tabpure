<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'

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
const questionText = ref('')
const currentAnswer = ref('')
const currentOracle = ref(singleOracles[0]!)
const isFlipped = ref(false)
const history = ref<{ question: string; answer: string; time: string }[]>([])

// 预设问题启发
const presetQuestions = [
  '我该坚持现在的选择吗？',
  '今天适合去表白或谈合作吗？',
  '我心中的那个愿望能实现吗？',
  '当下的困惑能迎刃而解吗？',
]

// 读取/写入历史记录
onMounted(() => {
  const saved = localStorage.getItem('itab:answers-history')
  if (saved) {
    try {
      history.value = JSON.parse(saved)
    } catch (e) {
      // ignore
    }
  }
  // 随机初始化
  currentOracle.value = singleOracles[Math.floor(Math.random() * singleOracles.length)]!
})

watch(
  history,
  (newVal) => {
    localStorage.setItem('itab:answers-history', JSON.stringify(newVal.slice(0, 50)))
  },
  { deep: true },
)

// 提问并翻牌
function askQuestion() {
  const trimmed = questionText.value.trim()
  const q = trimmed || '默念的困惑'

  // 随机取一个不与上次重复的回答
  let randomAns = zenAnswers[Math.floor(Math.random() * zenAnswers.length)]!
  if (randomAns === currentAnswer.value && zenAnswers.length > 1) {
    randomAns = zenAnswers.find((a) => a !== currentAnswer.value) || randomAns
  }

  currentAnswer.value = randomAns
  isFlipped.value = true

  // 添加到历史记录
  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  history.value.unshift({
    question: q,
    answer: randomAns,
    time: timeStr,
  })
}

// 1x1 点击翻转
function flip1x1() {
  isFlipped.value = !isFlipped.value
  if (isFlipped.value) {
    currentOracle.value = singleOracles[Math.floor(Math.random() * singleOracles.length)]!
  }
}

// 重置
function resetCard() {
  isFlipped.value = false
  // 延迟清空输入，防止翻转动画中穿帮
  setTimeout(() => {
    questionText.value = ''
  }, 300)
}

// 解决拖拽冲突的 pointer 监控逻辑
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)
const dragClickThreshold = 6

function handlePointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  pointerStart.value = { x: event.clientX, y: event.clientY }
  hasDragged.value = false
}

function handlePointerMove(event: PointerEvent) {
  if (!pointerStart.value) return
  const dist = Math.hypot(
    event.clientX - pointerStart.value.x,
    event.clientY - pointerStart.value.y,
  )
  if (dist > dragClickThreshold) {
    hasDragged.value = true
  }
}

function handlePointerUp(event: PointerEvent, callback: () => void) {
  if (event.button !== 0) return
  const dragged = hasDragged.value
  pointerStart.value = null
  hasDragged.value = false
  if (!dragged) {
    callback()
  }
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
  <div class="answers-widget-shell" :class="`answers-widget-shell-${layoutSize}`">
    <article
      class="answers-widget"
      :class="[`answers-widget-${layoutSize}`, { 'is-card-flipped': isFlipped }]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
    >
      <div class="card-inner">
        <!-- ==================== FRONT SIDE ==================== -->
        <div class="card-face card-front">
          <!-- 1x1 极小尺寸 (正面) -->
          <div
            v-if="layoutSize === '1x1'"
            class="tile-1x1"
            @pointerup="handlePointerUp($event, flip1x1)"
          >
            <span class="mystic-symbol">?</span>
            <span class="sub-label">启示</span>
          </div>

          <!-- 1x2 扁平尺寸 (正面) -->
          <div v-else-if="layoutSize === '1x2'" class="tile-1x2">
            <input
              type="text"
              v-model="questionText"
              placeholder="写下困惑..."
              class="mini-input"
              @keydown.enter="askQuestion"
            />
            <button class="mini-ask-btn" @pointerup="handlePointerUp($event, askQuestion)">
              <span class="material-symbols-outlined">insights</span>
            </button>
          </div>

          <!-- 2x1 窄高尺寸 (正面) -->
          <div v-else-if="layoutSize === '2x1'" class="tile-2x1">
            <div class="header-icon">
              <span class="material-symbols-outlined glowing-icon">psychology</span>
            </div>
            <textarea
              v-model="questionText"
              placeholder="默想你的困惑并在此输入..."
              class="v-textarea"
            ></textarea>
            <button class="action-btn-primary" @pointerup="handlePointerUp($event, askQuestion)">
              <span>求启示</span>
            </button>
          </div>

          <!-- 2x2 标准网格尺寸 (正面) -->
          <div v-else-if="layoutSize === '2x2'" class="tile-2x2">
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
                v-for="q in presetQuestions.slice(0, 2)"
                :key="q"
                class="preset-chip"
                @pointerup="handlePointerUp($event, () => selectPreset(q))"
              >
                {{ q }}
              </span>
            </div>
            <button class="action-btn-primary" @pointerup="handlePointerUp($event, askQuestion)">
              <span class="material-symbols-outlined">flare</span>
              <span>翻开解答</span>
            </button>
          </div>

          <!-- 2x4 宽屏大尺寸 (正面) -->
          <div v-else-if="layoutSize === '2x4'" class="tile-2x4">
            <!-- 左侧提问与历史 -->
            <div class="panel-left">
              <div class="panel-title">问卜困惑</div>
              <div class="input-wrapper">
                <input
                  type="text"
                  v-model="questionText"
                  placeholder="写下你的疑问，宇宙将给予你指引..."
                  class="standard-input"
                  @keydown.enter="askQuestion"
                />
              </div>
              <div class="presets-row">
                <span
                  v-for="q in presetQuestions"
                  :key="q"
                  class="preset-chip"
                  @pointerup="handlePointerUp($event, () => selectPreset(q))"
                >
                  {{ q }}
                </span>
              </div>

              <!-- 迷你历史记录 -->
              <div class="history-section">
                <div class="history-header">
                  <span>历史轨迹</span>
                  <span class="clear-btn" @pointerup="handlePointerUp($event, clearHistory)"
                    >清除</span
                  >
                </div>
                <div class="history-list">
                  <div v-if="history.length === 0" class="history-empty">暂无问卜记录</div>
                  <div
                    v-else
                    v-for="(item, idx) in history.slice(0, 3)"
                    :key="idx"
                    class="history-item"
                  >
                    <span class="hist-q">问: {{ item.question }}</span>
                    <span class="hist-a">答: {{ item.answer }}</span>
                  </div>
                </div>
              </div>
            </div>
            <!-- 右侧3D卡片展示区 -->
            <div class="panel-right">
              <div class="center-seal" @pointerup="handlePointerUp($event, askQuestion)">
                <div class="seal-glow"></div>
                <span class="material-symbols-outlined master-seal-icon">change_history</span>
                <p class="seal-desc">默念问题，点击或回车翻转</p>
                <button class="action-btn-primary" style="margin-top: 15px">
                  <span>开启禅意解答</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- ==================== BACK SIDE ==================== -->
        <div class="card-face card-back">
          <!-- 1x1 (背面) -->
          <div
            v-if="layoutSize === '1x1'"
            class="tile-1x1-back"
            @pointerup="handlePointerUp($event, flip1x1)"
          >
            <span class="oracle-word">{{ currentOracle.word }}</span>
            <span class="oracle-desc">{{ currentOracle.desc }}</span>
          </div>

          <!-- 1x2 (背面) -->
          <div
            v-else-if="layoutSize === '1x2'"
            class="tile-1x2-back"
            @pointerup="handlePointerUp($event, resetCard)"
          >
            <p class="answer-text-mini">{{ currentAnswer }}</p>
            <span class="material-symbols-outlined reset-icon-mini">refresh</span>
          </div>

          <!-- 2x1 (背面) -->
          <div v-else-if="layoutSize === '2x1'" class="tile-2x1-back">
            <span class="material-symbols-outlined back-deco">spa</span>
            <div class="answer-wrapper">
              <p class="answer-text">{{ currentAnswer }}</p>
            </div>
            <button class="action-btn-secondary" @pointerup="handlePointerUp($event, resetCard)">
              <span>再问一次</span>
            </button>
          </div>

          <!-- 2x2 (背面) -->
          <div v-else-if="layoutSize === '2x2'" class="tile-2x2-back">
            <div class="question-quote">“{{ questionText.trim() || '默默的思索' }}”</div>
            <div class="answer-container">
              <span class="material-symbols-outlined answer-spark">auto_awesome</span>
              <p class="answer-text">{{ currentAnswer }}</p>
            </div>
            <button class="action-btn-secondary" @pointerup="handlePointerUp($event, resetCard)">
              <span class="material-symbols-outlined">restart_alt</span>
              <span>退回</span>
            </button>
          </div>

          <!-- 2x4 (背面) -->
          <div v-else-if="layoutSize === '2x4'" class="tile-2x4-back">
            <div class="panel-left">
              <div class="panel-title">问卜记录</div>
              <div class="history-section" style="margin-top: 0; flex: 1">
                <div class="history-header">
                  <span>问卜长卷</span>
                  <span class="clear-btn" @pointerup="handlePointerUp($event, clearHistory)"
                    >清除</span
                  >
                </div>
                <div class="history-list" style="max-height: 180px">
                  <div v-if="history.length === 0" class="history-empty">暂无问卜记录</div>
                  <div
                    v-else
                    v-for="(item, idx) in history.slice(0, 4)"
                    :key="idx"
                    class="history-item"
                  >
                    <span class="hist-time">{{ item.time }}</span>
                    <span class="hist-q">问: {{ item.question }}</span>
                    <span class="hist-a">答: {{ item.answer }}</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="panel-right-back">
              <div class="zen-reveal">
                <span class="material-symbols-outlined zen-icon">nights_stay</span>
                <div class="question-quote-large">问: {{ questionText.trim() || '心中困惑' }}</div>
                <p class="answer-text-large">{{ currentAnswer }}</p>
                <button
                  class="action-btn-secondary"
                  @pointerup="handlePointerUp($event, resetCard)"
                >
                  <span class="material-symbols-outlined">refresh</span>
                  <span>继续探寻</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>

    <span class="answers-widget-label">{{ title }}</span>
  </div>
</template>

<style scoped>
.answers-widget-shell {
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
}

.answers-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  perspective: 1000px;
  user-select: none;
  cursor: pointer;
  border-radius: var(--widget-radius-2x2, 32px);
}

.answers-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.answers-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.answers-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.answers-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.answers-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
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
.answers-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}
.answers-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}
.answers-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}
.answers-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}
.answers-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.answers-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.answers-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.answers-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.answers-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.answers-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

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
.answers-widget-label {
  position: absolute;
  top: calc(100% + 0px);
  left: var(--label-center-x);
  display: flex;
  max-width: calc(100% + 32px);
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.72);
  font-size: 11.2px;
  font-weight: 700;
  line-height: 17.6px;
  text-overflow: ellipsis;
  transform: translateX(-50%);
  white-space: nowrap;
}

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
