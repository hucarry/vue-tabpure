<script setup lang="ts">
defineProps<{
  isSimpleMode: boolean
}>()

const emit = defineEmits<{
  toggleSimpleMode: []
}>()
</script>

<template>
  <button
    class="status-button"
    :class="{ active: isSimpleMode }"
    type="button"
    :aria-pressed="isSimpleMode"
    :aria-label="isSimpleMode ? '退出极简模式' : '进入极简模式'"
    :title="isSimpleMode ? '退出极简模式' : '极简模式'"
    @click="emit('toggleSimpleMode')"
  >
    <span class="material-symbols-outlined">energy_savings_leaf</span>
  </button>
</template>

<style scoped>
.status-button {
  grid-row: 1;
  justify-self: end;
  position: relative;
  z-index: 20;
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(36px);
  cursor: pointer;
  transition:
    background 220ms ease,
    border-color 220ms ease,
    box-shadow 220ms ease,
    transform 220ms ease;
}

.status-button:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: scale(1.05);
}

.status-button.active {
  border-color: rgba(160, 208, 203, 0.5);
  background: rgba(160, 208, 203, 0.2);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.16),
    0 10px 28px rgba(80, 180, 168, 0.16);
}

.material-symbols-outlined {
  font-size: 22px;
  font-variation-settings:
    'FILL' 1,
    'wght' 300,
    'GRAD' 0,
    'opsz' 24;
}
</style>
