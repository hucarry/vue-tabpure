<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import type { AppLink } from '../../types/itab'
import { useItabStore } from '../../stores/itab'
import WebsiteIcon from './WebsiteIcon.vue'
import { isKnownMaterialIcon } from '../../data/materialIconNames'
import { websiteUrl } from '../../data/websites'
import { safeOpenUrl } from '../../utils/url'

const itabStore = useItabStore()

const props = withDefaults(
  defineProps<{
    link?: AppLink | null
    layoutSize?: string
    selected?: boolean
  }>(),
  {
    link: null,
    layoutSize: '1x1',
  },
)

const safeLink = computed<AppLink>(() => {
  return (
    props.link ?? {
      id: 'app',
      label: '应用',
      className: 'icon-image',
      iconText: '应',
    }
  )
})

const targetUrl = computed(() => websiteUrl(safeLink.value))
const containerRef = shallowRef<HTMLElement | null>(null)
const flipLeft = shallowRef(false)
const pointerStart = shallowRef<{ x: number; y: number } | null>(null)
const hasDragged = shallowRef(false)

function updateMenuDirection() {
  if (!safeLink.value.isAdd || !containerRef.value) return
  const rect = containerRef.value.getBoundingClientRect()
  const stageRight =
    containerRef.value.closest('.tab-stage')?.getBoundingClientRect().right ?? window.innerWidth
  flipLeft.value = rect.right + 132 > stageRight
}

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

  if (safeLink.value.isAdd) {
    emit('add-url')
    return
  }
  if (itabStore.isEditingHomepage || event.ctrlKey || event.metaKey) {
    emit('select', safeLink.value.id)
    return
  }
  if (safeLink.value.children) {
    emit('folder', safeLink.value.id)
    return
  }
  if (!targetUrl.value) {
    return
  }

  safeOpenUrl(targetUrl.value, itabStore.settings.newTabIcon ? '_blank' : '_self')
}

const emit = defineEmits<{
  (e: 'add-component'): void
  (e: 'add-url'): void
  (e: 'select', id: string): void
  (e: 'folder', id: string): void
}>()
</script>

<template>
  <div
    ref="containerRef"
    class="app-link-container"
    :class="{ 'has-hover-menu': safeLink.isAdd, 'flip-left': safeLink.isAdd && flipLeft }"
    @mouseenter="updateMenuDirection"
    @focusin="updateMenuDirection"
  >
    <button
      data-drag-handle
      class="app-link"
      :class="[`app-link-${layoutSize}`, { 'is-selected': selected }]"
      :aria-label="safeLink.label"
      :aria-pressed="itabStore.isEditingHomepage && !safeLink.isAdd ? selected : undefined"
      type="button"
      :title="safeLink.isAdd ? '' : targetUrl ? `${safeLink.label} - ${targetUrl}` : safeLink.label"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @click="openLink"
    >
      <span
        class="app-icon"
        :class="[
          safeLink.image && !safeLink.children ? 'icon-image' : safeLink.className,
          {
            'app-icon-add': safeLink.isAdd,
            'is-circle': itabStore.settings.iconStyle === 'circle' && layoutSize === '1x1',
          },
        ]"
        :title="safeLink.label"
        :style="{
          '--icon-bg-color': safeLink.imageBgColor ?? 'transparent',
          '--icon-corner-shape':
            itabStore.settings.iconStyle === 'circle' && layoutSize === '1x1'
              ? 'round'
              : 'squircle',
          '--icon-radius-target': `var(--widget-radius-${layoutSize})`,
          opacity: itabStore.settings.iconOpacity,
        }"
      >
        <span v-if="safeLink.children" class="folder-preview">
          <WebsiteIcon
            v-for="child in safeLink.children.slice(0, 4)"
            :key="child.id"
            :image="child.image"
            :image-fit="child.imageFit"
            :image-bg-color="child.imageBgColor || '#526387'"
            :label="child.label"
            :icon-text="child.iconText"
            :symbol="child.symbol"
          />
        </span>
        <WebsiteIcon
          v-else-if="safeLink.image"
          :image="safeLink.image"
          :image-fit="safeLink.imageFit"
          :image-bg-color="safeLink.imageBgColor"
          :label="safeLink.label"
          :icon-text="safeLink.iconText"
          :symbol="safeLink.symbol"
        />
        <span
          v-else-if="safeLink.symbol && isKnownMaterialIcon(safeLink.symbol)"
          class="material-symbols-outlined"
          >{{ safeLink.symbol }}</span
        >
        <span v-else class="icon-text">{{ safeLink.iconText || safeLink.label.slice(0, 1) }}</span>
      </span>
      <span
        v-if="itabStore.isEditingHomepage && !safeLink.isAdd"
        class="selection-mark"
        aria-hidden="true"
        >{{ selected ? '✓' : '' }}</span
      >
      <span
        v-if="itabStore.settings.showIconName"
        class="app-label"
        :class="{ 'app-label-muted': safeLink.isAdd }"
        :style="{
          fontSize: `${itabStore.settings.iconTextSize}px`,
          color: itabStore.settings.iconNameColor,
        }"
        >{{ safeLink.label }}</span
      >
    </button>

    <!-- Hover menu for Add button -->
    <div
      v-if="safeLink.isAdd"
      data-no-drag
      class="add-hover-menu"
      @pointerdown.stop
      @mousedown.stop
    >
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
  place-items: start;
  --icon-radius: 18.4px;
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
  width: 100%;
  height: 100%;
  min-width: 0;
  border: 0;
  padding: 0;
  background: transparent;
  color: #fff;
  cursor: pointer;
  touch-action: none;
}

