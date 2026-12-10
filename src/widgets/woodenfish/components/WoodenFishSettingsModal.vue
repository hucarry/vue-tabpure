<script setup lang="ts">
import WidgetDialog from '../../../components/itab/WidgetDialog.vue'
import type { WoodenFishConfig } from '../types'
import { PRESET_TEXTS, THEME_OPTIONS } from '../types'

defineProps<{
  show: boolean
  config: WoodenFishConfig
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
  'update:config': [value: WoodenFishConfig]
}>()

function close() {
  emit('update:show', false)
}
</script>

<template>
  <WidgetDialog
    :model-value="show"
    size="sm"
    title="木鱼设置"
    panel-class="woodenfish-settings-dialog"
    @update:model-value="emit('update:show', $event)"
  >
    <div class="settings-form-wrap">
      <div class="settings-form">
            <!-- Custom Float Text -->
            <div class="form-item">
              <label>悬浮提示文字</label>
              <div class="preset-texts-grid">
                <button
                  v-for="text in PRESET_TEXTS"
                  :key="text"
                  type="button"
                  class="preset-text-btn"
                  :class="{ active: config.customText === text }"
                  @click="config.customText = text"
                >
                  {{ text }}
                </button>
              </div>
              <input
                v-model="config.customText"
                type="text"
                class="custom-text-input"
                placeholder="自定义内容，如：烦恼 -1"
              />
            </div>

            <!-- Theme Style -->
            <div class="form-item">
              <label>外观主题</label>
              <div class="themes-grid">
                <button
                  v-for="item in THEME_OPTIONS"
                  :key="item.key"
                  type="button"
                  class="theme-btn"
                  :class="[item.key, { active: config.theme === item.key }]"
                  @click="config.theme = item.key"
                >
                  {{ item.label }}
                </button>
              </div>
            </div>

            <!-- Autoplay Config -->
            <div class="form-item">
              <label>自动敲击间隔 ({{ (config.autoplaySpeed / 1000).toFixed(1) }}秒)</label>
              <input
                v-model.number="config.autoplaySpeed"
                type="range"
                min="300"
                max="3000"
                step="100"
                class="range-slider"
              />
            </div>

            <!-- Volume Config -->
            <div class="form-item">
              <label>音效音量 ({{ Math.round(config.volume * 100) }}%)</label>
              <input
                v-model.number="config.volume"
                type="range"
                min="0"
                max="1.0"
                step="0.1"
                class="range-slider"
              />
            </div>

            <!-- Pitch Config -->
            <div class="form-item">
              <label>音调高低 ({{ config.pitch.toFixed(1) }}x)</label>
              <input
                v-model.number="config.pitch"
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                class="range-slider"
              />
            </div>
          </div>
    </div>

    <template #footer>
      <div class="modal-footer">
        <button class="confirm-btn" type="button" @click="close">确定</button>
      </div>
    </template>
  </WidgetDialog>
</template>

<style scoped>
.settings-form-wrap {
  padding: 18px 20px 8px;
}
.settings-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.form-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.form-item label {
  font-size: 12px;
  color: #9ca3af;
}
.preset-texts-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.preset-text-btn {
  background: #27272a;
  border: 1px solid #3f3f46;
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 11px;
  color: #e4e4e7;
  cursor: pointer;
}
.preset-text-btn.active {
  background: var(--accent-color, #fbbf24);
  color: #121212;
  border-color: transparent;
}
.custom-text-input {
  background: #27272a;
  border: 1px solid #3f3f46;
  border-radius: 6px;
  padding: 8px;
  color: #fff;
  font-size: 12px;
}
.custom-text-input:focus {
  outline: none;
  border-color: var(--accent-color, #fbbf24);
}
.themes-grid {
  display: flex;
  gap: 6px;
}
.theme-btn {
  flex-grow: 1;
  padding: 6px;
  font-size: 11px;
  border-radius: 6px;
  border: 1px solid #3f3f46;
  cursor: pointer;
  background: #27272a;
  color: #fff;
}
.theme-btn.active {
  border-color: #fff;
  font-weight: bold;
}
.theme-btn.classic {
  border-left: 4px solid #854d0e;
}
.theme-btn.gold {
  border-left: 4px solid #eab308;
}
.theme-btn.jade {
  border-left: 4px solid #059669;
}
.theme-btn.sakura {
  border-left: 4px solid #f43f5e;
}
.theme-btn.neon {
  border-left: 4px solid #a855f7;
}
.range-slider {
  width: 100%;
  accent-color: var(--accent-color, #fbbf24);
}
.modal-footer {
  margin-top: 18px;
  display: flex;
  justify-content: flex-end;
}
.confirm-btn {
  background: var(--accent-color, #fbbf24);
  color: #121212;
  border: none;
  border-radius: 8px;
  padding: 8px 16px;
  font-weight: bold;
  cursor: pointer;
}
.confirm-btn:hover {
  opacity: 0.9;
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
