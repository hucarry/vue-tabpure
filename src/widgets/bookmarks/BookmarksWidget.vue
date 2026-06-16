<script setup lang="ts">
import { ref, computed } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import WidgetCardHeader from '../../components/itab/WidgetCardHeader.vue'
import WidgetEmpty from '../../components/itab/WidgetEmpty.vue'
import { useWidgetStorage } from '../../composables/useWidgetStorage'
import BookmarksManager from './components/BookmarksManager.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

// State
const showDetailPanel = ref(false)
const activeFolderId = ref('f1')

// Storage Keys
const foldersStorageKey = 'itab-bookmarks-folders'
const itemsStorageKey = 'itab-bookmarks-items'

interface BookmarkFolder {
  id: string
  name: string
}

interface BookmarkItem {
  id: string
  folderId: string
  name: string
  url: string
  clickCount?: number
}

// Default data
const defaultFolders: BookmarkFolder[] = [
  { id: 'f1', name: 'AI视频' },
  { id: 'f2', name: '个人建站' },
  { id: 'f3', name: '邮箱' },
  { id: 'f4', name: 'AI' },
  { id: 'f5', name: 'Tailwind css' },
  { id: 'f6', name: 'Github' },
]

const defaultItems: BookmarkItem[] = [
  {
    id: 'b1',
    folderId: 'f1',
    name: 'OiiOii.ai - AI Animation agent team for you',
    url: 'https://oiioii.ai',
  },
  { id: 'b2', folderId: 'f1', name: '帮我生成一只猫咪', url: 'https://cat-generator.example.com' },
  { id: 'b3', folderId: 'f1', name: 'Sora', url: 'https://sora.openai.com' },
  {
    id: 'b4',
    folderId: 'f1',
    name: 'Remove Watermark from Video Online - Free AI Tool',
    url: 'https://remove-watermark.example.com',
  },
  {
    id: 'b5',
    folderId: 'f1',
    name: '即梦AI - 一站式AI创作平台',
    url: 'https://jimeng.bytedance.com',
  },
  {
    id: 'b6',
    folderId: 'f1',
    name: '可灵 AI - 新一代 AI 创意生产力平台',
    url: 'https://kuaishou.com',
  },

  { id: 'b7', folderId: 'f2', name: 'Vercel', url: 'https://vercel.com' },
  { id: 'b8', folderId: 'f2', name: 'Netlify', url: 'https://netlify.com' },
  { id: 'b9', folderId: 'f2', name: 'GitHub Pages', url: 'https://pages.github.com' },

  {
    id: 'b10',
    folderId: 'f3',
    name: 'MoeMail - 萌萌哒临时邮箱服务',
    url: 'https://moemail.example.com',
  },
  { id: 'b11', folderId: 'f3', name: '临时邮箱、10分钟邮箱、NiMail.CN', url: 'https://nimail.cn' },

  { id: 'b12', folderId: 'f4', name: 'ChatGPT', url: 'https://chatgpt.com' },
  { id: 'b13', folderId: 'f4', name: 'Claude AI', url: 'https://claude.ai' },
  { id: 'b14', folderId: 'f4', name: 'Gemini', url: 'https://gemini.google.com' },
  { id: 'b15', folderId: 'f4', name: 'Kimi 智能助手', url: 'https://kimi.moonshot.cn' },
  { id: 'b16', folderId: 'f4', name: '秘塔 AI 搜索', url: 'https://metaso.cn' },

  { id: 'b17', folderId: 'f5', name: 'Tailwind CSS Docs', url: 'https://tailwindcss.com' },
  { id: 'b18', folderId: 'f5', name: 'Tailwind Components', url: 'https://tailwindcomponents.com' },

  { id: 'b19', folderId: 'f6', name: 'GitHub Official', url: 'https://github.com' },
  { id: 'b20', folderId: 'f6', name: 'GitHub Trending', url: 'https://github.com/trending' },
]

// Data initialization with useWidgetStorage
const folders = useWidgetStorage<BookmarkFolder[]>(foldersStorageKey, defaultFolders)
const items = useWidgetStorage<BookmarkItem[]>(itemsStorageKey, defaultItems)

// Computed stats
const folderCounts = computed(() => {
  const map: Record<string, number> = {}
  folders.value.forEach((f) => {
    map[f.id] = items.value.filter((item) => item.folderId === f.id).length
  })
  return map
})

// Shortcuts for small views
const shortcutItems = computed(() => {
  return items.value.slice(0, 8)
})

const folderShortcuts = computed(() => {
  return folders.value.slice(0, 4)
})

