<script setup lang="ts">
import { ref, defineAsyncComponent } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useAnswerbookEngine } from './composables/useAnswerbookEngine'

const AnswerbookModal = defineAsyncComponent(() => import('./components/AnswerbookModal.vue'))

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '答案之书'
const showDetail = ref(false)

const engine = useAnswerbookEngine(props.widgetId)
const {
  history,
  isFlipped,
  isShuffling,
  questionText,
  currentAnswer,
  currentOracle,
  presetQuestions,
  askQuestion,
  drawOracle,
  resetCard,
} = engine

function handleTileClick(size: LayoutSize) {
  if (size === '1x1') {
    drawOracle()
  } else if (size === '1x2' || size === '2x1') {
    if (!isFlipped.value) {
      askQuestion()
    } else {
      resetCard()
    }
  }
}
</script>

<template>
  <WidgetShell
    :layout-size="layoutSize"
    :title="title"
    @click="handleTileClick(layoutSize)"
    @dblclick="showDetail = true"
  >
    <article
      class="answerbook-widget"
      :class="[`answerbook-size-${layoutSize}`, { 'is-flipped': isFlipped }]"
    >
      <WidgetLayout :layout-size="layoutSize">
        <!-- ==================== 1x1 极小尺寸：灵犀神谕牌 ==================== -->
        <template #1x1>
          <div class="tile-1x1" :style="{ '--oracle-color': currentOracle.color }">
            <div class="oracle-halo"></div>
            <div class="oracle-tag-pill">{{ currentOracle.tag }}</div>
            <div class="oracle-word-char">{{ currentOracle.word }}</div>
            <div class="oracle-desc-text">{{ currentOracle.pinyin }} · {{ currentOracle.desc.split(' · ')[0] }}</div>
          </div>
        </template>

        <!-- ==================== 1x2 扁长尺寸：极速灵感横幅 ==================== -->
        <template #1x2>
          <div class="tile-1x2">
            <div v-if="!isFlipped" class="tile-1x2-front" @click.stop="askQuestion()">
              <div class="icon-circle-1x2">
                <span class="material-symbols-outlined book-icon-1x2">auto_stories</span>
              </div>
              <div class="text-group-1x2">
                <span class="label-primary-1x2">心有困惑 · 点击解签</span>
                <span class="label-secondary-1x2">翻开解答之书寻找指引</span>
              </div>
              <button
                type="button"
                class="btn-spark-1x2"
                title="立即解惑"
                @click.stop="askQuestion()"
              >
                <span class="material-symbols-outlined">flare</span>
              </button>
            </div>
            <div v-else class="tile-1x2-back" @click.stop="resetCard()">
              <span class="material-symbols-outlined gold-sparkle-1x2">auto_awesome</span>
              <span class="answer-text-1x2" :title="currentAnswer">{{ currentAnswer }}</span>
              <button
                type="button"
                class="btn-refresh-1x2"
                title="重新抽取"
                @click.stop="askQuestion()"
              >
                <span class="material-symbols-outlined">refresh</span>
              </button>
            </div>
          </div>
        </template>

        <!-- ==================== 2x1 窄高尺寸：古风禅意竹简 ==================== -->
        <template #2x1>
          <div class="tile-2x1">
            <div v-if="!isFlipped" class="tile-2x1-front" @click.stop="askQuestion()">
              <div class="seal-icon-wrapper-2x1">
                <span class="material-symbols-outlined">auto_stories</span>
              </div>
              <div class="vertical-title-flow-2x1">
                <span>答</span>
                <span>案</span>
                <span>之</span>
                <span>书</span>
              </div>
              <button
                type="button"
                class="btn-2x1-pill"
                @click.stop="askQuestion()"
              >
                <span>翻开</span>
                <span class="material-symbols-outlined">arrow_downward</span>
              </button>
            </div>
            <div v-else class="tile-2x1-back" @click.stop="resetCard()">
              <span class="material-symbols-outlined spark-2x1">flare</span>
              <div class="answer-vertical-box-2x1">
                <p class="answer-text-2x1">{{ currentAnswer }}</p>
              </div>
              <button
                type="button"
                class="btn-2x1-reset-pill"
                @click.stop="resetCard()"
              >
                <span class="material-symbols-outlined">restart_alt</span>
                <span>再测</span>
              </button>
            </div>
          </div>
        </template>

        <!-- ==================== 2x2 标准网格：3D 翻牌答案之书 ==================== -->
        <template #2x2>
          <div class="tile-2x2-card-3d">
            <div class="card-3d-inner">
              <!-- 正面 -->
              <div class="face-3d front-3d">
                <div class="header-2x2">
                  <div class="brand-left-2x2">
                    <span class="material-symbols-outlined brand-icon-2x2">auto_stories</span>
                    <span class="brand-title-2x2">答案之书</span>
                  </div>
                  <button
                    type="button"
                    class="btn-expand-2x2"
                    title="展开空间"
                    @click.stop="showDetail = true"
                  >
                    <span class="material-symbols-outlined">open_in_full</span>
                  </button>
                </div>

                <div class="body-2x2">
                  <div class="input-container-2x2">
                    <input
                      v-model="questionText"
                      type="text"
                      placeholder="写下困惑，或直接翻开..."
                      class="styled-input-2x2"
                      @click.stop
                      @keydown.enter="askQuestion(questionText)"
                    />
                  </div>
                  <div class="presets-row-2x2">
                    <button
                      v-for="q in presetQuestions.slice(0, 2)"
                      :key="q"
                      type="button"
                      class="preset-chip-2x2"
                      @click.stop="askQuestion(q)"
                    >
                      {{ q }}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  class="btn-submit-2x2"
                  :disabled="isShuffling"
                  @click.stop="askQuestion(questionText)"
                >
                  <span class="material-symbols-outlined" :class="{ 'spin-anim': isShuffling }">auto_awesome</span>
                  <span>翻开解答</span>
                </button>
              </div>

              <!-- 反面 -->
              <div class="face-3d back-3d">
                <div class="back-header-2x2">
                  <span class="quote-pill-2x2">「 {{ questionText.trim() || '心中默念' }} 」</span>
                </div>
                <div class="back-body-2x2">
                  <span class="material-symbols-outlined gold-star-2x2">flare</span>
                  <p class="answer-highlight-2x2">{{ currentAnswer }}</p>
                </div>
                <div class="back-footer-2x2">
                  <button
                    type="button"
                    class="btn-replay-2x2"
                    @click.stop="resetCard"
                  >
                    <span class="material-symbols-outlined">restart_alt</span>
                    <span>再次解惑</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- ==================== 2x4 宽磁贴：全能灵感空间看板 ==================== -->
        <template #2x4>
          <div class="tile-2x4">
            <!-- 左栏：解惑交互 -->
            <div class="col-2x4-left">
              <div class="header-2x4">
                <span class="material-symbols-outlined icon-2x4">auto_stories</span>
                <span class="title-2x4">答案之书 · 禅意解惑</span>
              </div>

              <div class="interaction-2x4">
                <div v-if="!isFlipped" class="box-ask-2x4">
                  <input
                    v-model="questionText"
                    type="text"
                    placeholder="写下困惑，静心寻求答案..."
                    class="styled-input-2x4"
                    @click.stop
                    @keydown.enter="askQuestion(questionText)"
                  />
                  <div class="presets-2x4">
                    <button
                      v-for="q in presetQuestions.slice(0, 3)"
                      :key="q"
                      type="button"
                      class="preset-chip-2x4"
                      @click.stop="askQuestion(q)"
                    >
                      {{ q }}
                    </button>
                  </div>
                  <button
                    type="button"
                    class="btn-submit-2x4"
                    @click.stop="askQuestion(questionText)"
                  >
                    <span class="material-symbols-outlined">auto_awesome</span>
                    <span>翻开解答之书</span>
                  </button>
                </div>

                <div v-else class="box-result-2x4">
                  <div class="result-quote-badge">「 {{ questionText.trim() || '心中所想' }} 」</div>
                  <div class="result-answer-glow">{{ currentAnswer }}</div>
                  <button
                    type="button"
                    class="btn-reset-2x4"
                    @click.stop="resetCard"
                  >
                    <span class="material-symbols-outlined">restart_alt</span>
                    <span>再问一题</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- 右栏：问答足迹 -->
            <div class="col-2x4-right">
              <div class="header-2x4-history">
                <span class="history-label-2x4">问答足迹</span>
                <button
                  type="button"
                  class="btn-link-detail-2x4"
                  @click.stop="showDetail = true"
                >
                  <span>完整空间</span>
                  <span class="material-symbols-outlined">arrow_forward</span>
                </button>
              </div>

              <div class="history-cards-2x4">
                <div v-if="history.length === 0" class="history-empty-2x4">
                  <span class="material-symbols-outlined empty-icon-2x4">menu_book</span>
                  <p>暂无足迹，在左侧翻开你的第一签</p>
                </div>
                <div
                  v-for="item in history.slice(0, 2)"
                  :key="item.id"
                  class="history-card-2x4"
                >
                  <div class="hist-q-2x4">问：{{ item.question }}</div>
                  <div class="hist-a-2x4">答：{{ item.answer }}</div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- 详情空间弹窗 -->
    <AnswerbookModal
      v-if="showDetail"
      v-model:show="showDetail"
      :engine="engine"
    />
  </WidgetShell>
