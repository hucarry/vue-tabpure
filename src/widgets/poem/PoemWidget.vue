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

const title = '今日诗词'

interface PoemData {
  content: string
  title: string
  author: string
  dynasty: string
  category?: string
  origin: string
  translate: string[]
  appreciation: string
}

interface PoemCacheState {
  dateKey: string
  poem: PoemData
}

interface JinrishiciResponse {
  content?: string
  origin?: string
  author?: string
  category?: string
}

const defaultPoems: PoemData[] = [
  {
    content: '空山新雨后，天气晚来秋。',
    title: '山居秋暝',
    author: '王维',
    dynasty: '唐',
    category: '山水',
    origin: '山居秋暝',
    translate: ['空旷的群山沐浴了一场新雨，夜晚降临使人感到已是初秋。'],
    appreciation:
      '全诗描绘了秋雨初晴后傍晚时分山村的旖旎风光和山居村民的淳朴风尚，表现了诗人寄情山水田园的隐逸情怀。',
  },
  {
    content: '一怀愁绪，几年离索。错！错！错！',
    title: '钗头凤',
    author: '陆游',
    dynasty: '宋',
    category: '婉约',
    origin: '钗头凤',
    translate: ['满怀的忧愁思绪，这几年的离群索居。错了！错了！全错了！'],
    appreciation:
      '词句以直白而强烈的感叹收束，把多年积压的悔恨、悲痛与无奈一次性倾泻而出，极具情感冲击力。',
  },
  {
    content: '大鹏一日同风起，扶摇直上九万里。',
    title: '上李邕',
    author: '李白',
    dynasty: '唐',
    category: '豪迈',
    origin: '上李邕',
    translate: ['大鹏一日乘风直上，扶摇翱翔直达九万里之高空。'],
    appreciation:
      '此诗气势豪迈，充分表现了李白青年时期锐意进取的万丈豪情，即使面对挫折也决不动摇的乐观信念。',
  },
  {
    content: '星垂平野阔，月涌大江流。',
    title: '旅夜书怀',
    author: '杜甫',
    dynasty: '唐',
    category: '写景',
    origin: '旅夜书怀',
    translate: ['繁星垂挂在辽阔无垠的平野上，月影在奔流不息的大江中汹涌闪动。'],
    appreciation:
      '这一句对仗工整，视野极其辽阔，借雄浑开阔的自然景象，反衬出诗人晚年羁旅漂泊的孤独感与渺小感。',
  },
  {
    content: '回首向来萧瑟处，归去，也无风雨也无晴。',
    title: '定风波',
    author: '苏轼',
    dynasty: '宋',
    category: '旷达',
    origin: '定风波',
    translate: ['回头望一眼刚刚走过的风雨萧瑟之处，回去吧，我心中既无所谓风雨，也无所谓天晴。'],
    appreciation:
      '体现了苏轼旷达超脱的人生境界。在经历了政治风波和贬谪之后，依然能够坦然面对生活中的各种风雨。',
  },
  {
    content: '山重水复疑无路，柳暗花明又一村。',
    title: '游山西村',
    author: '陆游',
    dynasty: '宋',
    category: '哲理',
    origin: '游山西村',
    translate: ['山峦重重，水道弯弯，正怀疑无路可走，突然柳绿花红，眼前又出现一个美丽的村庄。'],
    appreciation:
      '此句不仅描绘了江南山水的美景，更蕴含着深刻的哲理：在最困难、最迷茫的时候，只要坚持下去，往往就会迎来转机。',
  },
  {
    content: '行到水穷处，坐看云起时。',
    title: '终南别业',
    author: '王维',
    dynasty: '唐',
    category: '禅意',
    origin: '终南别业',
    translate: ['信步走到水流的尽头，便坐下来悠闲地看天边云雾升起。'],
    appreciation:
      '诗句平淡自然却蕴含深远禅意，展现出随遇而安、淡泊从容的心境，是山水田园诗的千古绝唱。',
  },
  {
    content: '醉后不知天在水，满船清梦压星河。',
    title: '题龙阳县青草湖',
    author: '唐温如',
    dynasty: '元',
    category: '浪漫',
    origin: '题龙阳县青草湖',
    translate: ['酒醉之后竟分不清天倒映在水中，满船清澈的梦境仿佛压在了璀璨星河之上。'],
    appreciation:
      '想象瑰丽奇绝，将水天一色、星月倒映的夜湖景象与梦境融为一体，营造出极致的浪漫诗意。',
  },
  {
    content: '长风破浪会有时，直挂云帆济沧海。',
    title: '行路难',
    author: '李白',
    dynasty: '唐',
    category: '励志',
    origin: '行路难',
    translate: ['相信总有一天能乘长风破万里浪，高高挂起云帆，在沧海中勇往直前。'],
    appreciation:
      '全诗在苦闷与徘徊后昂扬作结，展现出诗人倔强自信、百折不挠的精神力量，历来激励无数后人。',
  },
  {
    content: '采菊东篱下，悠然见南山。',
    title: '饮酒·其五',
    author: '陶渊明',
    dynasty: '晋',
    category: '田园',
    origin: '饮酒',
    translate: ['在东篱之下采摘菊花，无意间抬头，悠然看见远处的南山。'],
    appreciation:
      '一个「见」字写出人与自然物我两忘的契合，无意求景而景自来，千百年来成为恬淡隐逸生活的象征。',
  },
]