function getFolderItems(folderId: string) {
  return items.value.filter((item) => item.folderId === folderId).slice(0, 2)
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" title="书签管理" @click="showDetailPanel = true">
    <article class="bookmarks-widget">
      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 Minimal Layout -->
        <template #1x1>
          <div class="bookmark-badge">
            <span class="material-symbols-outlined icon-large">bookmark</span>
          </div>
          <span class="label-1x1">书签管理</span>
        </template>

        <!-- 1x2 Horizontal Layout -->
        <template #1x2>
          <header class="widget-header">
            <span class="material-symbols-outlined icon-small">bookmark</span>
            <span>书签管理</span>
          </header>
          <div class="widget-shortcuts">
            <a
              v-for="item in shortcutItems.slice(0, 2)"
              :key="item.id"
              :href="item.url"
              target="_blank"
              class="shortcut-item-link"
              @click.stop
            >
              <span class="icon-avatar">{{ item.name[0] }}</span>
              <span class="shortcut-text">{{ item.name }}</span>
            </a>
          </div>
        </template>

        <!-- 2x1 Vertical Layout -->
        <template #2x1>
          <header class="widget-header">
            <span class="material-symbols-outlined icon-small">bookmark</span>
            <span>书签管理</span>
          </header>
          <div class="widget-shortcuts-vertical">
            <a
              v-for="item in shortcutItems.slice(0, 3)"
              :key="item.id"
              :href="item.url"
              target="_blank"
              class="shortcut-item-link"
              @click.stop
            >
              <span class="icon-avatar">{{ item.name[0] }}</span>
              <span class="shortcut-text">{{ item.name }}</span>
            </a>
          </div>
        </template>

        <!-- 2x2 Standard Layout -->
        <template #2x2>
          <WidgetCardHeader title="书签管理">
            <button type="button" @click.stop="showDetailPanel = true">
              <span class="material-symbols-outlined">launch</span>
            </button>
          </WidgetCardHeader>
          <div class="shortcut-grid">
            <a
              v-for="item in shortcutItems.slice(0, 6)"
              :key="item.id"
              :href="item.url"
              target="_blank"
              class="grid-shortcut-link"
              @click.stop
            >
              <div class="icon-box-wrapper">
                <span class="icon-avatar-large">{{ item.name[0] }}</span>
              </div>
              <span class="shortcut-name">{{ item.name }}</span>
            </a>
          </div>
        </template>

        <!-- 2x4 Wide Layout -->
        <template #2x4>
          <div class="layout-2x4-split">
            <!-- Left: folders list -->
            <div class="left-folders-panel">
              <header class="folders-panel-title">我的书签文件夹</header>
              <div class="folders-shortcuts-list">
                <div
                  v-for="folder in folderShortcuts"
                  :key="folder.id"
                  class="folder-shortcut-row"
                  :class="{ active: activeFolderId === folder.id }"
                  @click.stop="activeFolderId = folder.id"
                >
                  <span class="material-symbols-outlined folder-icon">folder</span>
                  <span class="folder-name-text">{{ folder.name }}</span>
                  <span class="folder-count-badge">{{ folderCounts[folder.id] || 0 }}</span>
                </div>
              </div>
            </div>

            <!-- Right: shortcuts corresponding to selected folder -->
            <div class="right-links-panel">
              <header class="links-panel-title">
                <span>{{ folders.find((f) => f.id === activeFolderId)?.name || '书签' }}</span>
                <button class="panel-more-btn" type="button" @click.stop="showDetailPanel = true">
                  打开管理器
                </button>
              </header>
              <div class="links-shortcuts-grid">
                <a
                  v-for="item in getFolderItems(activeFolderId)"
                  :key="item.id"
                  :href="item.url"
                  target="_blank"
                  class="links-shortcut-card"
                  @click.stop
                >
                  <div class="card-icon">{{ item.name[0] }}</div>
                  <div class="card-info">
                    <span class="card-title">{{ item.name }}</span>
                    <span class="card-url">{{ item.url }}</span>
                  </div>
                </a>
                <WidgetEmpty v-if="getFolderItems(activeFolderId).length === 0" message="无快捷书签" />
              </div>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <BookmarksManager
      v-model:show="showDetailPanel"
      v-model:folders="folders"
      v-model:items="items"
      v-model:active-folder-id="activeFolderId"
    />
  </WidgetShell>
</template>

<style scoped>
.bookmarks-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  border-radius: var(--widget-radius) !important;
  padding: 16px;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  background: rgba(30, 35, 45, 0.45);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 10px 30px rgba(0, 0, 0, 0.25);
  color: #fff;
  overflow: hidden;
  transition: all 250ms cubic-bezier(0.4, 0, 0.2, 1);
  user-select: none;
}

