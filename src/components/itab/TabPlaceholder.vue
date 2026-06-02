<script setup lang="ts">
defineProps<{
  icon: string
  title: string
  description: string
}>()
</script>

<template>
  <section class="placeholder-panel">
    <span class="material-symbols-outlined placeholder-icon">{{ icon }}</span>
    <h2>{{ title }}</h2>
    <p>{{ description }}</p>
  </section>
</template>

<style scoped>
.placeholder-panel {
  display: flex;
  min-height: 420px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 40px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.07);
  backdrop-filter: blur(40px);
  text-align: center;
}

.placeholder-icon {
  margin-bottom: 16px;
  color: rgba(255, 255, 255, 0.24);
  font-size: 80px;
  font-variation-settings: 'FILL' 0, 'wght' 250, 'GRAD' 0, 'opsz' 48;
}

.placeholder-panel h2 {
  margin: 0 0 10px;
  color: #fff;
  font-size: 24px;
  font-weight: 600;
  line-height: 32px;
}

.placeholder-panel p {
  margin: 0;
  max-width: 420px;
  color: rgba(255, 255, 255, 0.56);
  font-size: 15px;
  line-height: 24px;
}

@media (max-height: 820px) and (min-width: 900px) {
  .placeholder-panel {
    min-height: 340px;
  }
}
</style>
