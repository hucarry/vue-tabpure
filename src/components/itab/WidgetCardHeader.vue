<script setup lang="ts">
defineProps<{
  title?: string
}>()
</script>

<template>
  <header class="widget-card-header">
    <span class="widget-card-header-title">
      <slot name="title">{{ title }}</slot>
    </span>
    <div class="widget-card-header-actions">
      <slot></slot>
    </div>
  </header>
</template>

<style scoped>
.widget-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 12px 14px 8px;
  box-sizing: border-box;
  background: transparent;
  user-select: none;
}

.widget-card-header-title {
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
  letter-spacing: 0.5px;
}

.widget-card-header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

/* 统一卡片顶部动作按钮的基本样式 */
:deep(.widget-card-header-actions button) {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  padding: 2px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  outline: none;
}

:deep(.widget-card-header-actions button:hover) {
  color: rgba(255, 255, 255, 0.95);
  background: rgba(255, 255, 255, 0.1);
}

:deep(.widget-card-header-actions button span) {
  font-size: 16px;
}
</style>
