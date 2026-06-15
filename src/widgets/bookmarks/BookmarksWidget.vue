<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import type { LayoutSize } from '../../types/itab'
import { useItabStore } from '../../stores/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const itabStore = useItabStore()

// State
const showDetailPanel = ref(false)
const searchQuery = ref('')
const activeFolderId = ref('f1')
const selectedItemIds = ref<Set<string>>(new Set())
const targetTabId = ref(itabStore.activeTab || 'office')

// Dialog Forms State
const showAddBookmarkModal = ref(false)
const showEditBookmarkModal = ref(false)
const showFolderModal = ref(false)

// Form Fields
const newBookmarkName = ref('')
const newBookmarkUrl = ref('')
const newBookmarkFolderId = ref('f1')

const editingBookmarkId = ref('')
const editBookmarkName = ref('')
const editBookmarkUrl = ref('')
const editBookmarkFolderId = ref('f1')

const newFolderName = ref('')
const isEditingFolder = ref(false)
const editingFolderId = ref('')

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

// Data initialization
const folders = ref<BookmarkFolder[]>(loadFolders())
const items = ref<BookmarkItem[]>(loadItems())

function loadFolders(): BookmarkFolder[] {
  const raw = localStorage.getItem(foldersStorageKey)
  if (raw) {
    try {
      return JSON.parse(raw)
    } catch {
      return defaultFolders
    }
  }
  localStorage.setItem(foldersStorageKey, JSON.stringify(defaultFolders))
  return defaultFolders
}

function loadItems(): BookmarkItem[] {
  const raw = localStorage.getItem(itemsStorageKey)
  if (raw) {
    try {
      return JSON.parse(raw)
    } catch {
      return defaultItems
    }
  }
  localStorage.setItem(itemsStorageKey, JSON.stringify(defaultItems))
  return defaultItems
}

function saveFolders() {
  localStorage.setItem(foldersStorageKey, JSON.stringify(folders.value))
}

function saveItems() {
  localStorage.setItem(itemsStorageKey, JSON.stringify(items.value))
}

// Computed stats
const folderCounts = computed(() => {
  const map: Record<string, number> = {}
  folders.value.forEach((f) => {
    map[f.id] = items.value.filter((item) => item.folderId === f.id).length
  })
  return map
})

// Current folder's bookmarks or filtered ones
const displayedBookmarks = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (query) {
    return items.value.filter(
      (item) => item.name.toLowerCase().includes(query) || item.url.toLowerCase().includes(query),
    )
  }
  return items.value.filter((item) => item.folderId === activeFolderId.value)
})

// Select / Checkbox helpers
const isAllSelected = computed(() => {
  if (displayedBookmarks.value.length === 0) return false
  return displayedBookmarks.value.every((item) => selectedItemIds.value.has(item.id))
})

function toggleSelectAll() {
  if (isAllSelected.value) {
    displayedBookmarks.value.forEach((item) => selectedItemIds.value.delete(item.id))
  } else {
    displayedBookmarks.value.forEach((item) => selectedItemIds.value.add(item.id))
  }
}

function toggleSelectItem(id: string) {
  if (selectedItemIds.value.has(id)) {
    selectedItemIds.value.delete(id)
  } else {
    selectedItemIds.value.add(id)
  }
}

// Drag safety double-click handling
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)
const dragClickThreshold = 6

function handlePointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  pointerStart.value = { x: event.clientX, y: event.clientY }
  hasDragged.value = false
}

function handlePointerMove(event: PointerEvent) {
  if (!pointerStart.value) return
  if (
    Math.hypot(event.clientX - pointerStart.value.x, event.clientY - pointerStart.value.y) >
    dragClickThreshold
  ) {
    hasDragged.value = true
  }
}

function openDetailPanel(event: PointerEvent | MouseEvent) {
  if (event.button !== 0) return
  const dragged = hasDragged.value
  pointerStart.value = null
  hasDragged.value = false

  if (dragged) return

  const target = event.target as HTMLElement
  if (target.closest('a') || target.closest('button')) return

  showDetailPanel.value = true
}