function getTodayKey() {
  const now = new Date()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${m}-${d}`
}

function getDailyFallbackPoem(): PoemData {
  const now = new Date()
  const seed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate()
  return defaultPoems[seed % defaultPoems.length]!
}

const cachedState = useWidgetStorage<PoemCacheState>('itab-poem-widget', {
  dateKey: '',
  poem: getDailyFallbackPoem(),
})

const currentPoem = ref<PoemData>(cachedState.value.poem || getDailyFallbackPoem())
const showDetail = ref(false)
const showExtra = ref(false)
const isLoading = ref(false)
const copied = ref(false)
const { dialogRef, handleDialogKeydown } = useDialogFocus(showDetail)
let copyTimer: ReturnType<typeof setTimeout> | undefined
let requestController: AbortController | null = null
const widgetContext = useWidgetContext()

const originAuthorLine = computed(() => `${currentPoem.value.origin} · ${currentPoem.value.author}`)

const detailSourceLine = computed(() => {
  const p = currentPoem.value
  const who = p.dynasty ? `${p.dynasty}· ${p.author}` : p.author
  return `出自 ${who} 的《${p.origin}》`
})

function pickNextOfflinePoem(): PoemData {
  const candidates = defaultPoems.filter((p) => p.content !== currentPoem.value.content)
  const pool = candidates.length > 0 ? candidates : defaultPoems
  return pool[Math.floor(Math.random() * pool.length)]!
}

function parseCategoryLabel(raw?: string): string {
  if (!raw) return '古诗词'
  const parts = raw
    .split('-')
    .map((s) => s.trim())
    .filter(Boolean)
  return parts[parts.length - 1] || '古诗词'
}

async function fetchPoem(forceRandom = false) {
  if (isLoading.value) return
  isLoading.value = true
  const controller = new AbortController()
  requestController = controller
  try {
    const data = await fetchWithRetry<JinrishiciResponse>(
      'https://v1.jinrishici.com/all.json',
      { signal: controller.signal },
      { timeout: 6000 },
    )
    if (!data?.content) throw new Error('Empty poem response')
    const matched = defaultPoems.find((p) => p.content === data.content)
    const nextPoem: PoemData = matched ?? {
      content: data.content,
      title: data.origin || '无题',
      author: data.author || '佚名',
      dynasty: '',
      category: parseCategoryLabel(data.category),
      origin: data.origin || '无题',
      translate: [],
      appreciation: '',
    }
    if (forceRandom && nextPoem.content === currentPoem.value.content) {
      currentPoem.value = pickNextOfflinePoem()
    } else {
      currentPoem.value = nextPoem
    }
  } catch {
    if (!controller.signal.aborted) {
      currentPoem.value = forceRandom ? pickNextOfflinePoem() : getDailyFallbackPoem()
    }
  } finally {
    if (!controller.signal.aborted) {
      cachedState.value = {
        dateKey: getTodayKey(),
        poem: currentPoem.value,
      }
      isLoading.value = false
    }
    if (requestController === controller) requestController = null
  }
}

async function copyPoem() {
  const p = currentPoem.value
  const attribution = [p.dynasty, p.author].filter(Boolean).join(' · ')
  const text = `${p.content}\n—— ${attribution ? `${attribution} ` : ''}《${p.origin}》`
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

function openDetail() {
  showExtra.value = false
  showDetail.value = true
}

onMounted(() => {
  if (widgetContext?.preview) return
  const today = getTodayKey()
  if (cachedState.value.dateKey !== today || !cachedState.value.poem?.content) {
    fetchPoem(false)
  }
})

onBeforeUnmount(() => {
  requestController?.abort()
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @click="openDetail">
    <article class="poem-widget" :class="[`poem-widget-${layoutSize}`]">
      <!-- 底部紫色双层波浪（非 1x1 尺寸显示） -->
      <svg
        v-if="layoutSize !== '1x1'"
        class="poem-waves"
        viewBox="0 0 400 110"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,44 C95,88 180,10 275,46 C335,68 372,42 400,28 L400,110 L0,110 Z"
          fill="rgba(167, 132, 179, 0.42)"
        />
        <path
          d="M0,68 C78,24 162,22 250,62 C316,92 365,68 400,52 L400,110 L0,110 Z"
          fill="rgba(155, 118, 168, 0.45)"
        />
      </svg>

      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 极简深色“诗”字图标 -->
        <template #1x1>
          <div class="poem-tile-1x1">
            <span class="poem-char-1x1" aria-hidden="true">诗</span>
          </div>
        </template>

        <!-- 1x2 横向短句 -->
        <template #1x2>
          <div class="poem-tile-1x2">
            <p class="poem-verse-1x2" :title="currentPoem.content">{{ currentPoem.content }}</p>
          </div>
        </template>

        <!-- 2x1 竖排诗词 -->
        <template #2x1>
          <div class="poem-tile-2x1">
            <p class="poem-verse-2x1">{{ currentPoem.content }}</p>
          </div>
        </template>

        <!-- 2x2 诗句 + 出处作者 -->
        <template #2x2>
          <div class="poem-tile-2x2">
            <p class="poem-verse-2x2">{{ currentPoem.content }}</p>
            <div class="poem-meta">{{ originAuthorLine }}</div>
          </div>
        </template>

        <!-- 2x4 宽卡：诗句 + 出处作者 -->
        <template #2x4>
          <div class="poem-tile-2x4">
            <p class="poem-verse-2x4">{{ currentPoem.content }}</p>
            <div class="poem-meta">{{ originAuthorLine }}</div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- 诗词详情无边框禅意弹窗 -->
    <Teleport to="body">
      <Transition name="poem-modal-fade">
        <div
          v-if="showDetail"
          class="poem-modal-overlay"
          @click.self="showDetail = false"
          @keydown.esc.stop="showDetail = false"
          @keydown="handleDialogKeydown"
        >
          <section
            ref="dialogRef"
            class="poem-modal-stage"
            role="dialog"
            aria-modal="true"
            :aria-label="`${currentPoem.title} - ${currentPoem.author}`"
            tabindex="-1"
          >
            <svg
              class="poem-modal-waves"
              viewBox="0 0 1200 220"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M0,96 C220,175 410,18 670,92 C890,154 1055,88 1200,48 L1200,220 L0,220 Z"
                fill="rgba(132, 162, 196, 0.36)"
              />
              <path
                d="M0,145 C195,58 430,45 695,126 C925,196 1080,148 1200,108 L1200,220 L0,220 Z"
                fill="rgba(116, 149, 186, 0.42)"
              />
            </svg>

            <div class="poem-modal-actions-top">
              <button
                type="button"
                class="modal-top-btn"
                :aria-label="copied ? '已复制' : '复制诗句'"
                :title="copied ? '已复制' : '复制诗句'"
                @click="copyPoem"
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

            <div class="poem-modal-center">
              <p class="modal-verse">{{ currentPoem.content }}</p>
              <p class="modal-source">{{ detailSourceLine }}</p>
              <button
                type="button"
                class="modal-refresh-btn"
                :disabled="isLoading"
                @click="fetchPoem(true)"
              >
                {{ isLoading ? '加载中…' : '换一句' }}
              </button>

              <div v-if="showExtra" class="modal-extra-card">
                <div v-if="currentPoem.translate.length" class="extra-block">
                  <span class="extra-label">译文</span>
                  <p
                    v-for="(trans, index) in currentPoem.translate"
                    :key="index"
                    class="extra-text"
                  >
                    {{ trans }}
                  </p>
                </div>
                <div v-if="currentPoem.appreciation" class="extra-block">
                  <span class="extra-label">赏析</span>
                  <p class="extra-text">{{ currentPoem.appreciation }}</p>
                </div>
                <p
                  v-if="!currentPoem.translate.length && !currentPoem.appreciation"
                  class="extra-empty"
                >
                  暂无译文与赏析，点击「换一句」可切换更多诗词。
                </p>
              </div>
            </div>

            <button
              type="button"
              class="modal-expand-btn"
              :aria-expanded="showExtra"
              :aria-label="showExtra ? '收起译文与赏析' : '展开译文与赏析'"
              @click="showExtra = !showExtra"
            >
              <span class="material-symbols-outlined" :class="{ rotated: showExtra }">
                keyboard_arrow_down
              </span>
            </button>
          </section>
        </div>
      </Transition>
    </Teleport>
  </WidgetShell>
</template>

<style scoped>
.poem-widget {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  box-sizing: border-box;
  overflow: hidden;
  background: #ffffff;
  color: #374151;
  cursor: pointer;
}

.poem-widget-1x1 {
  background: #10323a;
  color: #ffffff;
}

.poem-waves {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 36%;
  pointer-events: none;
  z-index: 0;
}

.poem-widget-2x1 .poem-waves {
  height: 18%;
}

.poem-widget-2x4 .poem-waves {
  height: 40%;
}

/* 1x1 */
.poem-tile-1x1 {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
}
.poem-char-1x1 {
  font-family: 'STKaiti', 'KaiTi', 'Noto Serif SC', 'Songti SC', serif;
  font-size: 38px;
  font-weight: 700;
  line-height: 1;
  color: #ffffff;
  user-select: none;
}

/* 1x2 */
.poem-tile-1x2 {
  position: relative;
  z-index: 1;
  height: 100%;
  padding: 12px 16px 24px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
}
.poem-verse-1x2 {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: #3f3f46;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* 2x1 */
.poem-tile-2x1 {
  position: relative;
  z-index: 1;
  height: 100%;
  padding: 14px 10px 26px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
}
.poem-verse-2x1 {
  margin: 0;
  writing-mode: vertical-rl;
  text-orientation: mixed;
  max-height: 100%;
  font-size: 13px;
  line-height: 1.65;
  letter-spacing: 2px;
  color: #3f3f46;
  overflow: hidden;
}

/* 2x2 & 2x4 */
.poem-tile-2x2,
.poem-tile-2x4 {
  position: relative;
  z-index: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  box-sizing: border-box;
}
.poem-tile-2x2 {
  padding: 16px 18px 34px;
  gap: 8px;
}
.poem-tile-2x4 {
  padding: 20px 24px 40px;
  gap: 10px;
}
.poem-verse-2x2 {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.6;
  color: #374151;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.poem-verse-2x4 {
  margin: 0;
  font-size: 17px;
  line-height: 1.6;
  color: #374151;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.poem-meta {
  font-size: 12px;
  color: #94a3b8;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 详情面板 */
.poem-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: grid;
  place-items: center;
  z-index: 9999;
}
.poem-modal-fade-enter-active,
.poem-modal-fade-leave-active {
  transition: opacity 180ms ease;
}
.poem-modal-fade-enter-from,
.poem-modal-fade-leave-to {
  opacity: 0;
}
.poem-modal-stage {
  position: relative;
  width: min(900px, 94vw);
  height: min(600px, 88vh);
  border-radius: 22px;
  background: #efefef;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 32px 56px;
  box-sizing: border-box;
  overflow: hidden;
  outline: none;
}
.poem-modal-waves {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 36%;
  pointer-events: none;
  z-index: 0;
}
.poem-modal-actions-top {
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
  background: rgba(0, 0, 0, 0.18);
  color: #ffffff;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition:
    background 150ms ease,
    transform 150ms ease;
}
.modal-top-btn:hover {
  background: rgba(0, 0, 0, 0.32);
}
.modal-top-btn .material-symbols-outlined {
  font-size: 16px;
}
.poem-modal-center {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  max-width: 680px;
}
.modal-verse {
  margin: 0 0 14px;
  font-family: 'STKaiti', 'KaiTi', 'Noto Serif SC', 'Songti SC', serif;
  font-size: clamp(22px, 3vw, 30px);
  line-height: 1.6;
  color: #2d2d2d;
}
.modal-source {
  margin: 0 0 22px;
  font-size: 13.5px;
  color: #52525b;
}
.modal-refresh-btn {
  padding: 7px 26px;
  border-radius: 8px;
  border: 1px solid rgba(0, 0, 0, 0.14);
  background: rgba(255, 255, 255, 0.45);
  color: #3f3f46;
  font-size: 13px;
  cursor: pointer;
  transition:
    background 150ms ease,
    border-color 150ms ease;
}
.modal-refresh-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.85);
  border-color: rgba(0, 0, 0, 0.24);
}
.modal-refresh-btn:disabled {
  opacity: 0.6;
  cursor: default;
}
.modal-extra-card {
  margin-top: 22px;
  width: min(560px, 84vw);
  max-height: 170px;
  overflow-y: auto;
  padding: 14px 18px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.65);
  backdrop-filter: blur(12px);
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.extra-block {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.extra-label {
  font-size: 12px;
  font-weight: 600;
  color: #475569;
}
.extra-text,
.extra-empty {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: #334155;
}
.modal-expand-btn {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #ffffff;
  display: grid;
  place-items: center;
  cursor: pointer;
  opacity: 0.9;
  transition: opacity 150ms ease;
}
.modal-expand-btn:hover {
  opacity: 1;
}
.modal-expand-btn .material-symbols-outlined {
  font-size: 22px;
  transition: transform 200ms ease;
}
.modal-expand-btn .material-symbols-outlined.rotated {
  transform: rotate(180deg);
}
</style>
