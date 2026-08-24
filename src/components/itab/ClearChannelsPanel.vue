<script setup lang="ts">
import { useSettingsClearPanel } from '../../composables/useSettingsClearPanel'
import { useItabStore } from '../../stores/itab'

const { isClearPanelOpen, clearPanelActions, openClearPanel, submitClearPanel } =
  useSettingsClearPanel()
const itabStore = useItabStore()

defineExpose({
  open: openClearPanel,
})
</script>

<template>
  <Transition name="fade">
    <div v-if="isClearPanelOpen" class="clear-panel-overlay" @click.self="isClearPanelOpen = false">
      <div class="clear-panel-modal">
        <header class="clear-panel-header">
          <h3 class="font-bold text-[15px] text-gray-800">清空与删除频道</h3>
          <button class="clear-panel-close-btn" type="button" @click="isClearPanelOpen = false">
            <span class="material-symbols-outlined text-[20px]">close</span>
          </button>
        </header>
        <p class="text-xs text-gray-400 mb-4 leading-normal">
          请选择各个频道的操作。清空仅清除图标与组件，删除将连同频道一起移除。
        </p>
        <div class="clear-panel-list">
          <div v-for="item in itabStore.sidebarNavItems" :key="item.id" class="clear-panel-item">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[18px] text-gray-500">{{
                item.icon
              }}</span>
              <span class="text-sm text-gray-700 font-medium truncate max-w-[120px]">{{
                item.label
              }}</span>
            </div>
            <div
              class="flex border border-gray-200/80 rounded-lg overflow-hidden text-[11px] bg-white"
            >
              <button
                class="px-3 py-1 transition-colors"
                :class="
                  clearPanelActions[item.id] === 'clear'
                    ? 'bg-amber-50 text-amber-600 font-bold'
                    : 'text-gray-500 hover:bg-gray-50'
                "
                type="button"
                @click="
                  clearPanelActions[item.id] =
                    clearPanelActions[item.id] === 'clear' ? undefined : 'clear'
                "
              >
                清空
              </button>
              <button
                class="px-3 py-1 border-l border-gray-200/80 transition-colors"
                :class="
                  clearPanelActions[item.id] === 'delete'
                    ? 'bg-red-50 text-red-600 font-bold'
                    : 'text-gray-500 hover:bg-gray-50'
                "
                type="button"
                @click="
                  clearPanelActions[item.id] =
                    clearPanelActions[item.id] === 'delete' ? undefined : 'delete'
                "
              >
                删除
              </button>
            </div>
          </div>
        </div>
        <footer class="clear-panel-footer">
          <button class="clear-panel-cancel-btn" type="button" @click="isClearPanelOpen = false">
            取消
          </button>
          <button class="clear-panel-confirm-btn" type="button" @click="submitClearPanel">
            确定执行
          </button>
        </footer>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.clear-panel-overlay {
  position: fixed;
  inset: 0;
  z-index: 10010;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
}

.clear-panel-modal {
  display: flex;
  width: 380px;
  max-width: 100%;
  flex-direction: column;
  border-radius: 20px;
  background: #ffffff;
  box-shadow:
    0 20px 25px -5px rgba(0, 0, 0, 0.1),
    0 10px 10px -5px rgba(0, 0, 0, 0.04);
  padding: 20px;
}

.clear-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.clear-panel-close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  background: transparent;
  color: #9ca3af;
  cursor: pointer;
}

.clear-panel-close-btn:hover {
  color: #4b5563;
}

.clear-panel-list {
  display: flex;
  max-height: 240px;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
  margin-bottom: 20px;
  padding-right: 6px;
}

.clear-panel-list::-webkit-scrollbar {
  width: 5px;
}

.clear-panel-list::-webkit-scrollbar-track {
  background: transparent;
}

.clear-panel-list::-webkit-scrollbar-thumb {
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.12);
}

.clear-panel-list::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.22);
}

.clear-panel-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border: 1px solid rgba(0, 0, 0, 0.03);
  border-radius: 12px;
  background: #f9fafb;
  padding: 8px 12px;
}

.clear-panel-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.clear-panel-cancel-btn {
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 8px;
  background: #ffffff;
  color: #4b5563;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  padding: 8px 16px;
  transition: all 150ms;
}

.clear-panel-cancel-btn:hover {
  background: #f9fafb;
}

.clear-panel-confirm-btn {
  border: 1px solid rgba(239, 68, 68, 0.15);
  border-radius: 8px;
  background: #ef4444;
  color: #ffffff;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  padding: 8px 16px;
  transition: all 150ms;
}

.clear-panel-confirm-btn:hover {
  background: #dc2626;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 200ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
