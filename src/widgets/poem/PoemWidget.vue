<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '今日诗词'

interface PoemData {
  content: string
  title: string
  author: string
  dynasty: string
  origin: string
  translate: string[]
  appreciation: string
}

const defaultPoems: PoemData[] = [
  {
    content: '大鹏一日同风起，扶摇直上九万里。',
    title: '上李邕',
    author: '李白',
    dynasty: '唐代',
    origin: '上李邕',
    translate: ['大鹏一日乘风直上，扶摇翱翔直达九万里之高空。'],
    appreciation:
      '此诗气势豪迈，充分表现了李白青年时期锐意进取的万丈豪情，即使面对挫折也决不动摇的乐观信念。',
  },
  {
    content: '星垂平野阔，月涌大江流。',
    title: '旅夜书怀',
    author: '杜甫',
    dynasty: '唐代',
    origin: '旅夜书怀',
    translate: ['繁星垂挂在辽阔无垠的平野上，月影在奔流不息的大江中汹涌闪动。'],
    appreciation:
      '这一句对仗工整，视野极其辽阔，借雄浑开阔的自然景象，反衬出诗人晚年羁旅漂泊的孤独感与渺小感。',
  },
  {
    content: '回首向来萧瑟处，归去，也无风雨也无晴。',
    title: '定风波·沙湖道中遇雨',
    author: '苏轼',
    dynasty: '宋代',
    origin: '定风波',
    translate: ['回头望一眼刚刚走过的风雨萧瑟之处，回去吧，我心中既无所谓风雨，也无所谓天晴。'],
    appreciation:
      '体现了苏轼旷达超脱的人生境界。在经历了政治风波和贬谪之后，依然能够坦然面对生活中的各种风雨。',
  },
  {
    content: '山重水复疑无路，柳暗花明又一村。',
    title: '游山西村',
    author: '陆游',
    dynasty: '宋代',
    origin: '游山西村',
    translate: ['山峦重重，水道弯弯，正怀疑无路可走，突然柳绿花红，眼前又出现一个美丽的村庄。'],
    appreciation:
      '此句不仅描绘了江南山水的美景，更蕴含着深刻的哲理：在最困难、最迷茫的时候，只要坚持下去，往往就会迎来转机。',
  },
]

const currentPoem = ref<PoemData>(defaultPoems[0]!)
const showDetail = ref(false)
const isLoading = ref(false)

async function fetchPoem() {
  isLoading.value = true
  try {
    // 采用公开免登录 API
    const res = await fetch('https://v1.jinrishici.com/all.json')
    if (!res.ok) throw new Error('API Error')
    const data = await res.json()

    currentPoem.value = {
      content: data.content,
      title: data.origin || '无题',
      author: data.author || '未知',
      dynasty: data.category || '古代',
      origin: data.origin || '无题',
      translate: data.translate || ['暂无翻译'],
      appreciation: data.appreciation || '暂无赏析信息。',
    }
  } catch (e) {
    // 降级使用本地精选库
    const randomIdx = Math.floor(Math.random() * defaultPoems.length)
    currentPoem.value = defaultPoems[randomIdx]!
  } finally {
    isLoading.value = false
  }
}

// 拖拽冲突防范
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
  fetchPoem()
})
</script>