function selectFolder(folderId: string) {
  activeFolderId.value = folderId
  searchQuery.value = ''
}

function closeDetailPanel() {
  showDetailPanel.value = false
}

// Actions
function getFavicon(url: string) {
  try {
    const domain = new URL(url).hostname
    return `https://favicon.duckduckgo.com/g/?url=${encodeURIComponent(url)}`
  } catch {
    return ''
  }
}

function openBookmark(url: string) {
  window.open(url, '_blank')
}

// Add/Edit Bookmarks
function openAddBookmark() {
  newBookmarkName.value = ''
  newBookmarkUrl.value = ''
  newBookmarkFolderId.value = activeFolderId.value
  showAddBookmarkModal.value = true
}

function addBookmark() {
  if (!newBookmarkName.value.trim() || !newBookmarkUrl.value.trim()) return

  let url = newBookmarkUrl.value.trim()
  if (!/^https?:\/\//i.test(url)) {
    url = 'https://' + url
  }

  const newItem: BookmarkItem = {
    id: `bookmark_${Date.now()}`,
    folderId: newBookmarkFolderId.value,
    name: newBookmarkName.value.trim(),
    url,
  }

  items.value.push(newItem)
  saveItems()
  showAddBookmarkModal.value = false
}

function openEditBookmark(item: BookmarkItem) {
  editingBookmarkId.value = item.id
  editBookmarkName.value = item.name
  editBookmarkUrl.value = item.url
  editBookmarkFolderId.value = item.folderId
  showEditBookmarkModal.value = true
}

function saveEditBookmark() {
  if (!editBookmarkName.value.trim() || !editBookmarkUrl.value.trim()) return

  let url = editBookmarkUrl.value.trim()
  if (!/^https?:\/\//i.test(url)) {
    url = 'https://' + url
  }

  items.value = items.value.map((item) => {
    if (item.id === editingBookmarkId.value) {
      return {
        ...item,
        name: editBookmarkName.value.trim(),
        url,
        folderId: editBookmarkFolderId.value,
      }
    }
    return item
  })

  saveItems()
  showEditBookmarkModal.value = false
}

function deleteBookmark(id: string) {
  items.value = items.value.filter((item) => item.id !== id)
  selectedItemIds.value.delete(id)
  saveItems()
}

// Folders crud
function openAddFolder() {
  newFolderName.value = ''
  isEditingFolder.value = false
  showFolderModal.value = true
}

function openEditFolder(folder: BookmarkFolder) {
  newFolderName.value = folder.name
  editingFolderId.value = folder.id
  isEditingFolder.value = true
  showFolderModal.value = true
}

function saveFolder() {
  if (!newFolderName.value.trim()) return
  if (isEditingFolder.value) {
    folders.value = folders.value.map((f) => {
      if (f.id === editingFolderId.value) {
        return { ...f, name: newFolderName.value.trim() }
      }
      return f
    })
  } else {
    const newFolder: BookmarkFolder = {
      id: `folder_${Date.now()}`,
      name: newFolderName.value.trim(),
    }
    folders.value.push(newFolder)
  }
  saveFolders()
  showFolderModal.value = false
}

function deleteFolder(id: string) {
  if (folders.value.length <= 1) {
    alert('请至少保留一个分类文件夹')
    return
  }

  if (confirm('确定删除该分类文件夹及其中所有的书签吗？')) {
    folders.value = folders.value.filter((f) => f.id !== id)
    items.value = items.value.filter((item) => item.folderId !== id)
    saveFolders()
    saveItems()
    if (activeFolderId.value === id) {
      activeFolderId.value = folders.value[0]?.id || ''
    }
  }
}

