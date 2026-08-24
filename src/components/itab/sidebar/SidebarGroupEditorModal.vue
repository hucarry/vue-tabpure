<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue'
import type { NavItem } from '../../../types/itab'
import { SIDEBAR_ICON_OPTIONS, getSidebarIconPages } from './sidebarIcons'

const props = defineProps<{
  show: boolean
  mode: 'create' | 'edit'
  item?: NavItem | null
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
  save: [data: { icon: string; label: string }]
}>()

const iconPages = computed(() => getSidebarIconPages(28))
const currentIconPage = ref(0)

const form = reactive({
  icon: 'favorite',
  label: '常用',
})

watch(
  () => [props.show, props.mode, props.item],
  () => {
    if (!props.show) return
    if (props.mode === 'edit' && props.item) {
      form.icon = props.item.icon
      form.label = props.item.label
      const idx = SIDEBAR_ICON_OPTIONS.indexOf(props.item.icon)
      currentIconPage.value = idx !== -1 ? Math.floor(idx / 28) : 0
    } else {
      form.icon = 'favorite'
      form.label = '常用'
      currentIconPage.value = 0
    }
  },
  { immediate: true },
)

function close() {
  emit('update:show', false)
}

function submit() {
  if (!form.label.trim()) return
  emit('save', {
    icon: form.icon,
    label: form.label.trim(),
  })
  close()
}
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="sidebar-editor-backdrop" @click.self="close">
      <form class="sidebar-editor-card" @submit.prevent="submit">
        <header class="sidebar-editor-header">
          <h2>{{ mode === 'edit' ? '编辑侧栏' : '添加分组' }}</h2>
          <button class="sidebar-editor-close" aria-label="关闭" type="button" @click="close">
            <span class="material-symbols-outlined">close</span>
          </button>
        </header>

        <div class="sidebar-icon-carousel-viewport">
          <div
            class="sidebar-icon-carousel-track"
            :style="{ transform: `translateX(-${currentIconPage * 100}%)` }"
          >
            <div v-for="(page, pageIdx) in iconPages" :key="pageIdx" class="sidebar-icon-grid-page">
              <button
                v-for="icon in page"
                :key="icon"
                class="sidebar-icon-option"
                :class="{ 'sidebar-icon-option-active': form.icon === icon }"
                type="button"
                :aria-label="`选择图标 ${icon}`"
                @click="form.icon = icon"
              >
                <span class="material-symbols-outlined">{{ icon }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 分页指示器 -->
        <div class="sidebar-icon-pagination">
          <button
            v-for="(page, pageIdx) in iconPages"
            :key="pageIdx"
            class="sidebar-icon-pagination-dot"
            :class="{ active: currentIconPage === pageIdx }"
            type="button"
            :aria-label="`切换到图标第 ${pageIdx + 1} 页`"
            :aria-current="currentIconPage === pageIdx ? 'page' : undefined"
            @click="currentIconPage = pageIdx"
          ></button>
        </div>

        <label class="sidebar-editor-field">
          <span>{{ mode === 'edit' ? '标签' : '名称' }}</span>
          <input v-model.trim="form.label" maxlength="8" required />
        </label>

        <div v-if="mode === 'edit'" class="sidebar-editor-preview">
          <span class="material-symbols-outlined">{{ form.icon || 'apps' }}</span>
          <span>{{ form.label || '标签' }}</span>
        </div>

        <footer class="sidebar-editor-actions">
          <button class="sidebar-editor-secondary" type="button" @click="close">取消</button>
          <button class="sidebar-editor-primary" type="submit">保存</button>
        </footer>
      </form>
    </div>
  </Teleport>
</template>

<style scoped>
.sidebar-editor-backdrop {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: grid;
  place-items: center;
  background: rgba(4, 10, 18, 0.45);
  backdrop-filter: blur(8px);
}

.sidebar-editor-card {
  display: flex;
  width: min(340px, calc(100vw - 32px));
  flex-direction: column;
  gap: 14px;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 18px;
  background: rgba(18, 27, 40, 0.94);
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.5);
  color: #fff;
}

.sidebar-editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sidebar-editor-header h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.sidebar-editor-close {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: rgba(255, 255, 255, 0.65);
  cursor: pointer;
}

.sidebar-editor-close:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.sidebar-editor-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.72);
}

.sidebar-editor-field input {
  height: 36px;
  padding: 0 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  font-size: 13px;
  outline: none;
}

.sidebar-editor-field input:focus {
  border-color: rgba(255, 255, 255, 0.38);
  background: rgba(255, 255, 255, 0.12);
}

.sidebar-editor-preview {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.06);
  font-size: 13px;
}

.sidebar-editor-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}

.sidebar-editor-primary,
.sidebar-editor-secondary {
  height: 34px;
  padding: 0 14px;
  border-radius: 9px;
  font-size: 12px;
  cursor: pointer;
}

.sidebar-editor-primary {
  border: 0;
  background: #2563eb;
  color: #fff;
  font-weight: 500;
}

.sidebar-editor-primary:hover {
  background: #1d4ed8;
}

.sidebar-editor-secondary {
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: transparent;
  color: rgba(255, 255, 255, 0.8);
}

.sidebar-editor-secondary:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.sidebar-icon-carousel-viewport {
  width: 100%;
  overflow: hidden;
}

.sidebar-icon-carousel-track {
  display: flex;
  transition: transform 300ms cubic-bezier(0.4, 0, 0.2, 1);
}

.sidebar-icon-grid-page {
  display: grid;
  flex: 0 0 100%;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
  padding: 4px 0;
}

.sidebar-icon-option {
  display: grid;
  width: 100%;
  aspect-ratio: 1;
  place-items: center;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.72);
  cursor: pointer;
  transition:
    background-color 160ms ease,
    color 160ms ease,
    border-color 160ms ease;
}

.sidebar-icon-option span {
  font-size: 20px;
}

.sidebar-icon-option:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.sidebar-icon-option-active {
  border-color: rgba(255, 255, 255, 0.4);
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.sidebar-icon-pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  padding: 2px 0 6px;
}

.sidebar-icon-pagination-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  border: 0;
  padding: 0;
  background: rgba(255, 255, 255, 0.25);
  cursor: pointer;
  transition:
    background-color 200ms ease,
    transform 200ms ease;
}

.sidebar-icon-pagination-dot:hover {
  background: rgba(255, 255, 255, 0.5);
}

.sidebar-icon-pagination-dot.active {
  background: #fff;
  transform: scale(1.3);
}
</style>
