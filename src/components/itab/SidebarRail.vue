<script setup lang="ts">
import type { NavItem, TabId } from '../../types/itab'

defineProps<{
  activeTab: TabId
  items: NavItem[]
}>()

defineEmits<{
  selectTab: [tabId: TabId]
  'open-settings': []
}>()
</script>

<template>
  <aside class="sidebar-rail">
    <button class="avatar-button" aria-label="用户资料" type="button">
      <span class="avatar-screen"></span>
    </button>

    <nav class="nav-list" aria-label="内容区导航" role="tablist">
      <button
        v-for="item in items"
        :key="item.id"
        class="nav-button nav-button-with-label"
        :class="{ 'nav-button-active': item.id === activeTab }"
        :aria-label="`切换到 ${item.label} 内容区`"
        :aria-selected="item.id === activeTab"
        role="tab"
        type="button"
        @click="$emit('selectTab', item.id)"
      >
        <span class="material-symbols-outlined" aria-hidden="true">{{ item.icon }}</span>
        <span class="nav-label">{{ item.label }}</span>
      </button>
    </nav>

    <div class="bottom-actions">
      <button class="nav-button" aria-label="休息" type="button">
        <span class="material-symbols-outlined" aria-hidden="true">coffee</span>
      </button>
      <button class="nav-button" aria-label="设置" type="button" @click="$emit('open-settings')">
        <span class="material-symbols-outlined" aria-hidden="true">settings</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.sidebar-rail {
  position: relative;
  z-index: 20;
  display: flex;
  width: var(--app-sidebar-width);
  height: 100dvh;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 22px 4px;
  border-right: var(--sidebar-border-right, 1px solid rgba(255, 255, 255, 0.08));
  border-left: var(--sidebar-border-left, 0);
  background: rgba(255, 255, 255, var(--sidebar-opacity, 0.13));
  backdrop-filter: blur(40px);
}

.avatar-button,
.nav-button {
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.62);
  cursor: pointer;
}

.avatar-button {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  overflow: hidden;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: #07111b;
  transition: transform 260ms ease;
}

.avatar-screen {
  width: 20px;
  height: 26px;
  border-radius: 5px;
  background:
    linear-gradient(90deg, rgba(160, 208, 203, 0.25) 1px, transparent 1px) 0 0 / 7px 7px,
    linear-gradient(rgba(160, 208, 203, 0.22) 1px, transparent 1px) 0 0 / 7px 7px,
    linear-gradient(180deg, #182638, #05080d);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14);
}

.nav-list,
.bottom-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

.bottom-actions {
  margin-top: auto;
}

.nav-button {
  display: grid;
  width: 36px;
  height: 34px;
  place-items: center;
  opacity: 0.68;
  border: 1px solid transparent;
  border-radius: 10px;
  transition:
    color 240ms ease,
    opacity 240ms ease,
    transform 240ms ease,
    background-color 240ms ease,
    border-color 240ms ease,
    box-shadow 240ms ease;
}

.nav-button-with-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: 48px;
  height: 48px;
}

.nav-label {
  font-size: 10px;
  font-weight: 600;
  line-height: 1.1;
  opacity: 0.82;
}

.nav-button:hover,
.avatar-button:hover {
  opacity: 1;
  transform: scale(1.08);
}

.avatar-button:focus-visible,
.nav-button:focus-visible {
  outline: 1px solid rgba(255, 255, 255, 0.52);
  outline-offset: 3px;
}

.nav-button-active {
  color: #fff;
  opacity: 1;
  transform: scale(1.12);
  background-color: rgba(0, 0, 0, 0.32);
  border-color: rgba(0, 0, 0, 0.5);
  box-shadow:
    inset 0 1px 3px rgba(0, 0, 0, 0.45),
    0 1px 0 rgba(255, 255, 255, 0.06);
}

.nav-button-active .nav-label {
  opacity: 1;
}

.material-symbols-outlined {
  font-size: 21px;
  font-variation-settings: 'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24;
}
</style>