<template>
  <div class="poem-widget-shell" :class="`poem-widget-shell-${layoutSize}`">
    <article
      class="poem-widget"
      :class="[`poem-widget-${layoutSize}`]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    >
      <!-- 1x1 极小尺寸 -->
      <div v-if="layoutSize === '1x1'" class="poem-tile-1x1">
        <span class="poem-symbol">詩</span>
        <span class="poem-author-mini">{{ currentPoem.author }}</span>
      </div>

      <!-- 1x2 扁长尺寸 -->
      <div v-else-if="layoutSize === '1x2'" class="poem-tile-1x2">
        <p class="poem-line-short" :title="currentPoem.content">{{ currentPoem.content }}</p>
      </div>

      <!-- 2x1 窄高尺寸 -->
      <div v-else-if="layoutSize === '2x1'" class="poem-tile-2x1">
        <div class="vertical-text-container">
          <p class="vertical-poem">{{ currentPoem.content }}</p>
        </div>
      </div>

      <!-- 2x2 标准网格 -->
      <div v-else-if="layoutSize === '2x2'" class="poem-tile-2x2">
        <div class="poem-content-main">
          <p class="poem-body">{{ currentPoem.content }}</p>
          <div class="poem-author-row">
            <span class="dynasty-tag">[{{ currentPoem.dynasty }}]</span>
            <span class="author-name">{{ currentPoem.author }}</span>
            <span class="origin-title">《{{ currentPoem.origin }}》</span>
          </div>
        </div>
        <div class="poem-footer-actions">
          <button class="action-btn" @click.stop="fetchPoem" :class="{ rotating: isLoading }">
            <span class="material-symbols-outlined">refresh</span>
          </button>
        </div>
      </div>

      <!-- 2x4 宽磁贴尺寸 -->
      <div v-else-if="layoutSize === '2x4'" class="poem-tile-2x4">
        <div class="tile-left">
          <p class="poem-body-large">{{ currentPoem.content }}</p>
          <div class="poem-author-row-large">
            <span class="author-desc"
              >—— {{ currentPoem.dynasty }} · {{ currentPoem.author }} 《{{
                currentPoem.origin
              }}》</span
            >
          </div>
          <button class="refresh-pill-btn" @click.stop="fetchPoem" :disabled="isLoading">
            <span class="material-symbols-outlined" :class="{ rotating: isLoading }">sync</span>
            <span>换一首</span>
          </button>
        </div>
        <div class="tile-right">
          <div class="poetry-decoration">
            <span class="deco-title">诗词赏析</span>
            <p class="appreciation-text">{{ currentPoem.appreciation }}</p>
          </div>
        </div>
      </div>
    </article>

    <span class="poem-widget-label">{{ title }}</span>

    <!-- 诗词详情 Teleport 面板 -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="showDetail" class="poem-modal-overlay" @click.self="showDetail = false">
          <div class="poem-modal-container">
            <button class="close-btn" @click="showDetail = false">
              <span class="material-symbols-outlined">close</span>
            </button>

            <div class="poem-paper">
              <h2 class="paper-title">{{ currentPoem.title }}</h2>
              <div class="paper-author">[ {{ currentPoem.dynasty }} ] {{ currentPoem.author }}</div>

              <div class="paper-content">
                <p class="paper-verse">{{ currentPoem.content }}</p>
              </div>

              <div class="paper-sections">
                <div class="section-block">
                  <span class="section-label">「译文」</span>
                  <p
                    v-for="(trans, index) in currentPoem.translate"
                    :key="index"
                    class="section-text"
                  >
                    {{ trans }}
                  </p>
                </div>
                <div class="section-block">
                  <span class="section-label">「赏析」</span>
                  <p class="section-text">{{ currentPoem.appreciation }}</p>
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
.poem-widget-shell {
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

.poem-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  background: linear-gradient(145deg, #f5f2e9, #e9e4d4); /* 仿古宣纸色 */
  border: 1px solid rgba(139, 119, 101, 0.2);
  border-radius: var(--widget-radius-2x2, 32px);
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(44, 34, 24, 0.12);
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  color: #3b2e2a; /* 墨黑色 */
  user-select: none;
  cursor: pointer;
}
.poem-widget:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 35px rgba(44, 34, 24, 0.18);
}

.poem-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
}
.poem-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
}
.poem-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
}
.poem-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.poem-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}

.poem-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.poem-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.poem-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.poem-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.poem-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

/* 1x1 */
.poem-tile-1x1 {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  gap: 2px;
}
.poem-symbol {
  font-family: 'Noto Serif SC', 'Georgia', serif;
  font-size: 26px;
  font-weight: bold;
  color: #8c2d19; /* 钤印红 */
}
.poem-author-mini {
  font-size: 10px;
  color: #7a6e67;
}

