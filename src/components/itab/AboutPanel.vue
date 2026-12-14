<script setup lang="ts">
import { version } from '../../../package.json'
</script>

<template>
  <div class="settings-group-stack">
    <div class="settings-card p-6 flex flex-col items-center text-center gap-4">
      <div class="brand-icon">
        <span class="material-symbols-outlined text-white text-[36px]">rocket_launch</span>
      </div>
      <div class="flex flex-col gap-1">
        <span class="font-bold text-[18px] text-gray-800">TabPure</span>
        <span class="text-xs text-gray-400">Version {{ version }}</span>
      </div>
      <p class="text-xs text-gray-500 leading-relaxed max-w-[260px]">
        完全免费、无广告、无内购订阅的轻量级主页扩展，支持自由网格布局、实用小组件、壁纸库与 WebDAV 加密备份。
      </p>
    </div>

    <div class="settings-card p-5 flex flex-col gap-4">
      <div class="meta-row">
        <span class="text-gray-500 font-medium">项目名称</span>
        <span class="text-gray-700 font-semibold">vue-tabpure</span>
      </div>
      <div class="card-inner-divider"></div>
      <div class="meta-row">
        <span class="text-gray-500 font-medium">技术栈</span>
        <span class="text-gray-700 font-semibold">Vue 3 + Vite + Pinia</span>
      </div>
      <div class="card-inner-divider"></div>
      <div class="meta-row">
        <span class="text-gray-500 font-medium">开源协议</span>
        <span class="text-gray-700 font-semibold">MIT License</span>
      </div>
    </div>

    <div class="settings-card p-5 text-xs text-gray-500 leading-relaxed">
      项目支持本地配置、组件布局和云备份。仓库与反馈地址尚未配置，发布前请在关于面板中补充真实链接。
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

.brand-icon {
  display: flex;
  width: 64px;
  height: 64px;
  align-items: center;
  justify-content: center;
  border-radius: 16px;
  background: linear-gradient(135deg, #3b82f6, #4f46e5);
  box-shadow: 0 8px 18px rgba(59, 130, 246, 0.22);
}

.meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
}

.card-inner-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.05);
}
</style>
