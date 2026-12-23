<script setup lang="ts">
import { ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetPanel from '../../components/itab/WidgetPanel.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import WidgetCardHeader from '../../components/itab/WidgetCardHeader.vue'
import WidgetEmpty from '../../components/itab/WidgetEmpty.vue'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import { useClipboardEngine } from './composables/useClipboardEngine'
import ClipboardModal from './components/ClipboardModal.vue'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '剪贴板'
const showDetail = ref(false)

const engine = useClipboardEngine(props.widgetId)
const {
  items,
  searchQuery,
  filteredItems,
  newItemText,
  newItemLabel,
  toastMessage,
  showToast,
  copiedItemId,
  addItem,
  deleteItem,
  clearAll,
  copyText,
} = engine
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @dblclick="showDetail = true">
    <article class="clipboard-widget" :class="[`clipboard-widget-${layoutSize}`]">
      <!-- Toast Alert Overlay -->
      <Transition name="toast-fade">
        <div v-if="showToast" class="widget-toast">
          {{ toastMessage }}
        </div>
      </Transition>

      <WidgetLayout :layout-size="layoutSize">
        <!-- 1x1 -->
        <template #1x1>
          <div
            class="clip-tile-1x1 interactive-item"
            @click.stop="
              items.length ? copyText(items[0]?.text || '', items[0]?.id) : (showDetail = true)
            "
          >
            <div class="clip-icon-wrapper">
              <span class="material-symbols-outlined clip-icon">content_paste</span>
              <span v-if="items.length > 0" class="clip-badge-count">{{ items.length }}</span>
            </div>
            <span class="clip-label-1x1">{{ items.length ? '复制最新' : '暂无数据' }}</span>
          </div>
        </template>

        <!-- 1x2 -->
        <template #1x2>
          <div class="clip-tile-1x2">
            <div v-if="items.length > 0" class="clip-list-1x2">
              <div
                v-for="item in items.slice(0, 2)"
                :key="item.id"
                class="clip-card-1x2 interactive-item"
                :title="item.text"
                @click.stop="copyText(item.text, item.id)"
              >
                <div class="card-left">
                  <span
                    class="material-symbols-outlined row-icon"
                    :class="{ 'copied-success': copiedItemId === item.id }"
                  >
                    {{ copiedItemId === item.id ? 'check_circle' : 'content_paste' }}
                  </span>
                  <div class="card-content-text">
                    <span v-if="item.label" class="card-label">{{ item.label }}</span>
                    <span class="card-text" :class="{ 'no-label': !item.label }">{{
                      item.text
                    }}</span>
                  </div>
                </div>
              </div>
            </div>
            <WidgetEmpty v-else>无记录</WidgetEmpty>

            <button
              class="add-btn-floating-1x2"
              type="button"
              title="快捷添加"
              @click.stop="showDetail = true"
            >
              <span class="material-symbols-outlined">add</span>
            </button>
          </div>
        </template>

        <!-- 2x1 -->
        <template #2x1>
          <div class="clip-tile-2x1">
            <div v-if="items.length > 0" class="clip-capsule-list">
              <div
                v-for="item in items.slice(0, 3)"
                :key="item.id"
                class="clip-capsule interactive-item"
                :title="item.text"
                @click.stop="copyText(item.text, item.id)"
              >
                <span
                  class="material-symbols-outlined capsule-icon"
                  :class="{ 'copied-success': copiedItemId === item.id }"
                >
                  {{ copiedItemId === item.id ? 'check' : 'content_paste' }}
                </span>
                <span class="capsule-text">{{ item.label || item.text }}</span>
              </div>
            </div>
            <WidgetEmpty v-else icon="content_paste_off">暂无记录</WidgetEmpty>
          </div>
        </template>

        <!-- 2x2 -->
        <template #2x2>
          <div class="clip-tile-2x2">
            <WidgetCardHeader :title="`快捷剪贴板 (${items.length})`">
              <button
                class="action-header-btn"
                type="button"
                title="展开面板"
                @click.stop="showDetail = true"
              >
                <span class="material-symbols-outlined">open_in_new</span>
              </button>
            </WidgetCardHeader>

            <div class="inline-add-row-modern">
              <input
                v-model="newItemText"
                type="text"
                placeholder="输入快捷短语，回车快速保存..."
                class="inline-input-modern"
                @keydown.enter.stop="addItem"
              />
              <button
                class="inline-add-btn-modern"
                type="button"
                title="添加"
                @click.stop="addItem"
              >
                <span class="material-symbols-outlined">send</span>
              </button>
            </div>

            <div class="clip-list-std-modern">
              <TransitionGroup name="widget-list">
                <div
                  v-for="item in items.slice(0, 4)"
                  :key="item.id"
                  class="clip-row-std-modern interactive-item"
                  :class="{ 'item-copied': copiedItemId === item.id }"
                  @click.stop="copyText(item.text, item.id)"
                >
                  <span
                    class="material-symbols-outlined list-icon-modern"
                    :class="{ 'copied-success': copiedItemId === item.id }"
                  >
                    {{ copiedItemId === item.id ? 'check_circle' : 'content_paste' }}
                  </span>
                  <div class="std-content-modern">
                    <span v-if="item.label" class="std-label-modern">{{ item.label }}</span>
                    <span class="std-text-modern" :class="{ 'no-label': !item.label }">{{
                      item.text
                    }}</span>
                  </div>
                </div>
              </TransitionGroup>
              <WidgetEmpty v-if="items.length === 0" icon="content_paste">暂无常用短语</WidgetEmpty>
            </div>
          </div>
        </template>

        <!-- 2x4 -->
        <template #2x4>
          <div class="clip-tile-2x4">
            <div class="header-controls-2x4">
              <div class="search-box-2x4">
                <span class="material-symbols-outlined search-icon-2x4">search</span>
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="搜索剪切板短语..."
                  class="search-input-2x4"
                  @click.stop
                />
              </div>
              <div class="actions-group-2x4">
                <button
                  class="icon-action-btn"
                  type="button"
                  title="管理/添加"
                  @click.stop="showDetail = true"
                >
                  <span class="material-symbols-outlined">edit_note</span>
                </button>
                <button
                  v-if="items.length > 0"
                  class="icon-action-btn danger"
                  type="button"
                  title="清空全部"
                  @click.stop="clearAll"
                >
                  <span class="material-symbols-outlined">delete_sweep</span>
                </button>
              </div>
            </div>

            <div class="quick-add-form-2x4">
              <input
                v-model="newItemLabel"
                type="text"
                placeholder="标签(可选)"
                class="quick-input label-in"
                @click.stop
              />
              <input
                v-model="newItemText"
                type="text"
                placeholder="在此输入文本内容并按回车..."
                class="quick-input text-in"
                @click.stop
                @keydown.enter.stop="addItem"
              />
              <button class="quick-submit-btn" type="button" @click.stop="addItem">
                <span class="material-symbols-outlined">add</span>
              </button>
            </div>

            <div class="clip-list-large-modern">
              <TransitionGroup name="widget-list">
                <div
                  v-for="item in filteredItems.slice(0, 7)"
                  :key="item.id"
                  class="clip-row-large-modern interactive-item"
                  :class="{ 'item-copied': copiedItemId === item.id }"
                  @click.stop="copyText(item.text, item.id)"
                >
                  <span
                    class="material-symbols-outlined list-icon-large"
                    :class="{ 'copied-success': copiedItemId === item.id }"
                  >
                    {{ copiedItemId === item.id ? 'check_circle' : 'content_paste' }}
                  </span>
                  <div class="large-content-modern">
                    <span v-if="item.label" class="large-label-modern">{{ item.label }}</span>
                    <span class="large-text-modern" :class="{ 'no-label': !item.label }">{{
                      item.text
                    }}</span>
                  </div>
                  <button
                    class="del-row-btn-modern"
                    type="button"
                    title="删除"
                    @click.stop="deleteItem(item.id)"
                  >
                    <span class="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </TransitionGroup>
              <WidgetEmpty v-if="filteredItems.length === 0" icon="search"
                >未搜索到相关记录</WidgetEmpty
              >
            </div>
            <div class="footer-stats-2x4">
              <span>共 {{ items.length }} 条记录</span>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <!-- Detail Management Overlay Panel -->
    <ClipboardModal v-if="showDetail" v-model:show="showDetail" :engine="engine" />
  </WidgetShell>
</template>

<style scoped>
.clipboard-widget {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

.interactive-item {
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.interactive-item:hover {
  transform: translateY(-1px);
}
.interactive-item:active {
  transform: scale(0.98);
}

.widget-toast {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(15, 23, 42, 0.85);
  backdrop-filter: blur(8px);
  color: #f8fafc;
  font-size: 11px;
  font-weight: 500;
  padding: 4px 12px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  z-index: 50;
  pointer-events: none;
}

.copied-success {
  color: #10b981 !important;
}

/* 1x1 */
.clip-tile-1x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 6px;
}
.clip-icon-wrapper {
  position: relative;
}
.clip-icon {
  font-size: 28px !important;
  color: var(--itab-primary, #3b82f6);
}
.clip-badge-count {
  position: absolute;
  top: -4px;
  right: -8px;
  background: #3b82f6;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 99px;
}
.clip-label-1x1 {
  font-size: 11px;
  color: var(--itab-subtext, #94a3b8);
}

/* 1x2 */
.clip-tile-1x2 {
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 12px;
  gap: 8px;
  position: relative;
}
.clip-list-1x2 {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
}
.clip-card-1x2 {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.04);
  padding: 4px 8px;
  border-radius: 6px;
  min-width: 0;
}
.card-left {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}
.row-icon {
  font-size: 16px !important;
  color: #64748b;
  flex-shrink: 0;
}
.card-content-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.card-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--itab-text, #f8fafc);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.card-text {
  font-size: 10px;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.card-text.no-label {
  font-size: 11px;
  color: var(--itab-text, #f8fafc);
}
.add-btn-floating-1x2 {
  background: transparent;
  border: 0;
  color: #94a3b8;
  cursor: pointer;
  padding: 4px;
}
.add-btn-floating-1x2:hover {
  color: #3b82f6;
}

/* 2x1 */
.clip-tile-2x1 {
  height: 100%;
  padding: 10px;
  box-sizing: border-box;
}
.clip-capsule-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  height: 100%;
  justify-content: space-around;
}
.clip-capsule {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.05);
  padding: 6px 10px;
  border-radius: 8px;
}
.capsule-icon {
  font-size: 16px !important;
  color: #64748b;
}
.capsule-text {
  font-size: 11px;
  color: var(--app-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 2x2 */
.clip-tile-2x2 {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 12px;
  box-sizing: border-box;
}
.action-header-btn {
  background: transparent;
  border: 0;
  color: #94a3b8;
  cursor: pointer;
  padding: 2px;
}
.action-header-btn:hover {
  color: #3b82f6;
}
.inline-add-row-modern {
  display: flex;
  gap: 6px;
  margin: 6px 0;
  min-width: 0;
}
.inline-input-modern {
  flex: 1;
  min-width: 0;
  width: 100%;
  background: var(--app-surface-soft);
  border: 1px solid var(--app-border);
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 11px;
  color: var(--app-text-primary);
  outline: none;
}
.inline-input-modern::placeholder {
  color: var(--app-text-muted);
}
.inline-add-btn-modern {
  background: #3b82f6;
  color: #fff;
  border: 0;
  border-radius: 6px;
  padding: 4px 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
}
.clip-list-std-modern {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  overflow-y: auto;
}
.clip-row-std-modern {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.04);
  padding: 6px 8px;
  border-radius: 6px;
}
.list-icon-modern {
  font-size: 16px !important;
  color: #64748b;
  flex-shrink: 0;
}
.std-content-modern {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.std-label-modern {
  font-size: 11px;
  font-weight: 600;
  color: var(--app-text-primary);
}
.std-text-modern {
  font-size: 10px;
  color: var(--app-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.std-text-modern.no-label {
  font-size: 11px;
  color: var(--app-text-primary);
}

/* 2x4 */
.clip-tile-2x4 {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 12px;
  box-sizing: border-box;
}
.header-controls-2x4 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.search-box-2x4 {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 2px 6px;
  flex: 1;
  max-width: 200px;
}
.search-icon-2x4 {
  font-size: 14px !important;
  color: #94a3b8;
}
.search-input-2x4 {
  background: transparent;
  border: 0;
  outline: none;
  font-size: 11px;
  color: var(--itab-text, #f8fafc);
  padding: 2px 4px;
  width: 100%;
}
.actions-group-2x4 {
  display: flex;
  gap: 4px;
}
.icon-action-btn {
  background: transparent;
  border: 0;
  color: #94a3b8;
  cursor: pointer;
  padding: 2px;
}
.icon-action-btn:hover {
  color: #3b82f6;
}
.icon-action-btn.danger:hover {
  color: #ef4444;
}
.quick-add-form-2x4 {
  display: flex;
  gap: 6px;
  margin-bottom: 6px;
}
.quick-input {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 11px;
  color: var(--itab-text, #f8fafc);
  outline: none;
}
.quick-input.label-in {
  width: 90px;
}
.quick-input.text-in {
  flex: 1;
}
.quick-submit-btn {
  background: #3b82f6;
  color: #fff;
  border: 0;
  border-radius: 6px;
  padding: 0 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
}
.clip-list-large-modern {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  overflow-y: auto;
}
.clip-row-large-modern {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(255, 255, 255, 0.04);
  padding: 4px 8px;
  border-radius: 6px;
}
.list-icon-large {
  font-size: 16px !important;
  color: #64748b;
  margin-right: 6px;
  flex-shrink: 0;
}
.large-content-modern {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}
.large-label-modern {
  font-size: 11px;
  font-weight: 600;
  color: var(--itab-text, #f8fafc);
  white-space: nowrap;
}
.large-text-modern {
  font-size: 10px;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.large-text-modern.no-label {
  font-size: 11px;
  color: var(--itab-text, #f8fafc);
}
.del-row-btn-modern {
  background: transparent;
  border: 0;
  color: #64748b;
  cursor: pointer;
  padding: 2px;
}
.del-row-btn-modern:hover {
  color: #ef4444;
}
.footer-stats-2x4 {
  font-size: 10px;
  color: #64748b;
  margin-top: 4px;
}
</style>
