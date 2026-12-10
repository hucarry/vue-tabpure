<script setup lang="ts">
import type { WallpaperCategory } from '../types'

defineProps<{
  activeCategory: WallpaperCategory
  favoritesCount: number
  showSettings: boolean
}>()

defineEmits<{
  'update:activeCategory': [category: WallpaperCategory]
  toggleSettings: []
}>()

const categories: { id: WallpaperCategory; label: string; icon: string }[] = [
  { id: 'solid', label: '纯色壁纸', icon: 'palette' },
  { id: 'official', label: '精选壁纸', icon: 'photo_library' },
  { id: 'bing', label: '必应壁纸', icon: 'public' },
  { id: 'custom', label: '自定义壁纸', icon: 'add_photo_alternate' },
  { id: 'favorites', label: '我的收藏', icon: 'favorite' },
]
</script>

<template>
  <aside class="wp-sidebar">
    <div class="wp-sidebar-header">
      <h2 class="wp-sidebar-title">壁纸库</h2>
    </div>

    <nav class="wp-nav" aria-label="壁纸分类">
      <button
        v-for="cat in categories"
        :key="cat.id"
        type="button"
        class="wp-nav-item"
        :class="{ 'is-active': !showSettings && activeCategory === cat.id }"
        @click="$emit('update:activeCategory', cat.id)"
      >
        <span class="material-symbols-outlined wp-nav-icon">{{ cat.icon }}</span>
        <span class="wp-nav-label">{{ cat.label }}</span>
        <span v-if="cat.id === 'favorites' && favoritesCount > 0" class="wp-nav-badge">
          {{ favoritesCount }}
        </span>
      </button>
    </nav>

    <div class="wp-sidebar-footer">
      <button
        type="button"
        class="wp-nav-item wp-settings-btn"
        :class="{ 'is-active': showSettings }"
        @click="$emit('toggleSettings')"
      >
        <span class="material-symbols-outlined wp-nav-icon">tune</span>
        <span class="wp-nav-label">参数设置</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.wp-sidebar {
  width: 184px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  padding: 18px 12px 14px;
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
}

.wp-sidebar-header {
  padding: 4px 10px 14px;
}

.wp-sidebar-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--app-text-primary, #f8fafc);
}

.wp-nav {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.wp-nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--app-text-secondary, rgba(248, 250, 252, 0.72));
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition:
    background-color 160ms ease,
    color 160ms ease;
}

.wp-nav-item:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--app-text-primary, #f8fafc);
}

.wp-nav-item.is-active {
  background: rgba(255, 255, 255, 0.16);
  color: var(--app-text-primary, #ffffff);
  box-shadow: inset 3px 0 0 var(--theme-accent, #3b82f6);
}

.wp-nav-icon {
  font-size: 18px;
  opacity: 0.88;
}

.wp-nav-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wp-nav-badge {
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  font-size: 11px;
  font-weight: 600;
}

.wp-sidebar-footer {
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

@media (max-width: 720px) {
  .wp-sidebar {
    width: 100%;
    border-right: 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    padding: 12px;
  }

  .wp-sidebar-header {
    display: none;
  }

  .wp-nav {
    flex-direction: row;
    overflow-x: auto;
    gap: 6px;
  }

  .wp-nav-item {
    width: auto;
    white-space: nowrap;
    padding: 7px 10px;
  }

  .wp-nav-item.is-active {
    box-shadow: none;
  }

  .wp-sidebar-footer {
    display: none;
  }
}
</style>
