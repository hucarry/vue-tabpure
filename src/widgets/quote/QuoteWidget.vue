<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useDialogFocus } from '../../components/itab/useDialogFocus'
import { useWidgetStorage } from '../../composables/useWidgetStorage'
import { useWidgetContext } from '../../composables/useWidgetRuntime'
import { fetchWithRetry } from '../../utils/fetchWithRetry'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '每日一言'

interface QuoteData {
  hitokoto: string
  from: string
  from_who: string | null
  creator?: string
}

interface QuoteCacheState {
  dateKey: string
  quote: QuoteData
}

const defaultQuotes: QuoteData[] = [
  {
    hitokoto:
      '真正痛苦的时候，道理很苍白，需要立即把道理转化为行动，在行动中才能度过最艰难的时光。',
    from: '',
    from_who: '文化学者，费勇',
  },
  {
    hitokoto: '只要有想见的人，就不再是孤单一人。',
    from: '夏目友人帐',
    from_who: '绿川幸',
  },
  {
    hitokoto: '人生的终点不是追求完美，而是接受不完美。',
    from: '人间失格',
    from_who: '太宰治',
  },
  {
    hitokoto: '所有失去的，都会以另一种方式归来。',
    from: '挪威的森林',
    from_who: '村上春树',
  },
  {
    hitokoto: '我们曾如此渴望命运的波澜，到最后才发现，人生最曼妙的风景，竟是内心的淡定与从容。',
    from: '一百岁感言',
    from_who: '杨绛',
  },
  {
    hitokoto: '心存阳光，必有诗和远方。',
    from: '随笔集',
    from_who: '无名',
  },
  {
    hitokoto: '人的一切痛苦，本质上都是对自己无能的愤怒。',
    from: '致加西亚的信',
    from_who: '王小波',
  },
  {
    hitokoto: '生活明朗，万物可爱，人间值得，未来可期。',
    from: '散文集',
    from_who: '佚名',
  },
  {
    hitokoto: '你所浪费的今天，是昨天死去的人奢望的明天。',
    from: '哈佛校训',
    from_who: '佚名',
  },
  {
    hitokoto: 'Yesterday is history, tomorrow is a mystery, but today is a gift.',
    from: '功夫熊猫',
    from_who: '乌龟大师',
  },
]

