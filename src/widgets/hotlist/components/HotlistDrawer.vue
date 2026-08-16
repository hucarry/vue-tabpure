<script setup lang="ts">
import type { HotItem, SourceConfig } from '../types'

const props = defineProps<{
  show: boolean
  item: HotItem | null
  sourceConfig: SourceConfig
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
  (e: 'open-url', item: HotItem): void
}>()
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="props.show && props.item"
        class="hotlist-popup-overlay"
        @click.self="emit('update:show', false)"
      >
        <div class="hotlist-popup-card" :style="{ '--popup-theme': props.sourceConfig.color }">
          <div class="popup-header">
            <span
              class="popup-source-pill"
              :style="{
                backgroundColor: props.sourceConfig.bgColor,
                color: props.sourceConfig.color,
              }"
            >
              {{ props.sourceConfig.name }} #{{ props.item.rank }}
            </span>
            <button class="close-btn" type="button" @click="emit('update:show', false)">
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>
          <div class="popup-body">
            <h3 class="popup-title">{{ props.item.title }}</h3>
            <div class="popup-score">
              <span class="material-symbols-outlined">local_fire_department</span>
              <span>全网指数: <strong>{{ props.item.score }}</strong></span>
            </div>
            <p class="popup-desc">
              {{
                props.item.desc ||
                '暂无更多详情。您可以点击下方按钮，直接在对应平台查看最实时完整的讨论内容。'
              }}
            </p>
          </div>
          <div class="popup-footer">
            <button
              class="popup-search-btn"
              type="button"
              @click="emit('open-url', props.item)"
            >
              去网页查看详情
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.hotlist-popup-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
}

.hotlist-popup-card {
  width: 90%;
  max-width: 440px;
  background: #181d28;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  padding: 20px;
  color: #fff;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  gap: 16px;
  animation: scaleUp 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.popup-source-pill {
  font-size: 12px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 99px;
}

.close-btn {
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  width: 28px;
  height: 28px;
}
.close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.popup-title {
  margin: 0 0 10px 0;
  font-size: 16px;
  line-height: 1.4;
  font-weight: 700;
}

.popup-score {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #fb923c;
  margin-bottom: 12px;
}
.popup-score .material-symbols-outlined {
  font-size: 16px;
}

.popup-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.7);
  background: rgba(255, 255, 255, 0.03);
  padding: 12px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.popup-footer {
  display: flex;
  justify-content: flex-end;
}

.popup-search-btn {
  background: var(--popup-theme, #3b82f6);
  color: #fff;
  border: 0;
  border-radius: 10px;
  padding: 10px 18px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
  width: 100%;
}
.popup-search-btn:hover {
  filter: brightness(1.1);
  transform: translateY(-1px);
}

@keyframes scaleUp {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