.app-link::before {
  display: block;
  width: var(--tile-w);
  height: var(--tile-h);
  content: '';
  grid-area: 1 / 1;
}

.app-icon {
  position: relative;
  display: grid;
  grid-area: 1 / 1;
  width: var(--tile-w);
  height: var(--tile-h);
  aspect-ratio: 1;
  min-height: 0;
  place-items: center;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--icon-radius-target, var(--icon-radius));
  corner-shape: var(--icon-corner-shape, squircle);
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  overflow: hidden;
  isolation: isolate;
  list-style: none;
  list-style-type: none;
  pointer-events: auto;
  user-select: none;
  vertical-align: baseline;
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.24);
  transform-origin: center center;
  transition:
    transform 240ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 240ms ease,
    filter 240ms ease;
}

.app-link-1x2 .app-icon,
.app-link-2x1 .app-icon,
.app-link-2x2 .app-icon,
.app-link-2x4 .app-icon {
  aspect-ratio: auto;
}

.app-link-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
}

.app-link-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.app-link-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.app-link-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
  --label-center-x: calc(var(--tile-w) / 2);
}

.app-link-1x1 .app-icon {
  aspect-ratio: auto;
}

.app-link:hover .app-icon {
  transform: translateY(-2px) scale(1.045);
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.3);
  filter: saturate(1.08);
}

@supports not (corner-shape: squircle) {
  .app-icon:not(.is-circle) {
    border-radius: min(var(--icon-radius-target, var(--icon-radius)), calc(var(--tile-w) * 0.225));
  }
}

.app-link:active .app-icon {
  transform: translateY(0) scale(0.97);
}

.app-label {
  position: absolute;
  top: calc(var(--tile-h) + var(--app-icon-label-gap, 6px));
  left: var(--label-center-x);
  width: max-content;
  max-width: calc(100% + 32px);
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.94);
  font-size: 11.2px;
  font-weight: 700;
  line-height: 17.6px;
  text-overflow: ellipsis;
  text-shadow:
    0 1px 3px rgba(0, 0, 0, 0.45),
    0 0 1px rgba(0, 0, 0, 0.3);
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
  font-variation-settings:
    'FILL' 0,
    'wght' 350,
    'GRAD' 0,
    'opsz' 32;
}