// Batch Import directly into desktop tabs via Pinia store
function batchImportToDesktop() {
  const selectedList = displayedBookmarks.value.filter((item) => selectedItemIds.value.has(item.id))
  if (selectedList.length === 0) {
    alert('请先勾选需要导入的书签')
    return
  }

  selectedList.forEach((item) => {
    itabStore.addLinkToTab(targetTabId.value, {
      label: item.name,
      url: item.url,
      iconText: item.name[0] || '书',
      imageBgColor: 'rgba(59, 130, 246, 0.4)',
    })
  })

  alert(
    `成功导入 ${selectedList.length} 个书签至「${itabStore.sidebarNavItems.find((t) => t.id === targetTabId.value)?.label || '指定分类'}」`,
  )
  selectedItemIds.value.clear()
}

function importSingleToDesktop(item: BookmarkItem) {
  itabStore.addLinkToTab(targetTabId.value, {
    label: item.name,
    url: item.url,
    iconText: item.name[0] || '书',
    imageBgColor: 'rgba(59, 130, 246, 0.4)',
  })
  alert(
    `成功导入「${item.name}」至「${itabStore.sidebarNavItems.find((t) => t.id === targetTabId.value)?.label || '指定分类'}」`,
  )
}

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

watch(
  () => itabStore.activeTab,
  (newTab) => {
    if (newTab) {
      targetTabId.value = newTab
    }
  },
)
</script>

