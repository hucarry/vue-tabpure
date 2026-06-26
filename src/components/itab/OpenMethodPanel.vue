<script setup lang="ts">
import SettingsSwitch from './SettingsSwitch.vue'

const newTabSearch = defineModel<boolean>('newTabSearch', { required: true })
const newTabIcon = defineModel<boolean>('newTabIcon', { required: true })
</script>

<template>
  <div class="settings-group-stack">
    <div class="settings-card p-5 flex flex-col gap-6">
      <div class="flex justify-between items-center">
        <div class="flex flex-col gap-0.5">
          <span class="font-medium text-[14px] text-gray-800">新标签页打开搜索结果</span>
          <span class="text-xs text-gray-400">在输入搜索词并敲击回车时打开新页面</span>
        </div>
        <SettingsSwitch v-model="newTabSearch" />
      </div>

      <div class="card-inner-divider"></div>

      <div class="flex justify-between items-center">
        <div class="flex flex-col gap-0.5">
          <span class="font-medium text-[14px] text-gray-800">新标签页打开图标</span>
          <span class="text-xs text-gray-400">点击主页的图标链接时在独立的标签页打开</span>
        </div>
        <SettingsSwitch v-model="newTabIcon" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings-group-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.settings-card {
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
  color: #1f2937;
}

.card-inner-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.05);
}
</style>
