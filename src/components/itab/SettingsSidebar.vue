<script setup lang="ts">
import type { SettingsTab } from './settingsTabs'

const props = defineProps<{
  activeTab: SettingsTab
}>()

const emit = defineEmits<{
  select: [tab: SettingsTab]
}>()

const sidebarItems: { tab: SettingsTab; icon: string; label: string }[] = [
  { tab: 'subscribe', icon: 'stars', label: '订阅中心' },
  { tab: 'openMethod', icon: 'open_in_new', label: '打开方式' },
  { tab: 'searchBar', icon: 'search', label: '搜索栏' },
  { tab: 'icon', icon: 'crop_square', label: '图标' },
  { tab: 'dateTime', icon: 'schedule', label: '时间/日期' },
  { tab: 'themeWallpaper', icon: 'palette', label: '主题/壁纸' },
  { tab: 'layout', icon: 'grid_view', label: '布局' },
  { tab: 'sidebar', icon: 'view_sidebar', label: '侧边栏' },
  { tab: 'backup', icon: 'cloud_sync', label: '备份与恢复' },
  { tab: 'reset', icon: 'settings_backup_restore', label: '重置设置' },
  { tab: 'about', icon: 'info', label: '关于' },
]
</script>

<template>
  <aside class="modal-sidebar">
    <button
      class="user-profile-header"
      :class="{ active: props.activeTab === 'user' }"
      type="button"
      @click="emit('select', 'user')"
    >
      <div class="user-avatar-wrap">
        <span class="material-symbols-outlined user-avatar-icon">person</span>
      </div>
      <span class="user-profile-name">本地用户</span>
    </button>

    <div class="sidebar-divider"></div>

    <div class="sidebar-menu-list">
      <button
        v-for="item in sidebarItems"
        :key="item.tab"
        class="sidebar-item"
        :class="{ active: props.activeTab === item.tab }"
        type="button"
        @click="emit('select', item.tab)"
      >
        <span class="material-symbols-outlined">{{ item.icon }}</span>
        <span>{{ item.label }}</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.modal-sidebar {
  width: 180px;
  background: rgba(255, 255, 255, 0.35);
  border-right: 1px solid rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  height: 100%;
  flex-shrink: 0;
  overflow-x: hidden;
}

.user-profile-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 24px 16px;
  cursor: pointer;
  transition: background 150ms ease;
  border: 0;
  border: 1px solid transparent;
  background: transparent;
  color: #1f2937;
  text-align: left;
}

.user-profile-header:hover {
  background: rgba(0, 0, 0, 0.03);
}

.user-profile-header.active {
  background: rgb(var(--theme-accent-rgb) / 0.1);
  color: var(--theme-accent);
  font-weight: 600;
  border-color: rgb(var(--theme-accent-rgb) / 0.25);
}

.user-avatar-wrap {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.08);
  background: rgb(var(--theme-accent-rgb) / 0.1);
  color: var(--theme-accent);
}

.user-avatar-icon {
  font-size: 19px;
}

.user-profile-name {
  font-size: 14px;
  font-weight: 600;
  color: inherit;
}

.sidebar-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.06);
  margin: 0 12px;
}

.sidebar-menu-list {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 12px 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sidebar-menu-list::-webkit-scrollbar {
  width: 4px;
}

.sidebar-menu-list::-webkit-scrollbar-track {
  background: transparent;
}

.sidebar-menu-list::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.06);
  border-radius: 10px;
}

.sidebar-menu-list::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.15);
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 10px 12px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 10px;
  color: rgba(31, 41, 55, 0.75);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition:
    background-color 180ms ease,
    border-color 180ms ease,
    color 180ms ease;
}

.sidebar-item:hover {
  background: rgba(0, 0, 0, 0.03);
  color: #000;
}

.sidebar-item.active {
  background: rgb(var(--theme-accent-rgb) / 0.1);
  color: var(--theme-accent);
  font-weight: 600;
  border-color: rgb(var(--theme-accent-rgb) / 0.25);
}

.sidebar-item .material-symbols-outlined {
  flex: none;
  font-size: 18px;
}

.sidebar-item span:last-child {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 640px) {
  .modal-sidebar {
    width: 72px;
  }

  .user-profile-header,
  .sidebar-item {
    min-height: 44px;
    justify-content: center;
    padding-inline: 10px;
    border-left: 0;
    border-radius: 10px;
  }

  .user-profile-name,
  .sidebar-item span:last-child {
    display: none;
  }
}
</style>
