<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import type { AppLink } from '../../types/itab'
import { useItabStore } from '../../stores/itab'

const itabStore = useItabStore()

const props = defineProps<{
  link: AppLink
  layoutSize: string
}>()

const fallbackUrls: Record<string, string> = {
  aliyun: 'https://www.aliyun.com/',
  baidu: 'https://www.baidu.com/',
  baiduyun: 'https://pan.baidu.com/',
  bilibili: 'https://www.bilibili.com/',
  bing: 'https://www.bing.com/',
  canva: 'https://www.canva.com/',
  chatgpt: 'https://chatgpt.com/',
  deepl: 'https://www.deepl.com/translator',
  dingtalk: 'https://www.dingtalk.com/',
  douban: 'https://www.douban.com/',
  douyin: 'https://www.douyin.com/',
  feishu: 'https://www.feishu.cn/',
  figma: 'https://www.figma.com/',
  gitee: 'https://gitee.com/',
  github: 'https://github.com/',
  google: 'https://www.google.com/',
  iconfont: 'https://www.iconfont.cn/',
  jd: 'https://www.jd.com/',
  juejin: 'https://juejin.cn/',
  mdn: 'https://developer.mozilla.org/',
  minecraft: 'https://www.minecraft.net/',
  netease_music: 'https://music.163.com/',
  notion: 'https://www.notion.so/',
  npm: 'https://www.npmjs.com/',
  qqmusic: 'https://y.qq.com/',
  stackoverflow: 'https://stackoverflow.com/',
  steam: 'https://store.steampowered.com/',
  taobao: 'https://www.taobao.com/',
  tencent_cloud: 'https://cloud.tencent.com/',
  v2ex: 'https://www.v2ex.com/',
  vscode: 'https://code.visualstudio.com/',
  weibo: 'https://weibo.com/',
  weread: 'https://weread.qq.com/',
  wikipedia: 'https://www.wikipedia.org/',
  wikicn: 'https://zh.wikipedia.org/',
  xiaohongshu: 'https://www.xiaohongshu.com/',
  zhihu: 'https://www.zhihu.com/',
}

const targetUrl = computed(() => props.link.url ?? fallbackUrls[props.link.id])
const pointerStart = shallowRef<{ x: number; y: number } | null>(null)
const hasDragged = shallowRef(false)

const dragClickThreshold = 6

function getPointerDistance(event: MouseEvent | PointerEvent) {
  if (!pointerStart.value) {
    return 0
  }

  return Math.hypot(event.clientX - pointerStart.value.x, event.clientY - pointerStart.value.y)
}

function handlePointerDown(event: PointerEvent) {
  pointerStart.value = {
    x: event.clientX,
    y: event.clientY,
  }
  hasDragged.value = false
}

function handlePointerMove(event: PointerEvent) {
  if (getPointerDistance(event) > dragClickThreshold) {
    hasDragged.value = true
  }
}

function openLink(event: MouseEvent) {
  const isDragClick = hasDragged.value || getPointerDistance(event) > dragClickThreshold
  pointerStart.value = null
  hasDragged.value = false

  if (isDragClick) {
    event.preventDefault()
    event.stopPropagation()
    return
  }

  if (props.link.isAdd || !targetUrl.value) {
    return
  }
 
  window.open(targetUrl.value, itabStore.settings.newTabIcon ? '_blank' : '_self', 'noopener,noreferrer')
}

const emit = defineEmits<{
  (e: 'add-component'): void
  (e: 'add-url'): void
}>()
</script>
 
