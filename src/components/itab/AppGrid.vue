<script setup lang="ts">
import type { AppLink } from '../../types/itab'
import { computed, onMounted, onUnmounted, shallowRef } from 'vue'
import { isKnownMaterialIcon } from '../../data/materialIconNames'

defineProps<{
  links: AppLink[]
}>()

type IconLayoutSize = '1x1' | '1x2' | '2x1' | '2x2' | '2x4'

interface IconContextMenu {
  linkId: string
  x: number
  y: number
}

const layoutOptions: IconLayoutSize[] = ['1x1', '1x2', '2x1', '2x2', '2x4']
const iconSizes = shallowRef<Record<string, IconLayoutSize>>({})
const contextMenu = shallowRef<IconContextMenu | null>(null)

const activeIconSize = computed(() => {
  if (!contextMenu.value) {
    return '1x1'
  }

  return iconSizes.value[contextMenu.value.linkId] ?? '1x1'
})

function getIconSize(linkId: string) {
  return iconSizes.value[linkId] ?? '1x1'
}

function openContextMenu(event: MouseEvent, link: AppLink) {
  if (link.isAdd) {
    return
  }

  contextMenu.value = {
    linkId: link.id,
    x: event.clientX,
    y: event.clientY,
  }
}

function setIconSize(size: IconLayoutSize) {
  if (!contextMenu.value) {
    return
  }

  iconSizes.value = {
    ...iconSizes.value,
    [contextMenu.value.linkId]: size,
  }
  contextMenu.value = null
}

function closeContextMenu() {
  contextMenu.value = null
}

function closeContextMenuOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeContextMenu()
  }
}

function handleLinkKeydown(event: KeyboardEvent, index: number, link: AppLink) {
  const grid = (event.currentTarget as HTMLElement).parentElement
  if (!grid) return

  const buttons = Array.from(grid.querySelectorAll<HTMLButtonElement>('.app-link'))
  const total = buttons.length
  if (total === 0) return

  let targetIndex = -1

  if (event.key === 'ArrowRight') {
    targetIndex = (index + 1) % total
  } else if (event.key === 'ArrowLeft') {
    targetIndex = (index - 1 + total) % total
  } else if (event.key === 'ArrowDown') {
    targetIndex = Math.min(index + 6, total - 1)
  } else if (event.key === 'ArrowUp') {
    targetIndex = Math.max(index - 6, 0)
  } else if (event.key === ' ' || event.key === 'Enter') {
    if (!link.isAdd && event.shiftKey) {
      event.preventDefault()
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
      contextMenu.value = {
        linkId: link.id,
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      }
    }
  }

  if (targetIndex !== -1 && targetIndex !== index) {
    event.preventDefault()
    buttons[targetIndex]?.focus()
  }
}

onMounted(() => {
  window.addEventListener('click', closeContextMenu)
  window.addEventListener('resize', closeContextMenu)
  window.addEventListener('keydown', closeContextMenuOnEscape)
})

onUnmounted(() => {
  window.removeEventListener('click', closeContextMenu)
  window.removeEventListener('resize', closeContextMenu)
  window.removeEventListener('keydown', closeContextMenuOnEscape)
})
</script>