<template>
  <div
    class="bookmarks-widget-shell"
    :class="`bookmarks-widget-shell-${layoutSize}`"
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @click="openDetailPanel"
  >
    <!-- 1x1 Minimal Layout -->
    <article v-if="layoutSize === '1x1'" class="bookmarks-widget bookmarks-widget-1x1">
      <div class="bookmark-badge">
        <span class="material-symbols-outlined icon-large">bookmark</span>
      </div>
      <span class="label-1x1">书签管理</span>
    </article>

    <!-- 1x2 Horizontal Layout -->
    <article v-else-if="layoutSize === '1x2'" class="bookmarks-widget bookmarks-widget-1x2">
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
    </article>

    <!-- 2x1 Vertical Layout -->
    <article v-else-if="layoutSize === '2x1'" class="bookmarks-widget bookmarks-widget-2x1">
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
    </article>

    <!-- 2x2 Standard Layout -->
    <article v-else-if="layoutSize === '2x2'" class="bookmarks-widget bookmarks-widget-2x2">
      <header class="widget-header-row">
        <h3>书签管理</h3>
        <button class="header-import-btn" type="button" @click.stop="showDetailPanel = true">
          <span class="material-symbols-outlined btn-icon-small">launch</span>
          <span>面板</span>
        </button>
      </header>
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
    </article>

    <!-- 2x4 Wide Layout -->
    <article v-else class="bookmarks-widget bookmarks-widget-2x4">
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
            <div v-if="getFolderItems(activeFolderId).length === 0" class="empty-panel-state">
              无快捷书签
            </div>
          </div>
        </div>
      </div>
    </article>

    <!-- Label underneath card -->
    <span class="bookmarks-widget-label">书签管理</span>

    <!-- Teleported detail panel modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showDetailPanel" class="bookmarks-modal-overlay" @click.self="closeDetailPanel">
          <div class="bookmarks-modal-container">
            <!-- Modal Header -->
            <header class="modal-header">
              <!-- Search Box -->
              <div class="search-box-wrapper">
                <span class="material-symbols-outlined search-icon">search</span>
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="搜索全局书签..."
                  class="modal-search-input"
                />
              </div>

              <!-- Integration options -->
              <div class="import-integration-wrapper">
                <span>导入到</span>
                <div class="select-dropdown-container">
                  <select v-model="targetTabId" class="header-select">
                    <option v-for="tab in itabStore.sidebarNavItems" :key="tab.id" :value="tab.id">
                      {{ tab.label }}
                    </option>
                  </select>
                </div>
                <button class="batch-import-btn" type="button" @click="batchImportToDesktop">
                  批量导入
                </button>
              </div>

              <div class="modal-window-actions">
                <button class="modal-close-btn" type="button" @click="closeDetailPanel">
                  <span class="material-symbols-outlined">close</span>
                </button>
              </div>
            </header>

            <!-- Modal Content Layout -->
            <main class="modal-layout">
              <!-- Left Sidebar: folders list -->
              <aside class="modal-sidebar">
                <div class="sidebar-list">
                  <button
                    v-for="folder in folders"
                    :key="folder.id"
                    class="sidebar-item"
                    :class="{ active: activeFolderId === folder.id && !searchQuery }"
                    type="button"
                    @click="selectFolder(folder.id)"
                  >
                    <span class="material-symbols-outlined folder-icon-colored">folder</span>
                    <span class="folder-name-label">{{ folder.name }}</span>
                    <span class="folder-count">{{ folderCounts[folder.id] || 0 }}</span>
                    <!-- Hover actions for custom folders -->
                    <span
                      v-if="folder.id !== 'f1' && folder.id !== 'f2'"
                      class="folder-actions-span"
                    >
                      <span
                        class="material-symbols-outlined edit-f-btn"
                        @click.stop="openEditFolder(folder)"
                        >edit</span
                      >
                      <span
                        class="material-symbols-outlined delete-f-btn"
                        @click.stop="deleteFolder(folder.id)"
                        >delete</span
                      >
                    </span>
                  </button>
                </div>
                <button class="add-folder-btn" type="button" @click="openAddFolder">
                  <span class="material-symbols-outlined">add</span>
                  <span>新建分类</span>
                </button>
              </aside>

              <!-- Right Workspace: bookmarks table -->
              <section class="modal-workspace">
                <div class="workspace-actions-row">
                  <label class="select-all-label">
                    <input
                      type="checkbox"
                      :checked="isAllSelected"
                      @change="toggleSelectAll"
                      class="custom-checkbox"
                    />
                    <span>全选</span>
                  </label>
                  <button class="add-bookmark-btn" type="button" @click="openAddBookmark">
                    <span class="material-symbols-outlined">add_link</span>
                    <span>添加书签</span>
                  </button>
                </div>

                <!-- Bookmarks List -->
                <div class="bookmarks-scroll-list">
                  <div v-for="item in displayedBookmarks" :key="item.id" class="bookmark-table-row">
                    <label class="row-checkbox-wrap">
                      <input
                        type="checkbox"
                        :checked="selectedItemIds.has(item.id)"
                        @change="toggleSelectItem(item.id)"
                        class="custom-checkbox"
                      />
                    </label>

                    <div class="bookmark-favicon-box" @click="openBookmark(item.url)">
                      <img
                        v-if="getFavicon(item.url)"
                        :src="getFavicon(item.url)"
                        alt="favicon"
                        class="bookmark-favicon-img"
                        @error="($event.target as HTMLElement).style.display = 'none'"
                      />
                      <span class="bookmark-favicon-fallback">{{ item.name[0] }}</span>
                    </div>

                    <div class="bookmark-main-info" @click="openBookmark(item.url)">
                      <span class="bookmark-title-text">{{ item.name }}</span>
                      <span class="bookmark-url-text">{{ item.url }}</span>
                    </div>

                    <!-- Actions on hover -->
                    <div class="row-hover-actions">
                      <button
                        class="action-btn add-btn"
                        type="button"
                        title="导入到当前桌面选项卡"
                        @click="importSingleToDesktop(item)"
                      >
                        <span class="material-symbols-outlined">add</span>
                      </button>
                      <button
                        class="action-btn edit-btn"
                        type="button"
                        title="编辑书签"
                        @click="openEditBookmark(item)"
                      >
                        <span class="material-symbols-outlined">edit</span>
                      </button>
                      <button
                        class="action-btn delete-btn"
                        type="button"
                        title="删除书签"
                        @click="deleteBookmark(item.id)"
                      >
                        <span class="material-symbols-outlined">delete</span>
                      </button>
                    </div>
                  </div>

                  <div v-if="displayedBookmarks.length === 0" class="empty-bookmarks-state">
                    <span class="material-symbols-outlined empty-icon">bookmark_border</span>
                    <p>当前无书签项，点击上方“添加书签”按钮即可新增</p>
                  </div>
                </div>
              </section>
            </main>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Bookmark form modal Dialogs -->
    <Teleport to="body">
      <!-- 1. Add Bookmark Dialog -->
      <div
        v-if="showAddBookmarkModal"
        class="dialog-overlay"
        @click.self="showAddBookmarkModal = false"
      >
        <div class="dialog-box">
          <h3>添加书签</h3>
          <div class="dialog-body">
            <div class="dialog-field">
              <label>名称</label>
              <input v-model="newBookmarkName" type="text" placeholder="书签名称" />
            </div>
            <div class="dialog-field">
              <label>链接 URL</label>
              <input v-model="newBookmarkUrl" type="text" placeholder="https://" />
            </div>
            <div class="dialog-field">
              <label>所属分类</label>
              <select v-model="newBookmarkFolderId">
                <option v-for="folder in folders" :key="folder.id" :value="folder.id">
                  {{ folder.name }}
                </option>
              </select>
            </div>
          </div>
          <div class="dialog-footer">
            <button class="dialog-btn-cancel" @click="showAddBookmarkModal = false">取消</button>
            <button class="dialog-btn-confirm" @click="addBookmark">确认添加</button>
          </div>
        </div>
      </div>

      <!-- 2. Edit Bookmark Dialog -->
      <div
        v-if="showEditBookmarkModal"
        class="dialog-overlay"
        @click.self="showEditBookmarkModal = false"
      >
        <div class="dialog-box">
          <h3>编辑书签</h3>
          <div class="dialog-body">
            <div class="dialog-field">
              <label>名称</label>
              <input v-model="editBookmarkName" type="text" placeholder="书签名称" />
            </div>
            <div class="dialog-field">
              <label>链接 URL</label>
              <input v-model="editBookmarkUrl" type="text" placeholder="https://" />
            </div>
            <div class="dialog-field">
              <label>所属分类</label>
              <select v-model="editBookmarkFolderId">
                <option v-for="folder in folders" :key="folder.id" :value="folder.id">
                  {{ folder.name }}
                </option>
              </select>
            </div>
          </div>
          <div class="dialog-footer">
            <button class="dialog-btn-cancel" @click="showEditBookmarkModal = false">取消</button>
            <button class="dialog-btn-confirm" @click="saveEditBookmark">保存修改</button>
          </div>
        </div>
      </div>

      <!-- 3. Add/Edit Folder Dialog -->
      <div v-if="showFolderModal" class="dialog-overlay" @click.self="showFolderModal = false">
        <div class="dialog-box">
          <h3>{{ isEditingFolder ? '编辑分类' : '新建分类' }}</h3>
          <div class="dialog-body">
            <div class="dialog-field">
              <label>分类名称</label>
              <input v-model="newFolderName" type="text" placeholder="例如: 设计资源" />
            </div>
          </div>
          <div class="dialog-footer">
            <button class="dialog-btn-cancel" @click="showFolderModal = false">取消</button>
            <button class="dialog-btn-confirm" @click="saveFolder">保存</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
