<script setup lang="ts">
import { toRef, useId, useSlots } from 'vue'
import type { WidgetDialogSize } from '../../types/itab'
import { useDialogFocus } from './useDialogFocus'

const props = withDefaults(
  defineProps<{
    show: boolean
    title?: string
    type?: 'horizontal' | 'vertical' | 'compact'
    size?: WidgetDialogSize
  }>(),
  {
    type: 'horizontal',
  },
)

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
  (e: 'close'): void
}>()

const slots = useSlots()
const titleId = useId()
const { dialogRef, handleDialogKeydown } = useDialogFocus(toRef(props, 'show'))

function handleClose() {
  emit('update:show', false)
  emit('close')
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    handleClose()
    return
  }

  handleDialogKeydown(event)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="widget-panel-fade">
      <div
        v-if="show"
        class="widget-panel-overlay"
        @click.self="handleClose"
        @keydown="handleKeydown"
      >
        <div
          ref="dialogRef"
          class="widget-panel-container"
          :class="props.size ? `widget-panel-size-${props.size}` : `widget-panel-${type}`"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
        >
          <!-- Header -->
          <header class="widget-panel-header">
            <slot name="header">
              <div class="widget-panel-header-title">
                <span :id="titleId" class="widget-panel-title-text">{{ title }}</span>
              </div>
            </slot>
            <button
              class="widget-panel-close-btn"
              type="button"
              aria-label="关闭对话框"
              data-dialog-initial-focus
              @click="handleClose"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </header>

          <!-- Content Body -->
          <main class="widget-panel-body">
            <slot></slot>
          </main>

          <!-- Optional Footer -->
          <footer v-if="slots.footer" class="widget-panel-footer">
            <slot name="footer"></slot>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style>
/* 统一弹窗面板的基础淡入淡出动画 */
.widget-panel-fade-enter-active,
.widget-panel-fade-leave-active {
  transition:
    opacity 200ms ease,
    transform 200ms ease;
}

.widget-panel-fade-enter-from,
.widget-panel-fade-leave-to {
  opacity: 0;
}

.widget-panel-fade-enter-from .widget-panel-container {
  transform: scale(0.96) translateY(8px);
}
.widget-panel-fade-leave-to .widget-panel-container {
  transform: scale(0.96) translateY(8px);
}

/* 统一遮罩层 */
.widget-panel-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
}

/* 统一面板容器样式（磨砂玻璃质感 - 明亮色调） */
.widget-panel-container {
  position: relative;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(35px);
  -webkit-backdrop-filter: blur(35px);
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 24px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.5),
    0 25px 50px -12px rgba(0, 0, 0, 0.15);
  color: #1e293b;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: transform 200ms cubic-bezier(0.16, 1, 0.3, 1);
}

/* 固定尺寸选项（兼容旧 type）与统一 4 挡位尺寸 */
.widget-panel-horizontal {
  width: min(900px, 94vw);
  height: min(600px, 88vh);
}

.widget-panel-vertical {
  width: min(480px, 90vw);
  height: min(680px, 88vh);
}

.widget-panel-compact {
  width: min(400px, 90vw);
  height: min(320px, 80vh);
}

.widget-panel-size-sm {
  width: var(--widget-dialog-sm-width);
  max-height: var(--widget-dialog-sm-max-height);
}

.widget-panel-size-md {
  width: var(--widget-dialog-md-width);
  height: var(--widget-dialog-md-height);
}

.widget-panel-size-lg {
  width: var(--widget-dialog-lg-width);
  height: var(--widget-dialog-lg-height);
}

.widget-panel-size-xl {
  width: var(--widget-dialog-xl-width);
  height: var(--widget-dialog-xl-height);
}

@media (max-width: 760px) {
  .widget-panel-container[class*='widget-panel-size-'] {
    width: calc(100vw - 24px);
    height: auto;
    max-height: calc(100vh - 32px);
    border-radius: 20px;
  }
}

/* 统一头部样式 */
.widget-panel-header {
  height: 60px;
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.widget-panel-title-text {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
}

/* 统一关闭按钮 */
.widget-panel-close-btn {
  background: none;
  border: none;
  color: rgba(0, 0, 0, 0.45);
  cursor: pointer;
  padding: 4px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 150ms ease;
}

.widget-panel-close-btn:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #000000;
}

/* 统一内容区域 */
.widget-panel-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  position: relative;
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 0, 0, 0.15) transparent;
}

/* 自定义优雅的滚动条样式 */
.widget-panel-body::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

.widget-panel-body::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.15);
  border-radius: 99px;
}

.widget-panel-body::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.3);
}

.widget-panel-body::-webkit-scrollbar-track {
  background: transparent;
}

/* 统一底部区域 */
.widget-panel-footer {
  padding: 14px 24px;
  border-top: 1px solid rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
}
</style>
