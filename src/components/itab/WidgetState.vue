<script setup lang="ts">
defineProps<{ title: string; message?: string; retry?: () => void }>()
</script>
<template>
  <div data-no-drag class="widget-state" role="status">
    <strong>{{ title }}</strong
    ><span v-if="message">{{ message }}</span
    ><button v-if="retry" type="button" class="widget-action" @pointerdown.stop @click.stop="retry">
      重试
    </button>
  </div>
</template>
<style scoped>
.widget-state {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 8px;
  border-radius: 18px;
  border: 1px dashed var(--app-border);
  background: var(--app-surface);
  padding: 12px;
  color: var(--app-text-secondary);
  font-size: 12px;
  box-sizing: border-box;
}
.widget-state strong {
  font-weight: 500;
}
.widget-state button {
  cursor: pointer;
  border: 1px solid var(--app-border);
  border-radius: 12px;
  padding: 4px 12px;
  background: var(--app-surface-soft);
}
</style>
