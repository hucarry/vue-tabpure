<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '每日一言'

interface QuoteData {
  hitokoto: string
  from: string
  from_who: string | null
  creator: string
}

const defaultQuotes: QuoteData[] = [
  {
    hitokoto: '只要有想见的人，就不再是孤单一人。',
    from: '夏目友人帐',
    from_who: '绿川幸',
    creator: 'System',
  },
  {
    hitokoto: '人生的终点不是追求完美，而是接受不完美。',
    from: '人间失格',
    from_who: '太宰治',
    creator: 'System',
  },
  {
    hitokoto: '心存阳光，必有诗和远方。',
    from: '原创',
    from_who: '无名',
    creator: 'System',
  },
  {
    hitokoto: 'Yesterday is history, tomorrow is a mystery, but today is a gift.',
    from: '功夫熊猫',
    from_who: '乌龟大师',
    creator: 'System',
  },
]

const currentQuote = ref<QuoteData>(defaultQuotes[0]!)
const showDetail = ref(false)
const isLoading = ref(false)

async function fetchQuote() {
  isLoading.value = true
  try {
    const res = await fetch('https://v1.hitokoto.cn/')
    if (!res.ok) throw new Error('API Error')
    const data = await res.json()
    currentQuote.value = {
      hitokoto: data.hitokoto,
      from: data.from || '未知',
      from_who: data.from_who || '未知',
      creator: data.creator || '网络',
    }
  } catch (e) {
    const randomIdx = Math.floor(Math.random() * defaultQuotes.length)
    currentQuote.value = defaultQuotes[randomIdx]!
  } finally {
    isLoading.value = false
  }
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

function handlePointerUp(event: PointerEvent) {
  if (event.button !== 0) return
  if (hasDragged.value) {
    pointerStart.value = null
    hasDragged.value = false
    return
  }
  pointerStart.value = null
  hasDragged.value = false

  const target = event.target as HTMLElement
  if (target.closest('button')) return

  showDetail.value = true
}

onMounted(() => {
  fetchQuote()
})
</script>

<template>
  <div class="quote-widget-shell" :class="`quote-widget-shell-${layoutSize}`">
    <article
      class="quote-widget"
      :class="[`quote-widget-${layoutSize}`]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <!-- 1x1 极小尺寸 -->
      <div v-if="layoutSize === '1x1'" class="quote-tile-1x1">
        <span class="quote-symbol">“</span>
        <span class="quote-short-text">一言</span>
      </div>

      <!-- 1x2 扁长尺寸 -->
      <div v-else-if="layoutSize === '1x2'" class="quote-tile-1x2">
        <p class="quote-line" :title="currentQuote.hitokoto">“{{ currentQuote.hitokoto }}”</p>
      </div>

      <!-- 2x1 窄高尺寸 -->
      <div v-else-if="layoutSize === '2x1'" class="quote-tile-2x1">
        <div class="quote-col-layout">
          <span class="quote-deco-quote">“</span>
          <p class="quote-col-text">{{ currentQuote.hitokoto }}</p>
          <span class="quote-col-author">—— {{ currentQuote.from }}</span>
        </div>
      </div>

      <!-- 2x2 标准网格尺寸 -->
      <div v-else-if="layoutSize === '2x2'" class="quote-tile-2x2">
        <div class="quote-content-wrapper">
          <span class="quote-mark-top">“</span>
          <p class="quote-body-text">{{ currentQuote.hitokoto }}</p>
          <div class="quote-source-row">
            <span class="source-author" v-if="currentQuote.from_who">
              {{ currentQuote.from_who }}
            </span>
            <span class="source-book">《{{ currentQuote.from }}》</span>
          </div>
        </div>
        <div class="quote-footer">
          <button class="refresh-btn" @click.stop="fetchQuote" :class="{ rotating: isLoading }">
            <span class="material-symbols-outlined">refresh</span>
          </button>
        </div>
      </div>

      <!-- 2x4 宽屏大尺寸 -->
      <div v-else-if="layoutSize === '2x4'" class="quote-tile-2x4">
        <div class="left-hero">
          <span class="quote-mark-big">“</span>
          <p class="quote-body-large">{{ currentQuote.hitokoto }}</p>
          <div class="quote-source-row-large">
            <span class="source-author" v-if="currentQuote.from_who">{{
              currentQuote.from_who
            }}</span>
            <span class="source-book">《{{ currentQuote.from }}》</span>
          </div>
        </div>
        <div class="right-actions-panel">
          <div class="sharing-card">
            <span class="card-deco">DAILY INSPIRATION</span>
            <button class="pill-action-btn" @click.stop="fetchQuote" :disabled="isLoading">
              <span class="material-symbols-outlined" :class="{ rotating: isLoading }"
                >autorenew</span
              >
              <span>换一句</span>
            </button>
          </div>
        </div>
      </div>
    </article>

    <span class="quote-widget-label">{{ title }}</span>

    <!-- 一言分享详情 Teleport 弹窗 -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="showDetail" class="quote-modal-overlay" @click.self="showDetail = false">
          <div class="quote-modal-container">
            <button class="close-btn" @click="showDetail = false">
              <span class="material-symbols-outlined">close</span>
            </button>

            <div class="share-card-container">
              <div class="share-poster">
                <span class="quote-mark-poster">“</span>
                <p class="poster-text">{{ currentQuote.hitokoto }}</p>
                <div class="poster-author-info">
                  <span class="poster-author" v-if="currentQuote.from_who">{{
                    currentQuote.from_who
                  }}</span>
                  <span class="poster-source">《{{ currentQuote.from }}》</span>
                </div>
                <div class="poster-footer">
                  <span class="brand">Antigravity iTab Link</span>
                  <span class="creator">创建者: {{ currentQuote.creator }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.quote-widget-shell {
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
  --widget-h-4: calc(3 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
}

.quote-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: var(--widget-radius-2x2, 32px);
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  color: #f8fafc;
  user-select: none;
  cursor: pointer;
}
.quote-widget:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.55);
}

