<script setup lang="ts">
import { useItabStore } from '../../stores/itab'

const emit = defineEmits<{
  openClearPanel: []
}>()

const itabStore = useItabStore()
</script>

<template>
  <div class="settings-group-stack">
    <div class="settings-card p-5 flex flex-col gap-6">
      <div class="reset-row">
        <div class="reset-copy">
          <span class="font-medium text-[14px] text-gray-800">重置设置</span>
          <span class="text-xs text-gray-400 leading-normal">
            重置成默认配置，如壁纸、布局，但不会重置图标
          </span>
        </div>
        <button class="btn-reset" type="button" @click="itabStore.resetConfigSettings">重置</button>
      </div>

      <div class="card-inner-divider"></div>

      <div class="reset-row">
        <div class="reset-copy">
          <span class="font-medium text-[14px] text-gray-800">重置图标</span>
          <span class="text-xs text-gray-400 leading-normal">重置您的图标成默认</span>
        </div>
        <button class="btn-reset" type="button" @click="itabStore.resetIconSettings">重置</button>
      </div>

      <div class="card-inner-divider"></div>

      <div class="reset-row">
        <div class="reset-copy">
          <span class="font-medium text-[14px] text-gray-800">清空与删除频道管理</span>
          <span class="text-xs text-gray-400 leading-normal">
            管理各个频道的分组：可选择清空频道内容或直接删除整个频道
          </span>
        </div>
        <button class="btn-reset" type="button" @click="emit('openClearPanel')">管理</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings-group-stack {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 12px;
}

.settings-card {
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 16px;
  background: #fff;
  color: #1f2937;
}

.reset-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.reset-copy {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}

.card-inner-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.05);
}

.btn-reset {
  flex-shrink: 0;
  border: 1px solid rgba(239, 68, 68, 0.15);
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.07);
  color: #ef4444;
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
  padding: 6px 16px;
  transition: all 150ms ease;
}

.btn-reset:hover {
  border-color: rgba(239, 68, 68, 0.3);
  background: rgba(239, 68, 68, 0.15);
  color: #dc2626;
}
</style>
