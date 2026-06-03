<template>
  <section class="placeholder-panel" aria-label="内容区"></section>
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

@media (max-height: 820px) and (min-width: 900px) {
  .placeholder-panel {
    min-height: 340px;
  }
}
</style>