function getTodayKey() {
  const now = new Date()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${m}-${d}`
}

function getDailyFallbackQuote(): QuoteData {
  const now = new Date()
  const seed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate()
  return defaultQuotes[seed % defaultQuotes.length]!
}

const cachedState = useWidgetStorage<QuoteCacheState>('itab-quote-widget', {
  dateKey: '',
  quote: getDailyFallbackQuote(),
})

const currentQuote = ref<QuoteData>(cachedState.value.quote || getDailyFallbackQuote())
const showDetail = ref(false)
const isLoading = ref(false)
const copied = ref(false)
const { dialogRef, handleDialogKeydown } = useDialogFocus(showDetail)
let copyTimer: ReturnType<typeof setTimeout> | undefined
let requestController: AbortController | null = null
const widgetContext = useWidgetContext()

const attributionText = computed(() => {
  const q = currentQuote.value
  const who = q.from_who?.trim()
  const book = q.from?.trim()
  if (who && book && who !== book) return `${who} · 《${book}》`
  if (who) return who
  if (book) return `《${book}》`
  return '佚名'
})

function pickNextOfflineQuote(): QuoteData {
  const candidates = defaultQuotes.filter((q) => q.hitokoto !== currentQuote.value.hitokoto)
  const pool = candidates.length > 0 ? candidates : defaultQuotes
  return pool[Math.floor(Math.random() * pool.length)]!
}

async function fetchQuote(forceRandom = false) {
  if (isLoading.value) return
  isLoading.value = true
  const controller = new AbortController()
  requestController = controller
  try {
    const data = await fetchWithRetry<QuoteData>(
      'https://v1.hitokoto.cn/',
      { signal: controller.signal },
      { timeout: 6000 },
    )
    if (!data?.hitokoto) throw new Error('Empty quote response')
    const nextQuote: QuoteData = {
      hitokoto: data.hitokoto,
      from: data.from || '',
      from_who: data.from_who || null,
      creator: data.creator || '',
    }
    if (forceRandom && nextQuote.hitokoto === currentQuote.value.hitokoto) {
      currentQuote.value = pickNextOfflineQuote()
    } else {
      currentQuote.value = nextQuote
    }
  } catch {
    if (!controller.signal.aborted) {
      currentQuote.value = forceRandom ? pickNextOfflineQuote() : getDailyFallbackQuote()
    }
  } finally {
    if (!controller.signal.aborted) {
      cachedState.value = {
        dateKey: getTodayKey(),
        quote: currentQuote.value,
      }
      isLoading.value = false
    }
    if (requestController === controller) requestController = null
  }
}

async function copyQuote() {
  const text = `${currentQuote.value.hitokoto}\n—— ${attributionText.value}`
  try {
    await navigator.clipboard?.writeText(text)
    copied.value = true
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 1600)
  } catch {
    // Clipboard unavailable
  }
}

onMounted(() => {
  if (widgetContext?.preview) return
  const today = getTodayKey()
  if (cachedState.value.dateKey !== today || !cachedState.value.quote?.hitokoto) {
    fetchQuote(false)
  }
})

onBeforeUnmount(() => {
  requestController?.abort()
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @click="showDetail = true">
    <article class="quote-widget" :class="[`quote-widget-${layoutSize}`]">
      <!-- 离线黄昏剪影氛围底图（非 1x1 尺寸） -->
      <svg
        v-if="layoutSize !== '1x1'"
        class="quote-backdrop"
        viewBox="0 0 400 220"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="quote-dusk-glow" cx="56%" cy="54%" r="58%">
            <stop offset="0%" stop-color="#d97736" stop-opacity="0.62" />
            <stop offset="45%" stop-color="#6b3e2e" stop-opacity="0.34" />
            <stop offset="100%" stop-color="#0b110d" stop-opacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="#0d1410" />
        <rect width="400" height="220" fill="url(#quote-dusk-glow)" />
        <!-- 远山与剪影 -->
        <path
          d="M0,154 Q95,140 200,150 T400,146 L400,220 L0,220 Z"
          fill="#060b08"
          fill-opacity="0.92"
        />
        <g transform="translate(222, 62)" fill="#050907" opacity="0.88">
          <circle cx="0" cy="12" r="4.5" />
          <path d="M-2,17 L2,17 L4,46 L-4,46 Z" />
          <path d="M-1,22 L-14,4 L-11,2 L0,18 Z" />
          <path d="M1,22 L14,4 L11,2 L0,18 Z" />
          <path d="M-3,45 L-5,88 L-1,88 L0,48 Z" />
          <path d="M0,45 L-11,58 L-2,63 L1,54 Z" />
        </g>
        <rect width="400" height="220" fill="rgba(5, 10, 8, 0.34)" />
      </svg>

      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 极简深色“言”字图标 -->
        <template #1x1>
          <div class="quote-tile-1x1">
            <span class="quote-char-1x1" aria-hidden="true">言</span>
          </div>
        </template>

        <!-- 1x2 横向两行金句 -->
        <template #1x2>
          <div class="quote-tile-1x2">
            <p class="quote-verse-1x2" :title="currentQuote.hitokoto">
              {{ currentQuote.hitokoto }}
            </p>
          </div>
        </template>

        <!-- 2x1 竖排金句 -->
        <template #2x1>
          <div class="quote-tile-2x1">
            <p class="quote-verse-2x1" :title="currentQuote.hitokoto">
              {{ currentQuote.hitokoto }}
            </p>
          </div>
        </template>

        <!-- 2x2 标题 + 居中金句 -->
        <template #2x2>
          <div class="quote-tile-2x2">
            <span class="quote-heading">每日一言</span>
            <p class="quote-verse-2x2">{{ currentQuote.hitokoto }}</p>
          </div>
        </template>

        <!-- 2x4 标题 + 居中金句 + 来源 -->
        <template #2x4>
          <div class="quote-tile-2x4">
            <span class="quote-heading">每日一言</span>
            <p class="quote-verse-2x4">{{ currentQuote.hitokoto }}</p>
            <span class="quote-attribution">{{ attributionText }}</span>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- 详情弹窗 -->
    <Teleport to="body">
      <Transition name="quote-modal-fade">
        <div
          v-if="showDetail"
          class="quote-modal-overlay"
          @click.self="showDetail = false"
          @keydown.esc.stop="showDetail = false"
          @keydown="handleDialogKeydown"
        >
          <section
            ref="dialogRef"
            class="quote-modal-stage"
            role="dialog"
            aria-modal="true"
            aria-label="每日一言详情"
            tabindex="-1"
          >
            <svg
              class="quote-modal-backdrop"
              viewBox="0 0 900 600"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="quote-modal-glow" cx="54%" cy="52%" r="60%">
                  <stop offset="0%" stop-color="#d97736" stop-opacity="0.48" />
                  <stop offset="48%" stop-color="#563125" stop-opacity="0.28" />
                  <stop offset="100%" stop-color="#0b110d" stop-opacity="0" />
                </radialGradient>
              </defs>
              <rect width="900" height="600" fill="#0d1410" />
              <rect width="900" height="600" fill="url(#quote-modal-glow)" />
              <path
                d="M0,430 Q220,395 450,420 T900,410 L900,600 L0,600 Z"
                fill="#060b08"
                fill-opacity="0.9"
              />
              <rect width="900" height="600" fill="rgba(5, 10, 8, 0.35)" />
            </svg>

            <div class="quote-modal-actions-top">
              <button
                type="button"
                class="modal-top-btn"
                :aria-label="copied ? '已复制' : '复制一言'"
                :title="copied ? '已复制' : '复制一言'"
                @click="copyQuote"
              >
                <span class="material-symbols-outlined">{{
                  copied ? 'check' : 'content_copy'
                }}</span>
              </button>
              <button
                type="button"
                class="modal-top-btn"
                aria-label="关闭对话框"
                data-dialog-initial-focus
                @click="showDetail = false"
              >
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>

            <div class="quote-modal-center">
              <span class="modal-label">每日一言</span>
              <p class="modal-quote-text">{{ currentQuote.hitokoto }}</p>
              <p class="modal-quote-source">—— {{ attributionText }}</p>
              <button
                type="button"
                class="modal-refresh-btn"
                :disabled="isLoading"
                @click="fetchQuote(true)"
              >
                {{ isLoading ? '加载中…' : '换一句' }}
              </button>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </WidgetShell>
</template>

<style scoped>
.quote-widget {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  box-sizing: border-box;
  overflow: hidden;
  background: #0a1414;
  color: #ffffff;
  cursor: pointer;
}

.quote-backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}

/* 1x1 */
.quote-tile-1x1 {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  background: #081414;
}
.quote-char-1x1 {
  font-family: 'STKaiti', 'KaiTi', 'Noto Serif SC', 'Songti SC', serif;
  font-size: 38px;
  font-weight: 700;
  line-height: 1;
  color: #ffffff;
  user-select: none;
}

/* 1x2 */
.quote-tile-1x2 {
  position: relative;
  z-index: 1;
  height: 100%;
  padding: 12px 16px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
}
.quote-verse-1x2 {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.5;
  text-align: center;
  color: rgba(255, 255, 255, 0.94);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* 2x1 */
.quote-tile-2x1 {
  position: relative;
  z-index: 1;
  height: 100%;
  padding: 14px 10px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
}
.quote-verse-2x1 {
  margin: 0;
  writing-mode: vertical-rl;
  text-orientation: mixed;
  max-height: 100%;
  font-size: 13px;
  line-height: 1.65;
  letter-spacing: 2px;
  color: rgba(255, 255, 255, 0.94);
  overflow: hidden;
}

/* 2x2 & 2x4 */
.quote-tile-2x2,
.quote-tile-2x4 {
  position: relative;
  z-index: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  box-sizing: border-box;
}
.quote-tile-2x2 {
  padding: 14px 16px;
  gap: 8px;
}
.quote-tile-2x4 {
  padding: 18px 28px;
  gap: 10px;
}
.quote-heading {
  font-size: 12.5px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.56);
  letter-spacing: 0.04em;
}
.quote-verse-2x2 {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.55;
  color: rgba(255, 255, 255, 0.95);
  display: -webkit-box;
  -webkit-line-clamp: 5;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.quote-verse-2x4 {
  margin: 0;
  font-size: 15px;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.95);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.quote-attribution {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.56);
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 详情弹窗 */
.quote-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: grid;
  place-items: center;
  z-index: 9999;
}
.quote-modal-fade-enter-active,
.quote-modal-fade-leave-active {
  transition: opacity 180ms ease;
}
.quote-modal-fade-enter-from,
.quote-modal-fade-leave-to {
  opacity: 0;
}
.quote-modal-stage {
  position: relative;
  width: min(760px, 92vw);
  height: min(460px, 84vh);
  border-radius: 22px;
  background: #0d1410;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.42);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 36px;
  box-sizing: border-box;
  overflow: hidden;
  outline: none;
  color: #ffffff;
}
.quote-modal-backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}
.quote-modal-actions-top {
  position: absolute;
  top: 16px;
  right: 18px;
  z-index: 2;
  display: flex;
  gap: 8px;
}
.modal-top-btn {
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background 150ms ease;
}
.modal-top-btn:hover {
  background: rgba(255, 255, 255, 0.26);
}
.modal-top-btn .material-symbols-outlined {
  font-size: 16px;
}
.quote-modal-center {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  max-width: 620px;
}
.modal-label {
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.56);
  margin-bottom: 16px;
}
.modal-quote-text {
  margin: 0 0 16px;
  font-size: clamp(19px, 2.4vw, 24px);
  line-height: 1.65;
  color: rgba(255, 255, 255, 0.96);
}
.modal-quote-source {
  margin: 0 0 26px;
  font-size: 13.5px;
  color: rgba(255, 255, 255, 0.62);
}
.modal-refresh-btn {
  padding: 7px 26px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  font-size: 13px;
  cursor: pointer;
  transition:
    background 150ms ease,
    border-color 150ms ease;
}
.modal-refresh-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.36);
}
.modal-refresh-btn:disabled {
  opacity: 0.6;
  cursor: default;
}
</style>