</template>

<style scoped>
/* ==================== 统一外壳与圆角设定 ==================== */
.answerbook-widget {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  user-select: none;
  border-radius: inherit;

  /* 🌌 统一深邃高贵深空蓝紫与墨金渐变底色，完美兼顾所有壁纸和明暗主题 */
  background: linear-gradient(145deg, rgba(24, 20, 52, 0.94) 0%, rgba(13, 17, 34, 0.96) 100%);
  border: 1px solid rgba(168, 85, 247, 0.3);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 10px 28px rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  color: #f8fafc;
}

/* ==================== 1x1 尺寸样式 ==================== */
.tile-1x1 {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 6px;
  box-sizing: border-box;
  position: relative;
  overflow: hidden;
}

.oracle-halo {
  position: absolute;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: var(--oracle-color, #f59e0b);
  filter: blur(18px);
  opacity: 0.25;
  pointer-events: none;
}

.oracle-tag-pill {
  font-size: 9px;
  font-weight: 700;
  color: var(--oracle-color, #f59e0b);
  border: 1px solid var(--oracle-color, #f59e0b);
  border-radius: 999px;
  padding: 0 6px;
  margin-bottom: 2px;
  line-height: 14px;
  letter-spacing: 0.5px;
  z-index: 2;
}

.oracle-word-char {
  font-size: 32px;
  font-weight: 900;
  color: #ffffff;
  text-shadow: 0 0 14px var(--oracle-color, #f59e0b);
  line-height: 1.1;
  font-family: 'Songti SC', 'STSong', 'SimSun', serif, system-ui;
  z-index: 2;
}

.oracle-desc-text {
  font-size: 9px;
  color: rgba(255, 255, 255, 0.7);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 90%;
  text-align: center;
  z-index: 2;
}

/* ==================== 1x2 尺寸样式 ==================== */
.tile-1x2 {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  padding: 0 12px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  cursor: pointer;
}

.tile-1x2-front,
.tile-1x2-back {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 10px;
  height: 100%;
}

.icon-circle-1x2 {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(168, 85, 247, 0.2);
  border: 1px solid rgba(168, 85, 247, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.book-icon-1x2 {
  font-size: 19px;
  color: #c084fc;
}

.text-group-1x2 {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.label-primary-1x2 {
  font-size: 12px;
  font-weight: 700;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.label-secondary-1x2 {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.6);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.btn-spark-1x2 {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  flex-shrink: 0;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(245, 158, 11, 0.4);
}

.btn-spark-1x2 span {
  font-size: 16px;
}

.gold-sparkle-1x2 {
  font-size: 20px;
  color: #fbbf24;
  flex-shrink: 0;
  animation: pulse 2s infinite ease-in-out;
}

.answer-text-1x2 {
  flex: 1;
  font-size: 12px;
  font-weight: 700;
  color: #fef08a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: 0 0 10px rgba(254, 240, 138, 0.3);
}

.btn-refresh-1x2 {
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 150ms ease;
}

.btn-refresh-1x2:hover {
  background: rgba(255, 255, 255, 0.25);
}

.btn-refresh-1x2 span {
  font-size: 15px;
}

/* ==================== 2x1 尺寸样式 ==================== */
.tile-2x1 {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  padding: 12px 8px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  cursor: pointer;
}

.tile-2x1-front,
.tile-2x1-back {
  display: flex;
  flex-direction: column;
  height: 100%;
  align-items: center;
  justify-content: space-between;
  text-align: center;
}

.seal-icon-wrapper-2x1 {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(168, 85, 247, 0.2);
  border: 1px solid rgba(168, 85, 247, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #c084fc;
}

.seal-icon-wrapper-2x1 span {
  font-size: 18px;
}

.vertical-title-flow-2x1 {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 13px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 2px;
  font-family: 'Songti SC', 'STSong', 'SimSun', serif, system-ui;
}

.btn-2x1-pill {
  display: flex;
  align-items: center;
  gap: 2px;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  border: none;
  border-radius: 999px;
  padding: 3px 8px;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(245, 158, 11, 0.35);
}

.btn-2x1-pill span.material-symbols-outlined {
  font-size: 12px;
}

.spark-2x1 {
  font-size: 20px;
  color: #fbbf24;
}

.answer-vertical-box-2x1 {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
}

.answer-text-2x1 {
  font-size: 12px;
  font-weight: 700;
  color: #fef08a;
  margin: 0;
  line-height: 1.4;
  word-break: break-all;
  text-shadow: 0 0 10px rgba(254, 240, 138, 0.3);
}

.btn-2x1-reset-pill {
  display: flex;
  align-items: center;
  gap: 3px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 999px;
  color: #fff;
  font-size: 10px;
  padding: 3px 8px;
  cursor: pointer;
}

.btn-2x1-reset-pill span {
  font-size: 12px;
}

/* ==================== 2x2 3D 翻牌样式 ==================== */
.tile-2x2-card-3d {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  perspective: 1000px;
}

.card-3d-inner {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  transform-style: preserve-3d;
}

.answerbook-widget.is-flipped .card-3d-inner {
  transform: rotateY(180deg);
}

.face-3d {
  position: absolute;
  inset: 0;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  padding: 14px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-radius: inherit;
}

.front-3d {
  background: transparent;
}

.back-3d {
  background: linear-gradient(145deg, rgba(6, 40, 32, 0.96) 0%, rgba(13, 20, 28, 0.98) 100%);
  transform: rotateY(180deg);
}

.header-2x2 {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.brand-left-2x2 {
  display: flex;
  align-items: center;
  gap: 6px;
}

.brand-icon-2x2 {
  font-size: 18px;
  color: #c084fc;
}

.brand-title-2x2 {
  font-size: 13px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 0.5px;
}

.btn-expand-2x2 {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 2px;
  transition: color 150ms;
}

.btn-expand-2x2:hover {
  color: #ffffff;
}

.btn-expand-2x2 span {
  font-size: 15px;
}

.body-2x2 {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.styled-input-2x2 {
  width: 100%;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 11px;
  color: #ffffff;
  outline: none;
  box-sizing: border-box;
  transition: all 180ms ease;
}

.styled-input-2x2:focus {
  background: rgba(255, 255, 255, 0.12);
  border-color: #a855f7;
  box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.25);
}

.styled-input-2x2::placeholder {
  color: rgba(255, 255, 255, 0.45);
}

.presets-row-2x2 {
  display: flex;
  gap: 4px;
}

.preset-chip-2x2 {
  flex: 1;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 3px 4px;
  font-size: 9.5px;
  color: rgba(255, 255, 255, 0.7);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  transition: all 150ms ease;
  text-align: center;
}

.preset-chip-2x2:hover {
  background: rgba(168, 85, 247, 0.2);
  color: #ffffff;
  border-color: rgba(168, 85, 247, 0.4);
}

.btn-submit-2x2 {
  width: 100%;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  border: none;
  border-radius: 8px;
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  padding: 7px 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(245, 158, 11, 0.35);
  transition: all 180ms ease;
}

.btn-submit-2x2:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(245, 158, 11, 0.5);
}

.btn-submit-2x2 span {
  font-size: 15px;
}

.back-header-2x2 {
  text-align: center;
}

.quote-pill-2x2 {
  font-size: 10px;
  color: #a7f3d0;
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 999px;
  padding: 2px 8px;
  display: inline-block;
  max-width: 90%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.back-body-2x2 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-align: center;
  padding: 6px 0;
}

.gold-star-2x2 {
  font-size: 22px;
  color: #fbbf24;
  text-shadow: 0 0 12px rgba(251, 191, 36, 0.6);
  animation: pulse 2s infinite ease-in-out;
}

.answer-highlight-2x2 {
  font-size: 15px;
  font-weight: 800;
  color: #fef08a;
  margin: 0;
  line-height: 1.35;
  letter-spacing: 0.5px;
  text-shadow: 0 0 16px rgba(254, 240, 138, 0.4);
}

.back-footer-2x2 {
  display: flex;
  justify-content: center;
}

.btn-replay-2x2 {
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  color: #ffffff;
  font-size: 11px;
  padding: 5px 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: all 150ms ease;
}

.btn-replay-2x2:hover {
  background: rgba(255, 255, 255, 0.22);
}

.btn-replay-2x2 span {
  font-size: 14px;
}

/* ==================== 2x4 宽磁贴样式 ==================== */
.tile-2x4 {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  padding: 14px 16px;
  gap: 16px;
  box-sizing: border-box;
}

.col-2x4-left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  padding-right: 14px;
  min-width: 0;
}

.col-2x4-right {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
}

.header-2x4 {
  display: flex;
  align-items: center;
  gap: 6px;
}

.icon-2x4 {
  font-size: 18px;
  color: #c084fc;
}

.title-2x4 {
  font-size: 13px;
  font-weight: 700;
  color: #ffffff;
}

.interaction-2x4 {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  margin: 6px 0;
}

.box-ask-2x4 {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.styled-input-2x4 {
  width: 100%;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 11.5px;
  color: #ffffff;
  outline: none;
  box-sizing: border-box;
}

.styled-input-2x4:focus {
  border-color: #a855f7;
  box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.25);
}

.styled-input-2x4::placeholder {
  color: rgba(255, 255, 255, 0.45);
}

.presets-2x4 {
  display: flex;
  gap: 4px;
  overflow-x: hidden;
}

.preset-chip-2x4 {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  padding: 2px 6px;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.7);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}

.preset-chip-2x4:hover {
  background: rgba(168, 85, 247, 0.2);
  color: #ffffff;
}

.btn-submit-2x4 {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  border: none;
  border-radius: 8px;
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  padding: 6px 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  cursor: pointer;
  box-shadow: 0 3px 10px rgba(245, 158, 11, 0.35);
}

.btn-submit-2x4 span {
  font-size: 15px;
}

.box-result-2x4 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
}

.result-quote-badge {
  font-size: 10.5px;
  color: #a7f3d0;
  font-style: italic;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.result-answer-glow {
  font-size: 16px;
  font-weight: 800;
  color: #fef08a;
  text-shadow: 0 0 16px rgba(254, 240, 138, 0.4);
}

.btn-reset-2x4 {
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  color: #ffffff;
  font-size: 11px;
  padding: 4px 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
}

.btn-reset-2x4 span {
  font-size: 13px;
}

.header-2x4-history {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.history-label-2x4 {
  font-size: 12px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.7);
}

.btn-link-detail-2x4 {
  background: none;
  border: none;
  color: #c084fc;
  font-size: 11px;
  display: flex;
  align-items: center;
  gap: 2px;
  cursor: pointer;
  padding: 0;
}

.btn-link-detail-2x4 span {
  font-size: 13px;
}

.history-cards-2x4 {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  justify-content: center;
}

.history-empty-2x4 {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  color: rgba(255, 255, 255, 0.4);
  font-size: 10.5px;
  text-align: center;
}

.empty-icon-2x4 {
  font-size: 20px;
  color: rgba(255, 255, 255, 0.3);
}

.history-card-2x4 {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  padding: 5px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.hist-q-2x4 {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.6);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hist-a-2x4 {
  font-size: 11px;
  font-weight: 700;
  color: #fef08a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ==================== 动效 ==================== */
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
