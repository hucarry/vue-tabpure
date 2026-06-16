<script setup lang="ts">
defineProps<{
  icon?: string
  message?: string
}>()
</script>

<template>
  <div class="widget-empty">
    <span v-if="icon" class="material-symbols-outlined widget-empty-icon">{{ icon }}</span>
    <span class="widget-empty-text">
      <slot>{{ message || '暂无数据' }}</slot>
    </span>
  </div>
</template>

<style scoped>
.widget-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 80px;
  padding: 16px;
  box-sizing: border-box;
  text-align: center;
  color: rgba(255, 255, 255, 0.45);
  user-select: none;
}

.widget-empty-icon {
  font-size: 24px;
  margin-bottom: 6px;
  opacity: 0.7;
}

.widget-empty-text {
  font-size: 11px;
}
</style>