.quote-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
}
.quote-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
}
.quote-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
}
.quote-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.quote-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}

.quote-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.quote-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.quote-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.quote-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.quote-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

/* 1x1 */
.quote-tile-1x1 {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
}
.quote-tile-1x1 .quote-symbol {
  font-size: 32px;
  font-family: serif;
  color: #3b82f6;
  line-height: 1;
}
.quote-short-text {
  font-size: 11px;
  color: #94a3b8;
}

/* 1x2 */
.quote-tile-1x2 {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 0 16px;
}
.quote-line {
  font-size: 13px;
  color: #cbd5e1;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 2x1 */
.quote-tile-2x1 {
  height: 100%;
  padding: 12px;
}
.quote-col-layout {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
}
.quote-deco-quote {
  font-size: 24px;
  color: #3b82f6;
  line-height: 1;
}
.quote-col-text {
  font-size: 12px;
  color: #cbd5e1;
  line-height: 1.5;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
}
.quote-col-author {
  font-size: 10px;
  color: #64748b;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 2x2 */
.quote-tile-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 18px;
}
.quote-content-wrapper {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.quote-mark-top {
  font-size: 32px;
  font-family: Georgia, serif;
  color: #3b82f6;
  line-height: 1;
  margin-bottom: -10px;
}
.quote-body-text {
  font-size: 14px;
  line-height: 1.6;
  color: #f1f5f9;
  margin-bottom: 8px;
}
.quote-source-row {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
  font-size: 11px;
  color: #64748b;
}
.quote-footer {
  display: flex;
  justify-content: flex-end;
}
.refresh-btn {
  background: none;
  border: none;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 4px;
  border-radius: 50%;
  transition: all 0.2s;
}
.refresh-btn:hover {
  color: #3b82f6;
  background: rgba(255, 255, 255, 0.05);
}
.refresh-btn .material-symbols-outlined {
  font-size: 18px;
}

/* 2x4 */
.quote-tile-2x4 {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  height: 100%;
  padding: 20px;
  gap: 20px;
}
.left-hero {
  display: flex;
  flex-direction: column;
  justify-content: center;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding-right: 20px;
}
.quote-mark-big {
  font-size: 36px;
  font-family: Georgia, serif;
  color: #3b82f6;
  line-height: 1;
  margin-bottom: -10px;
}
.quote-body-large {
  font-size: 16px;
  line-height: 1.6;
  color: #f8fafc;
}
.quote-source-row-large {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  font-size: 12px;
  color: #64748b;
  margin-top: 10px;
}
.right-actions-panel {
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.sharing-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.card-deco {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 2px;
  color: #3b82f6;
}
.pill-action-btn {
  display: flex;
  align-items: center;
  align-self: flex-start;
  gap: 8px;
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.2);
  color: #60a5fa;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}
.pill-action-btn:hover {
  background: rgba(59, 130, 246, 0.18);
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
.rotating {
  animation: rotate 1s linear infinite;
}

/* Modal styling */
.quote-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.8);
  backdrop-filter: blur(12px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}
.quote-modal-container {
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 24px;
  width: 500px;
  max-width: 90vw;
  padding: 30px;
  position: relative;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
}
.quote-modal-container .close-btn {
  position: absolute;
  top: 20px;
  right: 20px;
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
}
.quote-modal-container .close-btn:hover {
  color: #f8fafc;
}
.share-card-container {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.share-poster {
  background: linear-gradient(135deg, #1e1b4b 0%, #311042 100%);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  padding: 30px;
  width: 100%;
  display: flex;
  flex-direction: column;
}
.quote-mark-poster {
  font-size: 48px;
  font-family: Georgia, serif;
  color: #a855f7;
  line-height: 0.8;
}
.poster-text {
  font-size: 18px;
  line-height: 1.8;
  color: #f8fafc;
  margin-bottom: 20px;
}
.poster-author-info {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  font-size: 13px;
  color: #c084fc;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 20px;
  margin-bottom: 20px;
}
.poster-footer {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #64748b;
}

.quote-widget-label {
  display: block;
  width: 100%;
  text-align: center;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.75);
  margin-top: 6px;
}
</style>
