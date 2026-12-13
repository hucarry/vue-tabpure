<script setup lang="ts">
import type { NavItem } from '../../../types/itab'

defineProps<{
  menu: { x: number; y: number; item: NavItem } | null
  canDelete: boolean
  canMoveUp: boolean
  canMoveDown: boolean
}>()

const emit = defineEmits<{
  edit: [item: NavItem]
  move: [item: NavItem, direction: -1 | 1]
  delete: [item: NavItem]
}>()
</script>

<template>
  <Teleport to="body">
    <div
      v-if="menu"
      class="sidebar-context-menu"
      :style="{ left: `${menu.x}px`, top: `${menu.y}px` }"
      role="menu"
      @click.stop
      @contextmenu.prevent
    >
      <button class="sidebar-menu-item" type="button" @click="emit('edit', menu.item)">
        <span class="material-symbols-outlined">edit</span>
        <span>编辑频道</span>
      </button>
      <button
        class="sidebar-menu-item"
        type="button"
        :disabled="!canMoveUp"
        @click="emit('move', menu.item, -1)"
      >
        <span class="material-symbols-outlined">arrow_upward</span>上移频道
      </button>
      <button
        class="sidebar-menu-item"
        type="button"
        :disabled="!canMoveDown"
        @click="emit('move', menu.item, 1)"
      >
        <span class="material-symbols-outlined">arrow_downward</span>下移频道
      </button>
      <button
        class="sidebar-menu-item sidebar-menu-item-delete"
        :disabled="!canDelete"
        type="button"
        @click="emit('delete', menu.item)"
      >
        <span class="material-symbols-outlined">delete</span>
        <span>删除</span>
      </button>
    </div>
  </Teleport>
</template>

<style scoped>
.sidebar-context-menu {
  position: fixed;
  z-index: 9999;
  display: flex;
  min-width: 140px;
  flex-direction: column;
  gap: 4px;
  padding: 6px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 12px;
  background: rgba(18, 26, 38, 0.94);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(24px);
}

.sidebar-menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.88);
  font-size: 12px;
  cursor: pointer;
  transition:
    background-color 160ms ease,
    color 160ms ease;
}

.sidebar-menu-item:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.sidebar-menu-item:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.sidebar-menu-item-delete {
  color: #ff7b72;
}

.sidebar-menu-item-delete:hover:not(:disabled) {
  background: rgba(248, 81, 73, 0.2);
  color: #ff9b94;
}

.sidebar-menu-item span {
  font-size: 16px;
}
</style>
