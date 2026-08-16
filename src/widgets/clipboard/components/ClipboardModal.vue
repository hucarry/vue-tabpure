<script setup lang="ts">
import WidgetPanel from '../../../components/itab/WidgetPanel.vue'
import WidgetEmpty from '../../../components/itab/WidgetEmpty.vue'
import type { useClipboardEngine } from '../composables/useClipboardEngine'

const props = defineProps<{
  show: boolean
  engine: ReturnType<typeof useClipboardEngine>
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
}>()

const {
  searchQuery,
  filteredItems,
  newItemText,
  newItemLabel,
  copiedItemId,
  addItem,
  deleteItem,
  copyText,
} = props.engine
</script>

<template>
  <WidgetPanel
    :show="props.show"
    title="剪贴板短语管理"
    type="vertical"
    @update:show="emit('update:show', $event)"
  >
    <div style="padding: 24px">
      <!-- Add Form -->
      <div class="modal-add-form">
        <input
          v-model="newItemLabel"
          type="text"
          placeholder="快捷标签 (例: 个人邮箱)"
          class="text-input"
        />
        <input
          v-model="newItemText"
          type="text"
          placeholder="剪切板文本内容"
          class="text-input text-content"
          @keydown.enter="addItem"
        />
        <button class="modal-add-submit" type="button" @click="addItem">添加</button>
      </div>

      <!-- List Wrapper -->
      <div class="modal-list-wrapper">
        <div class="modal-search-row">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="在列表中搜索..."
            class="search-input"
          />
          <span class="material-symbols-outlined search-icon">search</span>
        </div>

        <div class="list-section">
          <h3>已保存短语 ({{ filteredItems.length }})</h3>
          <div class="list-items">
            <TransitionGroup name="widget-list">
              <div
                v-for="item in filteredItems"
                :key="item.id"
                class="modal-clip-row"
              >
                <div
                  class="left-parts interactive-item"
                  @click="copyText(item.text, item.id)"
                >
                  <span
                    class="material-symbols-outlined row-icon"
                    :class="{ 'copied-success': copiedItemId === item.id }"
                  >
                    {{ copiedItemId === item.id ? 'check_circle' : 'content_paste' }}
                  </span>
                  <div class="label-info">
                    <span v-if="item.label" class="row-label">{{ item.label }}</span>
                    <span
                      class="row-text"
                      :class="{ 'no-label': !item.label }"
                      >{{ item.text }}</span
                    >
                  </div>
                </div>
                <button
                  class="del-btn"
                  type="button"
                  @click="deleteItem(item.id)"
                >
                  <span class="material-symbols-outlined">delete</span>
                </button>
              </div>
            </TransitionGroup>
            <WidgetEmpty v-if="filteredItems.length === 0" icon="content_paste_off">
              暂无已保存的剪切板短语。
            </WidgetEmpty>
          </div>
        </div>
      </div>
    </div>
  </WidgetPanel>
</template>

<style scoped>
.modal-add-form {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}
.text-input {
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 13px;
  outline: none;
  background: #ffffff;
}
.text-input:focus {
  border-color: #3b82f6;
}
.text-content {
  flex: 1;
}
.modal-add-submit {
  background: #3b82f6;
  color: #fff;
  border: 0;
  border-radius: 8px;
  padding: 0 16px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.modal-add-submit:hover {
  background: #2563eb;
}

.modal-search-row {
  position: relative;
  margin-bottom: 16px;
}
.search-input {
  width: 100%;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 8px 36px 8px 12px;
  font-size: 13px;
  outline: none;
  box-sizing: border-box;
}
.search-icon {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  font-size: 18px !important;
}

.list-section h3 {
  font-size: 14px;
  font-weight: 700;
  color: #475569;
  margin: 0 0 12px 0;
}
.list-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 380px;
  overflow-y: auto;
}

.modal-clip-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #ffffff;
  transition: all 0.2s;
}
.modal-clip-row:hover {
  border-color: #3b82f6;
  background: #f8fafc;
}

.left-parts {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
  cursor: pointer;
}
.row-icon {
  font-size: 20px !important;
  color: #64748b;
}
.row-icon.copied-success {
  color: #10b981;
}

.label-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.row-label {
  font-size: 13px;
  font-weight: 700;
  color: #1e293b;
}
.row-text {
  font-size: 12px;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.row-text.no-label {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
}

.del-btn {
  background: transparent;
  border: 0;
  color: #94a3b8;
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
}
.del-btn:hover {
  color: #ef4444;
}
</style>
