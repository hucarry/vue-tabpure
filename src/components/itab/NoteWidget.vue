<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
}>()

const title = '备忘录'
const dateText = ref(localStorage.getItem('itab-note-date') || '2026-06-03')
const contentText = ref(localStorage.getItem('itab-note-content') || '双击卡片即可编辑备忘内容')

const isEditing = ref(false)

const isTitleOnly = computed(() => props.layoutSize === '1x1' || props.layoutSize === '1x2')
const isNarrowTall = computed(() => props.layoutSize === '2x1')

const dateLabel = computed(() => {
  if (isNarrowTall.value) {
    return dateText.value.length > 10 ? dateText.value.slice(0, 8) + '...' : dateText.value
  }
  return dateText.value
})

const contentLabel = computed(() => {
  if (isNarrowTall.value) {
    return contentText.value.length > 7 ? contentText.value.slice(0, 5) + '...' : contentText.value
  }
  return contentText.value
})

function saveNote() {
  isEditing.value = false
  localStorage.setItem('itab-note-date', dateText.value)
  localStorage.setItem('itab-note-content', contentText.value)
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey) {
    saveNote()
  }
}
</script>

<template>
  <div class="note-widget-shell" :class="`note-widget-shell-${layoutSize}`">
    <article class="note-widget" :class="`note-widget-${layoutSize}`" :aria-label="title">
      <header class="note-title-bar">
        <h2>{{ title }}</h2>
      </header>

      <div class="note-body" @dblclick="isEditing = true">
        <span class="note-rule"></span>
        <span class="note-rule"></span>

        <template v-if="!isTitleOnly">
          <input
            v-if="isEditing"
            v-model="dateText"
            class="note-input note-row-date"
            placeholder="日期"
            @blur="saveNote"
            @keydown="handleKeydown"
          />
          <p v-else class="note-row note-row-date">{{ dateLabel }}</p>

          <textarea
            v-if="isEditing"
            v-model="contentText"
            class="note-textarea note-row-content"
            placeholder="备忘内容"
            @blur="saveNote"
            @keydown="handleKeydown"
          />
          <p v-else class="note-row note-row-content">{{ contentLabel }}</p>
        </template>
      </div>
    </article>

    <span class="note-widget-label">{{ title }}</span>
  </div>
</template>

<style scoped>
.note-widget-shell {
  --tile-scale: 0.9;
  --icon-unit-size: 88px;
  --icon-base-w: var(--icon-unit-size);
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --col-w: calc((100cqw - (var(--col-num) - 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-unit-size) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-4: calc(3 * (var(--icon-unit-size) + var(--grid-row-gap)) + var(--icon-w));

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
}

.note-widget {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  border: 0;
  border-radius: 32px;
  background: rgba(203, 220, 210, 0.82);
  color: #51675f;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    0 20px 48px rgba(0, 0, 0, 0.12);
  transition:
    filter 220ms ease,
    transform 220ms ease;
}

.note-widget:hover {
  filter: saturate(1.05);
  transform: scale(1.02);
}

.note-widget-label {
  position: absolute;
  top: calc(100% + 0px);
  left: 50%;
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

.note-title-bar {
  display: grid;
  flex: 0 0 auto;
  height: 68px;
  place-items: center;
  background: linear-gradient(135deg, #c3c35d 0%, #d8ae33 100%);
  color: rgba(218, 238, 225, 0.9);
}

.note-title-bar h2 {
  margin: 0;
  max-width: 100%;
  overflow: hidden;
  padding: 0 12px;
  font-size: 38px;
  font-weight: 800;
  letter-spacing: 0;
  line-height: 1.1;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-body {
  position: relative;
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  padding: 20px 18px;
  background: linear-gradient(135deg, rgba(198, 224, 216, 0.92), rgba(205, 210, 192, 0.88));
}

.note-rule {
  position: absolute;
  right: 0;
  left: 0;
  height: 1px;
  background: rgba(78, 102, 94, 0.11);
}

.note-rule:nth-child(1) {
  top: 34%;
}

.note-rule:nth-child(2) {
  top: 66%;
}

.note-row {
  position: relative;
  z-index: 1;
  margin: 0;
  overflow: hidden;
  color: #51675f;
  font-size: 21px;
  font-weight: 500;
  letter-spacing: 0;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-row-content {
  margin-top: 30px;
}

.note-widget-1x1 {
  width: var(--icon-w) !important;
  min-width: var(--icon-w);
  height: var(--icon-w) !important;
  min-height: var(--icon-w);
  border-radius: 18.4px;
}

.note-widget-1x1 .note-title-bar {
  height: 28px;
}

.note-widget-1x1 .note-title-bar h2 {
  font-size: 15px;
}

.note-widget-1x1 .note-body {
  padding: 0;
}

.note-widget-1x2 {
  width: var(--widget-w-2) !important;
  height: var(--icon-w) !important;
  border-radius: 28px;
}

.note-widget-1x2 .note-title-bar {
  height: 56px;
}

.note-widget-1x2 .note-title-bar h2 {
  font-size: 21px;
}

.note-widget-1x2 .note-body {
  padding: 0;
}

.note-widget-2x1 {
  width: var(--icon-w) !important;
  height: var(--widget-h-2) !important;
  border-radius: 30px;
}

.note-widget-2x1 .note-title-bar {
  height: 72px;
}

.note-widget-2x1 .note-title-bar h2 {
  font-size: 28px;
}

.note-widget-2x1 .note-body {
  padding: 18px 12px;
}

.note-widget-2x1 .note-row {
  font-size: 18px;
}

.note-widget-2x1 .note-row-content {
  margin-top: 32px;
}

.note-widget-2x2 {
  width: var(--widget-w-2) !important;
  height: var(--widget-h-2) !important;
  border-radius: 32px;
}

.note-widget-2x4 {
  width: var(--widget-w-4) !important;
  height: var(--widget-h-2) !important;
  border-radius: 32px;
}

.note-widget-2x2 .note-body,
.note-widget-2x4 .note-body {
  padding: 22px;
}

.note-widget-2x4 .note-title-bar {
  height: 68px;
}

.note-input,
.note-textarea {
  position: relative;
  z-index: 5;
  width: 100%;
  border: 0;
  outline: none;
  background: transparent;
  color: #51675f;
  font: inherit;
  resize: none;
  padding: 0;
  margin: 0;
}
.note-textarea {
  height: 80px;
}
</style>