/* Common variables and transitions */
.bookmarks-widget-shell {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-4: calc(3 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));
}

.bookmarks-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
}
.bookmarks-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
}
.bookmarks-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
}
.bookmarks-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.bookmarks-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}

.bookmarks-widget-shell-1x1 .bookmarks-widget {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.bookmarks-widget-shell-1x2 .bookmarks-widget {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.bookmarks-widget-shell-2x1 .bookmarks-widget {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.bookmarks-widget-shell-2x2 .bookmarks-widget,
.bookmarks-widget-shell-2x4 .bookmarks-widget {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}

.bookmarks-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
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
.bookmarks-widget-1x1 {
  align-items: center;
  justify-content: center;
  gap: 8px;
}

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
  transition: all 150ms;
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
.bookmarks-widget-2x4 {
  padding: 0;
}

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

/* 桌面小标签样式 */
.bookmarks-widget-label {
  position: absolute;
  top: calc(100% + 0px);
  left: var(--label-center-x);
  display: flex;
  max-width: calc(100% + 32px);
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.72);
  font-size: 11.2px;
  font-weight: 700;
  line-height: 17.6px;
  text-overflow: ellipsis;
  transform: translateX(-50%);
  white-space: nowrap;
}

/* Teleported Fullscreen Manager Panel Styling */
.bookmarks-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(25px);
  z-index: 9999;
  display: flex;
  justify-content: center;
  align-items: center;
}

.bookmarks-modal-container {
  position: relative;
  width: min(1000px, 94vw);
  height: min(680px, 88vh);
  background: rgba(30, 35, 45, 0.65);
  backdrop-filter: blur(50px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 28px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.15),
    0 30px 70px rgba(0, 0, 0, 0.6);
  color: #fff;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* Manager Header */
.modal-header {
  height: 72px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: center;
  padding: 0 24px;
  gap: 24px;
}

.search-box-wrapper {
  position: relative;
  flex: 1;
  max-width: 360px;
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.4);
  font-size: 18px;
}

.modal-search-input {
  width: 100%;
  height: 38px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 99px;
  padding: 8px 12px 8px 36px;
  color: #fff;
  outline: none;
  font-size: 13px;
  transition: all 150ms;
}

.modal-search-input:focus {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.2);
}