.bookmarks-widget:hover {
  background: rgba(30, 35, 45, 0.55);
  border-color: rgba(255, 255, 255, 0.12);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.15),
    0 15px 40px rgba(0, 0, 0, 0.35);
  transform: scale(1.02);
}

.widget-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.85);
  margin-bottom: 12px;
}

.icon-small {
  font-size: 18px !important;
}

/* 1x1 Style */
.bookmark-badge {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.3), rgba(37, 99, 235, 0.5));
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 15px rgba(37, 99, 235, 0.3);
}

.icon-large {
  font-size: 24px !important;
}

.label-1x1 {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.75);
  font-weight: 500;
}

/* 1x2 Style */
.widget-shortcuts {
  display: flex;
  flex-direction: row;
  gap: 8px;
  flex: 1;
}

.shortcut-item-link {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 12px;
  padding: 8px 12px;
  text-decoration: none;
  color: #fff;
  transition: all 150ms ease;
  min-width: 0;
}

.shortcut-item-link:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.1);
  transform: translateY(-1px);
}

.icon-avatar {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: #3b82f6;
  color: #fff;
  font-weight: bold;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.shortcut-text {
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 2x1 Style */
.widget-shortcuts-vertical {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}

/* 2x2 Style */
.widget-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.widget-header-row h3 {
  font-size: 14px;
  font-weight: 600;
  color: #fff;
}

.header-import-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.85);
  border-radius: 8px;
  padding: 4px 8px;
  font-size: 11px;
  cursor: pointer;
  transition: all 150ms;
}

.header-import-btn:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
}

.btn-icon-small {
  font-size: 12px !important;
}

.shortcut-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  flex: 1;
}

.grid-shortcut-link {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  text-decoration: none;
  color: #fff;
  transition: all 180ms ease;
  padding: 6px;
  border-radius: 12px;
}

.grid-shortcut-link:hover {
  background: rgba(255, 255, 255, 0.05);
  transform: translateY(-2px);
}

.icon-box-wrapper {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.04);
  display: flex;
  align-items: center;
  justify-content: center;
}

.grid-shortcut-link:hover .icon-box-wrapper {
  background: #3b82f6;
  box-shadow: 0 4px 10px rgba(59, 130, 246, 0.3);
  border-color: transparent;
}

.icon-avatar-large {
  font-size: 14px;
  font-weight: 700;
}

.shortcut-name {
  font-size: 10px;
  font-weight: 500;
  text-align: center;
  color: rgba(255, 255, 255, 0.75);
  width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 2x4 Layout Split */
.layout-2x4-split {
  display: flex;
  width: 100%;
  height: 100%;
}

.left-folders-panel {
  width: 150px;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: rgba(0, 0, 0, 0.1);
}

.folders-panel-title {
  font-size: 11px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.45);
  text-transform: uppercase;
}

.folders-shortcuts-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-y: auto;
  flex: 1;
}

.folders-shortcuts-list::-webkit-scrollbar {
  width: 3px;
}

.folders-shortcuts-list::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 99px;
}

.folder-shortcut-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 150ms;
}

.folder-shortcut-row:hover {
  background: rgba(255, 255, 255, 0.05);
}

.folder-shortcut-row.active {
  background: rgba(59, 130, 246, 0.15);
  color: #3b82f6;
}

.folder-icon {
  font-size: 16px !important;
  color: #f59e0b;
}

.folder-shortcut-row.active .folder-icon {
  color: #3b82f6;
}

.folder-name-text {
  font-size: 12px;
  font-weight: 500;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.folder-count-badge {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.4);
  background: rgba(255, 255, 255, 0.06);
  border-radius: 4px;
  padding: 1px 4px;
}

.right-links-panel {
  flex: 1;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.links-panel-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  font-weight: 600;
}

.panel-more-btn {
  background: transparent;
  border: 0;
  color: #3b82f6;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 150ms;
}

.panel-more-btn:hover {
  opacity: 0.8;
}

.links-shortcuts-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  flex: 1;
  overflow-y: auto;
}

.links-shortcut-card {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.03);
  padding: 8px 12px;
  border-radius: 12px;
  text-decoration: none;
  color: #fff;
  transition: all 180ms ease;
  min-height: 52px;
}

.links-shortcut-card:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.08);
  transform: translateY(-1px);
}

.card-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: rgba(59, 130, 246, 0.15);
  color: #3b82f6;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
  flex-shrink: 0;
}

.card-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.card-title {
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-url {
  font-size: 9px;
  color: rgba(255, 255, 255, 0.35);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 2px;
}

.empty-panel-state {
  grid-column: span 2;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.3);
  font-size: 11px;
}
</style>