<template>
  <div class="app-grid" aria-label="应用列表" role="grid">
    <button
      v-for="(link, index) in links"
      :key="link.id"
      class="app-link"
      :class="`app-link-${getIconSize(link.id)}`"
      type="button"
      tabindex="0"
      :aria-label="link.label"
      @keydown="handleLinkKeydown($event, index, link)"
      @contextmenu.prevent.stop="openContextMenu($event, link)"
    >
      <span class="app-icon" :class="[link.className, { 'app-icon-add': link.isAdd }]">
        <span
          v-if="link.symbol && isKnownMaterialIcon(link.symbol)"
          class="material-symbols-outlined"
          >{{ link.symbol }}</span
        >
        <span v-else class="icon-text">{{ link.iconText || link.label.slice(0, 1) }}</span>
      </span>
      <span class="app-label" :class="{ 'app-label-muted': link.isAdd }">{{ link.label }}</span>
    </button>

    <div
      v-if="contextMenu"
      class="itab-context-menu"
      :style="{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }"
      role="menu"
      @click.stop
      @contextmenu.prevent
    >
      <div class="context-menu-title">
        <span class="material-symbols-outlined">dashboard</span>
        <span>布局</span>
      </div>
      <div class="layout-size-list">
        <button
          v-for="option in layoutOptions"
          :key="option"
          class="layout-size-button"
          :class="{ 'layout-size-button-active': option === activeIconSize }"
          type="button"
          role="menuitem"
          @click="setIconSize(option)"
        >
          {{ option }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-grid {
  --grid-icon-size: 76px;
  --grid-label-gap: 11px;
  --grid-label-height: 22px;
  --grid-row-gap: 46px;
  --grid-column-gap: 54px;

  position: relative;
  display: grid;
  grid-template-columns: repeat(6, minmax(96px, 1fr));
  grid-auto-rows: var(--grid-icon-size);
  align-content: start;
  gap: var(--grid-row-gap) var(--grid-column-gap);
  width: 100%;
  height: 100%;
  padding-top: 10px;
  padding-bottom: calc(var(--grid-label-gap) + var(--grid-label-height));
}

.app-link {
  display: grid;
  min-width: 96px;
  height: calc(100% + var(--grid-label-gap) + var(--grid-label-height));
  grid-template-rows: minmax(0, 1fr) var(--grid-label-height);
  justify-items: center;
  align-items: start;
  row-gap: var(--grid-label-gap);
  padding: 0;
  border: 0;
  background: transparent;
  color: #fff;
  cursor: pointer;
  outline: none;
  border-radius: 16px;
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;
}

.app-link:focus-visible {
  outline: 2px solid rgba(59, 130, 246, 0.9);
  outline-offset: 4px;
}

.app-link-1x2 {
  grid-row: span 2;
}

.app-link-2x1,
.app-link-2x2,
.app-link-2x4 {
  grid-column: span 2;
}

.app-link-2x2 {
  grid-row: span 2;
}

.app-link-2x4 {
  grid-row: span 4;
}

.app-link-1x2 .app-icon,
.app-link-2x1 .app-icon,
.app-link-2x2 .app-icon,
.app-link-2x4 .app-icon {
  width: min(100%, calc(var(--grid-icon-size) * 2 + var(--grid-column-gap)));
  height: 100%;
  min-height: var(--grid-icon-size);
}

.app-link-1x2 .app-icon {
  width: var(--grid-icon-size);
  height: 100%;
}

.app-link-2x1 .app-icon {
  height: var(--grid-icon-size);
}

.app-link-2x2 .app-icon {
  height: 100%;
}

.app-link-2x4 .app-icon {
  height: 100%;
}

.app-icon {
  position: relative;
  display: grid;
  width: var(--grid-icon-size);
  height: var(--grid-icon-size);
  place-items: center;
  border-radius: 22px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #fff;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18);
  transition:
    transform 260ms ease,
    filter 260ms ease,
    backdrop-filter 260ms ease;
}

.app-link:hover .app-icon {
  transform: scale(1.1);
  filter: saturate(1.12);
  backdrop-filter: blur(60px) saturate(150%);
}

.app-label {
  width: 100%;
  height: var(--grid-label-height);
  overflow: hidden;
  color: rgba(255, 255, 255, 0.82);
  font-size: 14px;
  font-weight: 500;
  line-height: var(--grid-label-height);
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-link:hover .app-label {
  color: #fff;
}

.app-label-muted {
  color: rgba(255, 255, 255, 0.42);
}

.icon-text {
  font-size: 22px;
  font-weight: 800;
  line-height: 1;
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
  border-radius: 24px;
  background:
    radial-gradient(circle at 28% 16%, rgba(255, 255, 255, 0.42) 0 12%, transparent 34%),
    radial-gradient(circle at 76% 88%, rgba(196, 57, 18, 0.55) 0 26%, transparent 56%),
    linear-gradient(145deg, #ffb44f 0%, #ff7a1a 48%, #e84d22 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.42),
    inset 0 -12px 24px rgba(156, 44, 16, 0.2),
    0 14px 28px rgba(200, 72, 18, 0.22),
    0 10px 30px rgba(0, 0, 0, 0.18);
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
  font-size: 21px;
  font-weight: 900;
  letter-spacing: 0;
  text-shadow:
    0 1px 0 rgba(255, 255, 255, 0.18),
    0 5px 14px rgba(108, 34, 9, 0.28);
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

@media (max-width: 1120px) {
  .app-grid {
    grid-template-columns: repeat(4, minmax(96px, 1fr));
  }
}

@media (max-width: 720px) {
  .app-grid {
    --grid-icon-size: 68px;
    --grid-row-gap: 28px;
    --grid-column-gap: 22px;

    grid-template-columns: repeat(2, minmax(88px, 1fr));
  }

  .app-link {
    min-width: 88px;
  }

  .app-link-2x1,
  .app-link-2x2,
  .app-link-2x4 {
    grid-column: span 1;
  }
}
</style>