/* 1x2 */
.poem-tile-1x2 {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 0 16px;
}
.poem-line-short {
  font-family: 'Noto Serif SC', serif;
  font-size: 14px;
  font-weight: 500;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 2x1 vertical text style */
.poem-tile-2x1 {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  padding: 16px 8px;
}
.vertical-text-container {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  height: 90%;
  display: flex;
  justify-content: center;
}
.vertical-poem {
  font-family: 'Noto Serif SC', serif;
  font-size: 14px;
  letter-spacing: 4px;
  line-height: 1.6;
}

/* 2x2 */
.poem-tile-2x2 {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 18px;
}
.poem-content-main {
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex-grow: 1;
}
.poem-body {
  font-family: 'Noto Serif SC', serif;
  font-size: 15px;
  line-height: 1.6;
  text-align: center;
  font-weight: 600;
  margin-bottom: 12px;
  color: #2c1a16;
}
.poem-author-row {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #726259;
}
.poem-footer-actions {
  display: flex;
  justify-content: flex-end;
}
.action-btn {
  background: none;
  border: none;
  color: #8c7f73;
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 4px;
  border-radius: 50%;
  transition: background 0.2s;
}
.action-btn:hover {
  background: rgba(44, 34, 24, 0.05);
  color: #8c2d19;
}
.action-btn .material-symbols-outlined {
  font-size: 18px;
}

/* 2x4 */
.poem-tile-2x4 {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  height: 100%;
  padding: 20px;
  gap: 20px;
}
.tile-left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-right: 1px dashed rgba(139, 119, 101, 0.3);
  padding-right: 20px;
}
.poem-body-large {
  font-family: 'Noto Serif SC', serif;
  font-size: 18px;
  font-weight: bold;
  line-height: 1.6;
  color: #2c1a16;
}
.poem-author-row-large {
  font-size: 12px;
  color: #726259;
  margin-top: 6px;
  margin-bottom: 12px;
}
.refresh-pill-btn {
  display: flex;
  align-items: center;
  align-self: flex-start;
  gap: 6px;
  background: rgba(140, 45, 25, 0.08);
  border: 1px solid rgba(140, 45, 25, 0.2);
  color: #8c2d19;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}
.refresh-pill-btn:hover {
  background: rgba(140, 45, 25, 0.15);
}
.tile-right {
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.poetry-decoration {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.deco-title {
  font-size: 11px;
  font-weight: bold;
  color: #8c2d19;
  border-left: 2px solid #8c2d19;
  padding-left: 6px;
  text-transform: uppercase;
}
.appreciation-text {
  font-size: 12px;
  line-height: 1.6;
  color: #5c4e48;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 5;
  -webkit-box-orient: vertical;
}

/* Animation */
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

/* Modal Details */
.poem-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(26, 22, 18, 0.7);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}
.poem-modal-container {
  background: #fcfaf2;
  border: 1px solid rgba(139, 119, 101, 0.3);
  border-radius: 24px;
  width: 550px;
  max-width: 90vw;
  padding: 30px;
  position: relative;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
}
.poem-modal-container .close-btn {
  position: absolute;
  top: 20px;
  right: 20px;
  background: none;
  border: none;
  color: #8c7f73;
  cursor: pointer;
}
.poem-modal-container .close-btn:hover {
  color: #8c2d19;
}
.poem-paper {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.paper-title {
  font-family: 'Noto Serif SC', serif;
  font-size: 22px;
  font-weight: bold;
  color: #1a0f0d;
  margin-bottom: 8px;
}
.paper-author {
  font-size: 13px;
  color: #7c6d66;
  margin-bottom: 24px;
}
.paper-content {
  border-top: 1px solid rgba(139, 119, 101, 0.2);
  border-bottom: 1px solid rgba(139, 119, 101, 0.2);
  padding: 20px 0;
  width: 100%;
  margin-bottom: 20px;
}
.paper-verse {
  font-family: 'Noto Serif SC', serif;
  font-size: 17px;
  font-weight: 500;
  text-align: center;
  line-height: 1.8;
  color: #2c1a16;
}
.paper-sections {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-height: 250px;
  overflow-y: auto;
  padding-right: 6px;
}
.section-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.section-label {
  font-size: 12px;
  font-weight: bold;
  color: #8c2d19;
}
.section-text {
  font-size: 13px;
  line-height: 1.6;
  color: #5c4e48;
}

.poem-widget-label {
  display: block;
  width: 100%;
  text-align: center;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.75);
  margin-top: 6px;
}

/* Modal Fade Animation */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