.import-integration-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-left: auto;
}

.import-integration-wrapper span {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
}

.select-dropdown-container {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  padding: 4px 10px;
  display: flex;
  align-items: center;
}

.header-select {
  background: transparent;
  border: 0;
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  outline: none;
  cursor: pointer;
  padding-right: 16px;
}

.header-select option {
  background: rgb(30, 35, 45);
  color: #fff;
}

.batch-import-btn {
  background: #3b82f6;
  border: 0;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  border-radius: 10px;
  padding: 8px 18px;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(59, 130, 246, 0.3);
  transition: all 180ms ease;
}

.batch-import-btn:hover {
  background: #2563eb;
  transform: translateY(-1px);
}

.modal-window-actions {
  display: flex;
  align-items: center;
}

.modal-close-btn {
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 150ms;
}

.modal-close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

/* Manager Layout */
.modal-layout {
  flex: 1;
  display: flex;
  min-height: 0;
}

.modal-sidebar {
  width: 200px;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  padding: 20px 12px;
  display: flex;
  flex-direction: column;
  background: rgba(0, 0, 0, 0.05);
}

.sidebar-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  overflow-y: auto;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  background: transparent;
  border: 0;
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 180ms;
  position: relative;
  text-align: left;
}

.sidebar-item:hover {
  background: rgba(255, 255, 255, 0.04);
  color: #fff;
}

.sidebar-item.active {
  background: rgba(59, 130, 246, 0.15);
  color: #3b82f6;
  font-weight: 600;
}

.folder-icon-colored {
  font-size: 18px !important;
  color: #f59e0b;
  flex-shrink: 0;
}

.sidebar-item.active .folder-icon-colored {
  color: #3b82f6;
}

.folder-name-label {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding-right: 4px;
}

.folder-count {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.4);
  background: rgba(255, 255, 255, 0.06);
  border-radius: 4px;
  padding: 1px 4px;
  flex-shrink: 0;
}

.sidebar-item.active .folder-count {
  background: rgba(59, 130, 246, 0.2);
  color: #3b82f6;
}

.folder-actions-span {
  display: none;
  align-items: center;
  gap: 4px;
  position: absolute;
  right: 8px;
  background: rgba(30, 35, 45, 0.95);
  padding: 2px 4px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.sidebar-item:hover .folder-actions-span {
  display: flex;
}

.edit-f-btn,
.delete-f-btn {
  font-size: 13px !important;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
}

.edit-f-btn:hover {
  color: #3b82f6;
}

.delete-f-btn:hover {
  color: #ef4444;
}

.add-folder-btn {
  margin-top: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 36px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px dashed rgba(255, 255, 255, 0.15);
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.65);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 150ms;
}