.icon-bilibili {
  background: linear-gradient(145deg, #f73886, #d91562);
}

.icon-image {
  background: var(--icon-bg-color);
}

.icon-resource {
  background: linear-gradient(160deg, #ffffff, #e2e8f0);
  color: #0f172a;
}

.icon-resource .icon-text {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 8px;
  background: linear-gradient(145deg, #0b1324, #02050a);
  color: #42d0ff;
  font-size: 15px;
}

.icon-zhihu {
  background: linear-gradient(145deg, #3b82f6, #1d4ed8);
}

.icon-weread {
  background: linear-gradient(145deg, #38bdf8, #0284c7);
}

.icon-shell {
  background: linear-gradient(145deg, #fde047, #eab308);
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
  justify-content: flex-start;
  align-items: flex-start;
}

.add-hover-menu {
  position: absolute;
  left: calc(100% - 10px); /* Position on the right side */
  top: 50%;
  transform: translateY(-50%) translateX(-10px);
  display: flex;
  flex-direction: column;
  background: rgba(246, 247, 250, 0.9);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.75);
  border-radius: 12px;
  padding: 6px;
  min-width: 120px;
  box-shadow:
    0 10px 25px -5px rgba(0, 0, 0, 0.16),
    0 8px 10px -6px rgba(0, 0, 0, 0.12);
  z-index: 99;
  opacity: 0;
  pointer-events: none;
  transition:
    opacity 200ms ease,
    transform 200ms cubic-bezier(0.16, 1, 0.3, 1);
}

.app-link-container.has-hover-menu.flip-left .add-hover-menu {
  left: auto;
  right: calc(100% + 4px);
  transform: translateY(-50%) translateX(10px);
}
.app-link-container.has-hover-menu.flip-left:hover .add-hover-menu,
.app-link-container.has-hover-menu.flip-left:focus-within .add-hover-menu {
  transform: translateY(-50%) translateX(0);
}
.app-link-container.has-hover-menu.flip-left::after {
  left: auto;
  right: calc(100% - 8px);
}

.app-link-container.has-hover-menu:hover .add-hover-menu {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(-50%) translateX(0);
}

.app-link-container.has-hover-menu:focus-within .add-hover-menu {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(-50%) translateX(0);
}

.app-link-container.has-hover-menu:hover .add-menu-item {
  pointer-events: auto;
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
  color: #1f2937;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background 150ms ease,
    color 150ms ease;
}

.add-menu-item:hover {
  background: rgba(0, 0, 0, 0.06);
  color: #111827;
}

.menu-item-icon {
  font-size: 18px !important;
  color: #374151;
}

.add-menu-item:hover .menu-item-icon {
  color: #2563eb;
}

@media (max-width: 720px) {
  .add-hover-menu {
    top: calc(100% + 8px);
    right: 0;
    left: auto;
    transform: translateY(-6px);
  }

  .app-link-container.has-hover-menu:hover .add-hover-menu,
  .app-link-container.has-hover-menu:focus-within .add-hover-menu {
    opacity: 1;
    pointer-events: auto;
    transform: translateY(0);
  }

  .add-menu-item {
    min-height: 44px;
  }
}
.folder-preview {
  display: grid;
  grid-template: repeat(2, minmax(0, 1fr)) / repeat(2, minmax(0, 1fr));
  width: 100%;
  height: 100%;
  padding: 10%;
  box-sizing: border-box;
  gap: 6%;
  background: #ffffff40;
  backdrop-filter: blur(12px);
  font-weight: 600;
}
.folder-preview .site-icon {
  --icon-w: 100%;
  border-radius: 25%;
  font-size: 12px;
}
.folder-preview :deep(.material-symbols-outlined) {
  font-size: 16px;
}
.selection-mark {
  position: absolute;
  top: -5px;
  left: -5px;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid #fff;
  background: #11182788;
  color: white;
  font-weight: bold;
  font-size: 14px;
  z-index: 2;
}
.is-selected .selection-mark {
  background: #2563eb;
}
.is-selected .app-icon {
  outline: 3px solid #93c5fd;
  outline-offset: 3px;
}
</style>
