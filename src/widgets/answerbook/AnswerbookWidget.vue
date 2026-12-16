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
            <div class="oracle-desc-text">
              {{ currentOracle.pinyin }} · {{ currentOracle.desc.split(' · ')[0] }}
            </div>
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
              <button type="button" class="btn-2x1-pill" @click.stop="askQuestion()">
                <span>翻开</span>
                <span class="material-symbols-outlined">arrow_downward</span>
              </button>
            </div>
            <div v-else class="tile-2x1-back" @click.stop="resetCard()">
              <span class="material-symbols-outlined spark-2x1">flare</span>
              <div class="answer-vertical-box-2x1">
                <p class="answer-text-2x1">{{ currentAnswer }}</p>
              </div>
              <button type="button" class="btn-2x1-reset-pill" @click.stop="resetCard()">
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
                  <span class="material-symbols-outlined" :class="{ 'spin-anim': isShuffling }"
                    >auto_awesome</span
                  >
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
                  <button type="button" class="btn-replay-2x2" @click.stop="resetCard">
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
                  <div class="result-quote-badge">
                    「 {{ questionText.trim() || '心中所想' }} 」
                  </div>
                  <div class="result-answer-glow">{{ currentAnswer }}</div>
                  <button type="button" class="btn-reset-2x4" @click.stop="resetCard">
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
                <button type="button" class="btn-link-detail-2x4" @click.stop="showDetail = true">
                  <span>完整空间</span>
                  <span class="material-symbols-outlined">arrow_forward</span>
                </button>
              </div>

              <div class="history-cards-2x4">
                <div v-if="history.length === 0" class="history-empty-2x4">
                  <span class="material-symbols-outlined empty-icon-2x4">menu_book</span>
                  <p>暂无足迹，在左侧翻开你的第一签</p>
                </div>
                <div v-for="item in history.slice(0, 2)" :key="item.id" class="history-card-2x4">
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
    <AnswerbookModal v-if="showDetail" v-model:show="showDetail" :engine="engine" />
  </WidgetShell>
</template>

<style scoped src="./AnswerbookWidget.css"></style>