<template>
  <div
    class="app-link-container"
    :class="{ 'has-hover-menu': link.isAdd }"
  >
    <button
      class="app-link"
      :class="`app-link-${layoutSize}`"
      type="button"
      :title="link.isAdd ? '' : (targetUrl ? `${link.label} - ${targetUrl}` : link.label)"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @click="openLink"
      :style="{ '--icon-unit-size': `${itabStore.settings.iconSize}px` }"
    >
      <span
        class="app-icon"
        :class="[link.className, { 'app-icon-add': link.isAdd }]"
        :title="link.label"
        :style="{ 
          '--icon-bg-color': link.imageBgColor ?? 'transparent', 
          '--icon-fit': link.imageFit ?? 'contain',
          borderRadius: itabStore.settings.iconStyle === 'circle' ? '50%' : `${itabStore.settings.iconRadius}px`,
          opacity: itabStore.settings.iconOpacity
        }"
      >
        <img
          v-if="link.image"
          class="app-item-img mask-100"
          :alt="link.label"
          :src="link.image"
          draggable="false"
        />
        <span v-else-if="link.symbol" class="material-symbols-outlined">{{ link.symbol }}</span>
        <span v-else class="icon-text">{{ link.iconText }}</span>
      </span>
      <span 
        v-if="itabStore.settings.showIconName"
        class="app-label" 
        :class="{ 'app-label-muted': link.isAdd }"
        :style="{
          fontSize: `${itabStore.settings.iconTextSize}px`,
          color: itabStore.settings.iconNameColor
        }"
      >{{ link.label }}</span>
    </button>

    <!-- Hover menu for Add button -->
    <div v-if="link.isAdd" class="add-hover-menu" @pointerdown.stop @mousedown.stop>
      <button class="add-menu-item" type="button" @click.stop.prevent="emit('add-component')">
        <span class="material-symbols-outlined menu-item-icon">widgets</span>
        <span>添加组件</span>
      </button>
      <button class="add-menu-item" type="button" @click.stop.prevent="emit('add-url')">
        <span class="material-symbols-outlined menu-item-icon">link</span>
        <span>添加网址</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.app-link {
  position: relative;
  display: grid;
  place-items: center;
  --icon-radius: 18.4px;
  --tile-scale: 0.9;
  --icon-unit-size: 88px;
  --grid-row-gap: 32px;
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --icon-base-w: var(--icon-unit-size);
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-unit-size) + var(--grid-row-gap)) + var(--icon-w));
  width: 100%;
  height: 100%;
  min-width: 0;
  border: 0;
  padding: 0;
  background: transparent;
  color: #fff;
  cursor: pointer;
}

.app-link::before {
  display: block;
  width: var(--icon-w);
  height: var(--icon-w);
  content: '';
  grid-area: 1 / 1;
}

.app-icon {
  position: relative;
  display: grid;
  grid-area: 1 / 1;
  width: var(--icon-w);
  height: var(--icon-w);
  aspect-ratio: 1;
  min-height: 0;
  place-items: center;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--icon-radius);
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  overflow: hidden;
  list-style: none;
  list-style-type: none;
  pointer-events: auto;
  user-select: none;
  vertical-align: baseline;
  filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.22));
  transition:
    transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1),
    filter 260ms ease;
}

.app-item-img {
  display: block;
  width: 100%;
  height: 100%;
  background-color: var(--icon-bg-color);
  object-fit: var(--icon-fit);
  pointer-events: none;
  user-select: none;
}

.mask-100 {
  border-radius: inherit;
}

.app-link-1x2 .app-icon,
.app-link-2x1 .app-icon,
.app-link-2x2 .app-icon,
.app-link-2x4 .app-icon {
  border-radius: 24px;
}

.app-link-1x2 .app-icon {
  width: var(--widget-w-2) !important;
  height: var(--icon-w) !important;
  aspect-ratio: auto;
}

.app-link-2x1 .app-icon {
  width: var(--icon-w) !important;
  height: var(--widget-h-2) !important;
  aspect-ratio: auto;
}

.app-link-2x2 .app-icon {
  width: var(--widget-w-2) !important;
  height: var(--widget-h-2) !important;
  aspect-ratio: auto;
}

.app-link-2x4 .app-icon {
  width: var(--widget-w-4) !important;
  height: var(--widget-h-2) !important;
  aspect-ratio: auto;
}

.app-link-1x1 .app-icon {
  border-radius: 0;
  mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'%3E%3Cpath d='M 50,0 L 74.5,0 C 88.5,0 100,11.5 100,25.5 L 100,74.5 C 100,88.5 88.5,100 74.5,100 L 25.5,100 C 11.5,100 0,88.5 0,74.5 L 0,25.5 C 0,11.5 11.5,0 25.5,0 Z'/%3E%3C/svg%3E");
  mask-size: contain;
  mask-repeat: no-repeat;
}

.app-link:hover .app-icon {
  transform: scale(1.05);
  filter: drop-shadow(0 10px 22px rgba(0, 0, 0, 0.28)) saturate(1.12);
}

.app-label {
  position: absolute;
  top: calc(100% + 0px);
  left: 50%;
  width: max-content;
  max-width: calc(100% + 32px);
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.92);
  font-size: 11.2px;
  font-weight: 700;
  line-height: 17.6px;
  text-overflow: ellipsis;
  transform: translateX(-50%);
  white-space: nowrap;
}

.app-link:hover .app-label {
  color: #fff;
}

.app-label-muted {
  color: rgba(255, 255, 255, 0.42);
}

.icon-text {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  font-size: 24px;
  font-weight: 800;
  line-height: 1;
}

