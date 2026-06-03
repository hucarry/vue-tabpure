<template>
  <button class="status-button" aria-label="节能状态">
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
    transform 220ms ease;
}

.status-button:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: scale(1.05);
}

.material-symbols-outlined {
  font-size: 22px;
  font-variation-settings: 'FILL' 1, 'wght' 300, 'GRAD' 0, 'opsz' 24;
}
</style>
