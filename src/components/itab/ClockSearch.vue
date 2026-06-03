<script setup lang="ts">
defineProps<{
  clockLabel: string
  dateLabel: string
}>()
</script>

<template>
  <header class="clock-search">
    <h1 class="clock-title">{{ clockLabel }}</h1>
    <p class="date-label">{{ dateLabel }}</p>

    <form class="search-capsule" role="search">
      <button class="source-button" type="button" aria-label="选择搜索源">
        <span class="source-logo">◆</span>
        <span class="material-symbols-outlined expand-icon">expand_more</span>
      </button>
      <input class="search-input" type="search" placeholder="输入搜索内容" aria-label="搜索内容" />
      <button class="search-button" type="submit" aria-label="搜索">
        <span class="material-symbols-outlined">search</span>
      </button>
    </form>
  </header>
</template>

<style scoped>
.clock-search {
  display: flex;
  grid-row: 2;
  width: min(760px, 100%);
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  align-self: center;
  margin: 0;
  text-align: center;
}

.clock-title {
  margin: 0 0 6px;
  color: #fff;
  font-size: 120px;
  font-weight: 800;
  letter-spacing: 0;
  line-height: 1;
  text-shadow: 0 18px 48px rgba(0, 0, 0, 0.28);
}

.date-label {
  margin: 0 0 20px;
  color: rgba(255, 255, 255, 0.92);
  font-size: 19px;
  font-weight: 600;
  line-height: 26px;
}

.search-capsule {
  display: flex;
  width: min(640px, 100%);
  height: 56px;
  align-items: center;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(40px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 10px 30px rgba(0, 0, 0, 0.15);
  transition: box-shadow 300ms ease;
}

.search-capsule:hover {
  box-shadow:
    inset 1px 1px 0 rgba(255, 255, 255, 0.14),
    0 0 30px rgba(255, 255, 255, 0.1);
}

.source-button {
  display: inline-flex;
  height: 32px;
  align-items: center;
  gap: 10px;
  margin-left: 22px;
  padding: 0 16px 0 0;
  border: 0;
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  background: transparent;
  color: rgba(255, 255, 255, 0.62);
  cursor: pointer;
}

.source-logo {
  display: grid;
  width: 22px;
  height: 22px;
  place-items: center;
  border-radius: 4px;
  background: linear-gradient(145deg, #071325, #02040a);
  color: #4d8cff;
  font-size: 9px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
}

.expand-icon {
  font-size: 18px;
}

.search-input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: none;
  background: transparent;
  color: #fff;
  font: inherit;
  font-size: 16px;
  line-height: 24px;
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.48);
}

.search-button {
  display: grid;
  width: 48px;
  height: 48px;
  margin-right: 8px;
  place-items: center;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #fff;
  cursor: pointer;
  transition: background 220ms ease;
}

.search-button:hover {
  background: rgba(255, 255, 255, 0.1);
}

.material-symbols-outlined {
  font-variation-settings: 'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24;
}

@media (max-width: 720px) {
  .clock-search {
    margin-bottom: 44px;
  }

  .clock-title {
    font-size: 72px;
  }

  .date-label {
    margin-bottom: 34px;
    font-size: 16px;
  }
}

@media (max-height: 820px) and (min-width: 900px) {
  .clock-title {
    font-size: 92px;
  }

  .date-label {
    margin-bottom: 38px;
    font-size: 17px;
  }
}
</style>
