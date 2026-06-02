<template>
  <article class="note-widget" aria-label="备忘录">
    <header class="note-header">
      <h2>备忘录</h2>
      <span class="material-symbols-outlined">sticky_note_2</span>
    </header>

    <div class="note-list">
      <button class="note-card note-card-primary">
        <span class="note-date">2026-01-14</span>
        <strong>iTab 操作小技巧</strong>
      </button>

      <button class="note-card note-card-empty">点击卡片编辑内容...</button>
    </div>

    <footer class="note-actions">
      <button aria-label="搜索备忘录">
        <span class="material-symbols-outlined">search</span>
      </button>
      <button aria-label="壁纸">
        <span class="material-symbols-outlined">wallpaper</span>
      </button>
      <button aria-label="日历">
        <span class="material-symbols-outlined">calendar_today</span>
      </button>
      <button aria-label="实验室">
        <span class="material-symbols-outlined">science</span>
      </button>
    </footer>
  </article>
</template>

<style scoped>
.note-widget {
  display: flex;
  width: 100%;
  height: 100%;
  flex-direction: column;
  box-sizing: border-box;
  padding: 30px 32px 28px;
  border-radius: 32px;
  border: 1px solid rgba(166, 212, 126, 0.24);
  background:
    linear-gradient(145deg, rgba(41, 79, 6, 0.5), rgba(30, 77, 74, 0.18)),
    rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(40px) saturate(125%);
  box-shadow:
    inset 1px 1px 0 rgba(255, 255, 255, 0.12),
    0 22px 70px rgba(0, 0, 0, 0.13);
  transition: transform 320ms ease;
}

.note-widget:hover {
  transform: scale(1.02);
}

.note-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;
  color: #a6d47e;
}

.note-header h2 {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
  line-height: 22px;
}

.note-header .material-symbols-outlined {
  color: rgba(166, 212, 126, 0.7);
  font-size: 24px;
}

.note-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 14px;
}

.note-card {
  min-height: 74px;
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(255, 255, 255, 0.07);
  color: rgba(255, 255, 255, 0.68);
  cursor: pointer;
  text-align: left;
}

.note-card-primary {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 14px 18px;
}

.note-date {
  margin-bottom: 6px;
  color: rgba(255, 255, 255, 0.62);
  font-size: 14px;
  line-height: 20px;
}

.note-card strong {
  color: #fff;
  font-size: 18px;
  line-height: 24px;
}

.note-card-empty {
  padding: 0 18px;
  font-size: 15px;
  font-style: italic;
}

.note-actions {
  display: flex;
  justify-content: space-between;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.07);
}

.note-actions button {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.44);
  cursor: pointer;
  transition: color 220ms ease;
}

.note-actions button:hover {
  color: #fff;
}

.material-symbols-outlined {
  font-size: 22px;
  font-variation-settings: 'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24;
}

@media (max-width: 720px) {
  .note-widget {
    height: 300px;
  }
}
</style>
