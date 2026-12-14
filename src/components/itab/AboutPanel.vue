<script setup lang="ts">
import { version } from '../../../package.json'
import privacy from '../../../docs/PRIVACY.md?raw'
defineEmits<{ welcome: [] }>()
const sections = privacy
  .split('\n## ')
  .slice(1)
  .map((text) => text.trim().split('\n'))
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
        完全免费、无广告、无内购订阅的轻量级主页扩展，支持自由网格布局、实用小组件、壁纸库与 WebDAV
        加密备份。
      </p>
    </div>

    <div class="settings-card p-5">
      <button class="replay" type="button" @click="$emit('welcome')">重新查看使用引导</button>
    </div>
    <details class="settings-card p-5">
      <summary>隐私说明</summary>
      <section v-for="[title, ...lines] in sections" :key="title">
        <h3>{{ title }}</h3>
        <p>{{ lines.join('\n').trim() }}</p>
      </section>
    </details>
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

summary,
.replay {
  cursor: pointer;
  font-weight: 600;
  font-size: 14px;
}
.replay {
  padding: 10px;
  width: 100%;
  background: #e8efff;
  color: #20469b;
  border-radius: 10px;
}
h3 {
  font-size: 14px;
  font-weight: 600;
  margin: 18px 0 6px;
}
section p {
  white-space: pre-line;
  color: #41516b;
  line-height: 1.75;
  font-size: 13px;
  overflow-wrap: anywhere;
}
</style>