.add-folder-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.25);
  color: #fff;
}

/* Workspace section */
.modal-workspace {
  flex: 1;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.workspace-actions-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.select-all-label {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
}

.custom-checkbox {
  width: 16px;
  height: 16px;
  accent-color: #3b82f6;
  border-radius: 4px;
  cursor: pointer;
}

.add-bookmark-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  padding: 6px 14px;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 150ms;
}

.add-bookmark-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: translateY(-0.5px);
}

.bookmarks-scroll-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-right: 4px;
}

.bookmarks-scroll-list::-webkit-scrollbar {
  width: 5px;
}

.bookmarks-scroll-list::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 99px;
}

/* Table rows */
.bookmark-table-row {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 14px;
  gap: 16px;
  position: relative;
  transition: all 180ms ease;
}

.bookmark-table-row:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.08);
}

.row-checkbox-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
}

.bookmark-favicon-box {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
  overflow: hidden;
  position: relative;
}

.bookmark-favicon-img {
  width: 18px;
  height: 18px;
  object-fit: contain;
  z-index: 2;
}

.bookmark-favicon-fallback {
  font-size: 12px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.6);
  position: absolute;
  z-index: 1;
}

.bookmark-main-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  cursor: pointer;
}

.bookmark-title-text {
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bookmark-url-text {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 2px;
}

/* Hover actions */
.row-hover-actions {
  display: none;
  align-items: center;
  gap: 6px;
  background: rgba(30, 35, 45, 0.95);
  padding: 4px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
  position: absolute;
  right: 16px;
}

.bookmark-table-row:hover .row-hover-actions {
  display: flex;
}

.action-btn {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: 0;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 150ms;
}

.action-btn:hover {
  transform: scale(1.08);
}

.action-btn span {
  font-size: 16px !important;
}

.add-btn {
  background: #f59e0b;
}

.edit-btn {
  background: #3b82f6;
}

.delete-btn {
  background: #ef4444;
}

.empty-bookmarks-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  color: rgba(255, 255, 255, 0.35);
  gap: 12px;
}

.empty-icon {
  font-size: 48px !important;
}

.empty-bookmarks-state p {
  font-size: 12px;
}

/* Dialog designs */
.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(8px);
  z-index: 10000;
  display: flex;
  justify-content: center;
  align-items: center;
}

.dialog-box {
  background: rgba(30, 35, 45, 0.95);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  width: min(420px, 90vw);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
  padding: 24px;
  color: #fff;
}

.dialog-box h3 {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 20px;
}

.dialog-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.dialog-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.dialog-field label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.55);
}

.dialog-field input,
.dialog-field select {
  height: 38px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  padding: 0 12px;
  color: #fff;
  outline: none;
  font-size: 13px;
}

.dialog-field select option {
  background: rgb(30, 35, 45);
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
}

.dialog-btn-cancel {
  background: rgba(255, 255, 255, 0.08);
  border: 0;
  color: rgba(255, 255, 255, 0.8);
  border-radius: 8px;
  padding: 8px 18px;
  font-size: 13px;
  cursor: pointer;
  transition: all 150ms;
}

.dialog-btn-cancel:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
}

.dialog-btn-confirm {
  background: #3b82f6;
  border: 0;
  color: #fff;
  border-radius: 8px;
  padding: 8px 18px;
  font-size: 13px;
  cursor: pointer;
  font-weight: 600;
  transition: all 150ms;
}

.dialog-btn-confirm:hover {
  background: #2563eb;
}

/* Animations */
.fade-enter-active,
.fade-leave-active {
  transition:
    opacity 200ms ease,
    transform 200ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: scale(0.98);
}
</style>