.app-link-1x2 .icon-text,
.app-link-2x1 .icon-text,
.app-link-2x2 .icon-text,
.app-link-2x4 .icon-text {
  font-size: 34px;
}

.app-link-1x2 .material-symbols-outlined,
.app-link-2x1 .material-symbols-outlined,
.app-link-2x2 .material-symbols-outlined,
.app-link-2x4 .material-symbols-outlined {
  font-size: 46px;
}

.material-symbols-outlined {
  font-size: 36px;
  font-variation-settings: 'FILL' 0, 'wght' 350, 'GRAD' 0, 'opsz' 32;
}

.icon-bilibili {
  background: linear-gradient(145deg, #f73886, #d91562);
}

.icon-image {
  background: var(--icon-bg-color);
}

.icon-resource {
  background: #f7fbf8;
  color: #0f172a;
}

.icon-resource .icon-text {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 4px;
  background: linear-gradient(145deg, #0b1324, #02050a);
  color: #42d0ff;
  font-size: 15px;
}

.icon-zhihu {
  background: #2563eb;
}

.icon-weread {
  background: #38bdf8;
}

.icon-shell {
  background: #facc15;
  color: #1f2937;
}

.icon-emoji {
  background: linear-gradient(145deg, #111827, #000);
  font-size: 28px;
}

.icon-2048 {
  border: 0;
  border-radius: var(--icon-radius);
  background:
    radial-gradient(circle at 28% 16%, rgba(255, 255, 255, 0.42) 0 12%, transparent 34%),
    radial-gradient(circle at 76% 88%, rgba(196, 57, 18, 0.55) 0 26%, transparent 56%),
    linear-gradient(145deg, #ffb44f 0%, #ff7a1a 48%, #e84d22 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.42),
    inset 0 -12px 24px rgba(156, 44, 16, 0.2),
    0 0 5px #0000001a;
}

.icon-2048::before {
  position: absolute;
  inset: 8px 10px auto;
  height: 26px;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.52), rgba(255, 255, 255, 0));
  content: '';
  filter: blur(4px);
}

.icon-2048::after {
  position: absolute;
  inset: 1px;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.2);
  content: '';
  pointer-events: none;
}

.icon-2048 .icon-text {
  position: relative;
  z-index: 1;
  font-size: 24px;
  font-weight: 900;
  letter-spacing: 0;
  text-shadow:
    0 1px 0 rgba(255, 255, 255, 0.18),
    0 5px 14px rgba(108, 34, 9, 0.28);
}

.app-link-1x2 .icon-2048 .icon-text,
.app-link-2x1 .icon-2048 .icon-text,
.app-link-2x2 .icon-2048 .icon-text,
.app-link-2x4 .icon-2048 .icon-text {
  font-size: 34px;
}

.icon-movie {
  background: #3f352f;
  color: #e7ddd3;
}

.icon-garden {
  background: linear-gradient(145deg, #0a0f14, #000);
  color: #ff62dc;
}

.icon-cax {
  background: #fff;
  color: #ea580c;
}

.icon-add {
  border-style: dashed;
  border-color: rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.07);
  color: rgba(255, 255, 255, 0.48);
}

/* Hover Menu Styles */
.app-link-container {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.add-hover-menu {
  position: absolute;
  left: calc(100% - 10px); /* Position on the right side */
  top: 50%;
  transform: translateY(-50%) translateX(-10px);
  display: flex;
  flex-direction: column;
  background: rgba(30, 41, 59, 0.85);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 6px;
  min-width: 120px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.3);
  z-index: 99;
  opacity: 0;
  pointer-events: none;
  transition: opacity 200ms ease, transform 200ms cubic-bezier(0.16, 1, 0.3, 1);
}

.app-link-container.has-hover-menu:hover .add-hover-menu {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(-50%) translateX(0);
}

/* Provide invisible bridge for mouse to traverse from icon to menu on the right */
.app-link-container.has-hover-menu::after {
  content: '';
  position: absolute;
  left: calc(100% - 15px);
  top: 0;
  bottom: 0;
  width: 25px;
  pointer-events: none;
}
.app-link-container.has-hover-menu:hover::after {
  pointer-events: auto;
}

.add-menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 12px;
  background: transparent;
  border: 0;
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  white-space: nowrap;
  transition: background 150ms ease, color 150ms ease;
}

.add-menu-item:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.menu-item-icon {
  font-size: 18px !important;
  color: rgba(255, 255, 255, 0.6);
}

.add-menu-item:hover .menu-item-icon {
  color: #a0d0cb;
}
</style>
