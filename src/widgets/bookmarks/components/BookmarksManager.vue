<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import WidgetPanel from '../../../components/itab/WidgetPanel.vue'
import WidgetEmpty from '../../../components/itab/WidgetEmpty.vue'
import { useItabStore } from '../../../stores/itab'
import { createUniqueId } from '../../../utils/id'
import { safeOpenUrl } from '../../../utils/url'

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

// v-models mapping using defineModel (Vue 3.4+)
const show = defineModel<boolean>('show', { default: false })
const folders = defineModel<BookmarkFolder[]>('folders', { required: true })
const items = defineModel<BookmarkItem[]>('items', { required: true })
const activeFolderId = defineModel<string>('activeFolderId', { default: 'f1' })

const itabStore = useItabStore()

// Local State
const searchQuery = ref('')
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

function selectFolder(folderId: string) {
  activeFolderId.value = folderId
  searchQuery.value = ''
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
  safeOpenUrl(url, '_blank')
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
    id: createUniqueId('bookmark'),
    folderId: newBookmarkFolderId.value,
    name: newBookmarkName.value.trim(),
    url,
  }

  items.value.push(newItem)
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

  showEditBookmarkModal.value = false
}

function deleteBookmark(id: string) {
  items.value = items.value.filter((item) => item.id !== id)
  selectedItemIds.value.delete(id)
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
      id: createUniqueId('folder'),
      name: newFolderName.value.trim(),
    }
    folders.value.push(newFolder)
  }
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
  <!-- Teleported detail panel modal -->
  <WidgetPanel v-model:show="show" title="书签管理" type="horizontal">
    <template #header>
      <!-- Search Box -->
      <div class="search-box-wrapper">
        <span class="material-symbols-outlined search-icon">search</span>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜索全局书签..."
          class="widget-input pl-9"
        />
      </div>

      <!-- Integration options -->
      <div class="import-integration-wrapper">
        <span>导入到</span>
        <select v-model="targetTabId" class="widget-select">
          <option v-for="tab in itabStore.sidebarNavItems" :key="tab.id" :value="tab.id">
            {{ tab.label }}
          </option>
        </select>
        <button class="widget-btn-primary" type="button" @click="batchImportToDesktop">
          批量导入
        </button>
      </div>
    </template>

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
            <span v-if="folder.id !== 'f1' && folder.id !== 'f2'" class="folder-actions-span">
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
          <TransitionGroup name="widget-list">
            <div v-for="item in displayedBookmarks" :key="item.id" class="bookmark-table-row">
              <label class="row-checkbox-wrap">
                <input
                  type="checkbox"
                  :checked="selectedItemIds.has(item.id)"
                  @change="toggleSelectItem(item.id)"
                  class="custom-checkbox"
                />
              </label>

              <button
                class="bookmark-favicon-box"
                type="button"
                :aria-label="`打开书签：${item.name}`"
                @click="openBookmark(item.url)"
              >
                <img
                  v-if="getFavicon(item.url)"
                  :src="getFavicon(item.url)"
                  alt="favicon"
                  class="bookmark-favicon-img"
                  @error="($event.target as HTMLElement).style.display = 'none'"
                />
                <span class="bookmark-favicon-fallback">{{ item.name[0] }}</span>
              </button>

              <button
                class="bookmark-main-info"
                type="button"
                :aria-label="`打开书签：${item.name}`"
                @click="openBookmark(item.url)"
              >
                <span class="bookmark-title-text">{{ item.name }}</span>
                <span class="bookmark-url-text">{{ item.url }}</span>
              </button>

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
          </TransitionGroup>

          <WidgetEmpty v-if="displayedBookmarks.length === 0" icon="bookmark_border">
            当前无书签项，点击上方“添加书签”按钮即可新增
          </WidgetEmpty>
        </div>
      </section>
    </main>
  </WidgetPanel>

  <!-- Bookmark form modal Dialogs -->
  <Teleport to="body">
    <!-- 1. Add Bookmark Dialog -->
    <div
      v-if="showAddBookmarkModal"
      class="widget-dialog-overlay"
      @click.self="showAddBookmarkModal = false"
    >
      <div class="widget-dialog-box">
        <h3>添加书签</h3>
        <div class="widget-dialog-body">
          <div class="widget-dialog-field">
            <label>名称</label>
            <input
              v-model="newBookmarkName"
              type="text"
              placeholder="书签名称"
              class="widget-input-rect"
            />
          </div>
          <div class="widget-dialog-field">
            <label>链接 URL</label>
            <input
              v-model="newBookmarkUrl"
              type="text"
              placeholder="https://"
              class="widget-input-rect"
            />
          </div>
          <div class="widget-dialog-field">
            <label>所属分类</label>
            <select v-model="newBookmarkFolderId" class="widget-select">
              <option v-for="folder in folders" :key="folder.id" :value="folder.id">
                {{ folder.name }}
              </option>
            </select>
          </div>
        </div>
        <div class="widget-dialog-footer">
          <button class="widget-btn-cancel" @click="showAddBookmarkModal = false">取消</button>
          <button class="widget-btn-primary" @click="addBookmark">确认添加</button>
        </div>
      </div>
    </div>

    <!-- 2. Edit Bookmark Dialog -->
    <div
      v-if="showEditBookmarkModal"
      class="widget-dialog-overlay"
      @click.self="showEditBookmarkModal = false"
    >
      <div class="widget-dialog-box">
        <h3>编辑书签</h3>
        <div class="widget-dialog-body">
          <div class="widget-dialog-field">
            <label>名称</label>
            <input
              v-model="editBookmarkName"
              type="text"
              placeholder="书签名称"
              class="widget-input-rect"
            />
          </div>
          <div class="widget-dialog-field">
            <label>链接 URL</label>
            <input
              v-model="editBookmarkUrl"
              type="text"
              placeholder="https://"
              class="widget-input-rect"
            />
          </div>
          <div class="widget-dialog-field">
            <label>所属分类</label>
            <select v-model="editBookmarkFolderId" class="widget-select">
              <option v-for="folder in folders" :key="folder.id" :value="folder.id">
                {{ folder.name }}
              </option>
            </select>
          </div>
        </div>
        <div class="widget-dialog-footer">
          <button class="widget-btn-cancel" @click="showEditBookmarkModal = false">取消</button>
          <button class="widget-btn-primary" @click="saveEditBookmark">保存修改</button>
        </div>
      </div>
    </div>

    <!-- 3. Add/Edit Folder Dialog -->
    <div v-if="showFolderModal" class="widget-dialog-overlay" @click.self="showFolderModal = false">
      <div class="widget-dialog-box">
        <h3>{{ isEditingFolder ? '编辑分类' : '新建分类' }}</h3>
        <div class="widget-dialog-body">
          <div class="widget-dialog-field">
            <label>分类名称</label>
            <input
              v-model="newFolderName"
              type="text"
              placeholder="例如: 设计资源"
              class="widget-input-rect"
            />
          </div>
        </div>
        <div class="widget-dialog-footer">
          <button class="widget-btn-cancel" @click="showFolderModal = false">取消</button>
          <button class="widget-btn-primary" @click="saveFolder">保存</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/* Teleported Fullscreen Manager Panel Styling */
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
  padding: 0;
  color: inherit;
  font: inherit;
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
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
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
</style>
