<script setup lang="ts">
import { toRef } from 'vue'
import type { WidgetDialogSize } from '../../types/itab'
import { useDialogFocus } from './useDialogFocus'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    size?: WidgetDialogSize
    title?: string
    ariaLabel?: string
    closeOnOverlay?: boolean
    closeOnEsc?: boolean
    showHeader?: boolean
    panelClass?: string
    overlayClass?: string
  }>(),
  {
    size: 'md',
    title: '',
    ariaLabel: '',
    closeOnOverlay: true,
    closeOnEsc: true,
    showHeader: true,
    panelClass: '',
    overlayClass: '',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
  shortcut: [event: KeyboardEvent]
}>()

const { dialogRef, handleDialogKeydown } = useDialogFocus(toRef(props, 'modelValue'))

function closeDialog() {
  emit('update:modelValue', false)
  emit('close')
}

function handleOverlayClick() {
  if (props.closeOnOverlay) {
    closeDialog()
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (props.closeOnEsc && event.key === 'Escape') {
    event.preventDefault()
    closeDialog()
    return
  }
  if (event.metaKey || event.ctrlKey) emit('shortcut', event)
  handleDialogKeydown(event)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="widget-dialog-fade">
      <div
        v-if="modelValue"
        class="widget-dialog-overlay"
        :class="overlayClass"
        @click.self="handleOverlayClick"
      >
        <div
          ref="dialogRef"
          class="widget-dialog-panel"
          :class="[`widget-dialog-size-${size}`, panelClass]"
          role="dialog"
          aria-modal="true"
          :aria-label="ariaLabel || title || '小组件详情'"
          tabindex="-1"
          @keydown.stop="handleKeydown"
        >
          <header v-if="showHeader" class="widget-dialog-header">
            <slot name="header">
              <h3 class="widget-dialog-title">{{ title }}</h3>
            </slot>
            <button
              class="widget-dialog-close"
              type="button"
              aria-label="关闭弹窗"
              data-dialog-initial-focus
              @click="closeDialog"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </header>

          <div class="widget-dialog-body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="widget-dialog-footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.widget-dialog-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(4, 10, 18, 0.72);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.widget-dialog-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  max-width: 100%;
  max-height: calc(100vh - 32px);
  overflow: hidden;
  border-radius: 24px;
  background: var(--app-surface-strong);
  border: 1px solid var(--app-border);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
  color: var(--app-text-primary);
  outline: none !important;
}

.widget-dialog-panel:focus,
.widget-dialog-panel:focus-visible {
  outline: none !important;
}

.widget-dialog-size-sm {
  width: var(--widget-dialog-sm-width);
  max-height: var(--widget-dialog-sm-max-height);
}

.widget-dialog-size-md {
  width: var(--widget-dialog-md-width);
  height: var(--widget-dialog-md-height);
}

.widget-dialog-size-lg {
  width: var(--widget-dialog-lg-width);
  height: var(--widget-dialog-lg-height);
}

.widget-dialog-size-xl {
  width: var(--widget-dialog-xl-width);
  height: var(--widget-dialog-xl-height);
}

.widget-dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--app-border);
  flex-shrink: 0;
}

.widget-dialog-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--app-text-primary);
}

.widget-dialog-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 999px;
  background: var(--app-surface-soft);
  color: var(--app-text-secondary);
  cursor: pointer;
  transition:
    background 0.2s,
    color 0.2s;
}

.widget-dialog-close:hover {
  background: rgba(255, 255, 255, 0.16);
  color: var(--app-text-primary);
}

.widget-dialog-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
}

.widget-dialog-footer {
  padding: 12px 20px;
  border-top: 1px solid var(--app-border);
  flex-shrink: 0;
}

.widget-dialog-fade-enter-active,
.widget-dialog-fade-leave-active {
  transition: opacity 0.2s ease;
}

.widget-dialog-fade-enter-active .widget-dialog-panel,
.widget-dialog-fade-leave-active .widget-dialog-panel {
  transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}

.widget-dialog-fade-enter-from,
.widget-dialog-fade-leave-to {
  opacity: 0;
}

.widget-dialog-fade-enter-from .widget-dialog-panel,
.widget-dialog-fade-leave-to .widget-dialog-panel {
  transform: scale(0.96);
}

@media (max-width: 760px) {
  .widget-dialog-overlay {
    padding: 12px;
  }

  .widget-dialog-panel {
    width: calc(100vw - 24px) !important;
    height: auto !important;
    max-height: calc(100vh - 32px) !important;
    border-radius: 20px;
  }
}
</style>
