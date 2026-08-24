<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useWidgetStorage } from '../../composables/useWidgetStorage'
import BookmarksManager from './components/BookmarksManager.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const showDetailPanel = ref(false)
const activeFolderId = ref('f1')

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

const defaultFolders: BookmarkFolder[] = [
  { id: 'f1', name: 'AI视频' },
  { id: 'f2', name: '个人站点' },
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
  { id: 'b2', folderId: 'f1', name: '帮我生成一只猫', url: 'https://cat-generator.example.com' },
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
    name: '可灵 AI - 新一代 AI 创意生成力平台',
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
  { id: 'b11', folderId: 'f3', name: '临时邮箱。10分钟邮箱。NiMail.CN', url: 'https://nimail.cn' },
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

const folders = useWidgetStorage<BookmarkFolder[]>(foldersStorageKey, defaultFolders, {
  widgetId: props.widgetId,
  debounce: 300,
})
const items = useWidgetStorage<BookmarkItem[]>(itemsStorageKey, defaultItems, {
  widgetId: props.widgetId,
  debounce: 300,
})

const bookmarkCount = computed(() => items.value.length)

function handleShellActivate() {
  showDetailPanel.value = true
}
</script>

<template>
  <WidgetShell :layout-size="layoutSize" title="书签管理" @dblclick="handleShellActivate">
    <article class="bookmarks-widget">
      <WidgetLayout :layout-size="layoutSize">
        <template #1x1>
          <div class="bookmark-icon-tile" aria-label="书签管理">
            <span class="material-symbols-outlined bookmark-icon">bookmark</span>
          </div>
        </template>

        <template #1x2>
          <div class="bookmark-icon-tile bookmark-icon-tile-horizontal" aria-label="书签管理">
            <span class="material-symbols-outlined bookmark-icon">bookmark</span>
          </div>
        </template>

        <template #2x1>
          <div class="bookmark-icon-tile bookmark-icon-tile-vertical" aria-label="书签管理">
            <span class="material-symbols-outlined bookmark-icon">bookmark</span>
          </div>
        </template>

        <template #2x2>
          <div class="bookmark-icon-tile bookmark-icon-tile-large" aria-label="书签管理">
            <span class="material-symbols-outlined bookmark-icon">bookmark</span>
          </div>
        </template>

        <template #2x4>
          <div class="bookmark-icon-tile bookmark-icon-tile-wide" aria-label="书签管理">
            <span class="material-symbols-outlined bookmark-icon">bookmark</span>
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
:deep(.widget-layout) {
  padding: 0 !important;
  overflow: hidden !important;
  width: 100% !important;
  height: 100% !important;
}

.bookmarks-widget {
  border-radius: var(--widget-radius) !important;
  padding: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  overflow: hidden;
}

.bookmark-icon-tile {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  position: relative;
  background: transparent;
  color: inherit;
  padding: 0;
}

.bookmark-icon {
  font-size: 34px !important;
}

.bookmark-icon-count {
  position: absolute;
  top: 10px;
  right: 10px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  font-size: 9px;
  font-weight: 700;
  background: rgba(59, 130, 246, 0.95);
  color: #fff;
}

.bookmark-icon-tile-large .bookmark-icon,
.bookmark-icon-tile-wide .bookmark-icon {
  font-size: 42px !important;
}
</style>
