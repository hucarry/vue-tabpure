<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { computePosition, flip, offset, shift } from '@floating-ui/dom'

const props = defineProps<{
  x: number
  y: number
  isEditingHomepage: boolean
  isSimpleMode: boolean
  isSwitchingWallpaper: boolean
}>()

const emit = defineEmits<{
  (e: 'addItem'): void
  (e: 'switchWallpaper'): void
  (e: 'toggleEditHomepage'): void
  (e: 'toggleSimpleMode'): void
  (e: 'openSettings'): void
}>()

const menuRef = ref<HTMLElement | null>(null)
const coords = ref({ x: props.x, y: props.y })

async function updatePosition() {
  if (!menuRef.value) return
  const virtualEl = {
    getBoundingClientRect() {
      return {
        width: 0,
        height: 0,
        x: props.x,
        y: props.y,
        top: props.y,
        left: props.x,
        right: props.x,
        bottom: props.y,
      }
    },
  }

  const { x, y } = await computePosition(virtualEl, menuRef.value, {
    placement: 'bottom-start',
    middleware: [offset(4), flip(), shift({ padding: 8 })],
  })

  coords.value = { x, y }
}

watch(
  () => [props.x, props.y],
  () => {
    nextTick(updatePosition)
  },
)

onMounted(() => {
  updatePosition()
})
</script>

<template>
  <div
    ref="menuRef"
    class="itab-context-menu"
    :style="{ left: `${coords.x}px`, top: `${coords.y}px` }"
    role="menu"
    @click.stop
    @contextmenu.prevent
  >
    <button class="menu-item menu-item-add" type="button" role="menuitem" @click="emit('addItem')">
      <span class="material-symbols-outlined menu-icon">add_circle</span>
      <span>添加图标 / 组件</span>
    </button>

    <button
      class="menu-item"
      :class="{ 'menu-item-disabled': props.isSwitchingWallpaper }"
      :disabled="props.isSwitchingWallpaper"
      type="button"
      role="menuitem"
      @click="emit('switchWallpaper')"
    >
      <span class="material-symbols-outlined menu-icon">wallpaper</span>
      <span>{{ props.isSwitchingWallpaper ? '正在切换壁纸...' : '切换在线壁纸' }}</span>
    </button>

    <div class="menu-divider"></div>

    <button
      v-if="!props.isSimpleMode"
      class="menu-item"
      type="button"
      role="menuitem"
      @click="emit('toggleEditHomepage')"
    >
      <span class="material-symbols-outlined menu-icon">
        {{ props.isEditingHomepage ? 'check_circle' : 'edit_square' }}
      </span>
      <span>{{ props.isEditingHomepage ? '退出编辑布局' : '编辑主页布局' }}</span>
    </button>

    <button class="menu-item" type="button" role="menuitem" @click="emit('toggleSimpleMode')">
      <span class="material-symbols-outlined menu-icon">auto_awesome_mosaic</span>
      <span>{{ props.isSimpleMode ? '切换到桌面模式' : '切换到极简模式' }}</span>
    </button>

    <div class="menu-divider menu-divider-settings"></div>

    <button
      class="menu-item menu-item-settings"
      type="button"
      role="menuitem"
      @click="emit('openSettings')"
    >
      <span class="material-symbols-outlined menu-icon">settings</span>
      <span>打开设置</span>
    </button>
  </div>
</template>

<style scoped>
.itab-context-menu {
  position: fixed;
  z-index: 99999;
  background: rgba(23, 23, 23, 0.85);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 6px;
  width: 164px;
  box-shadow:
    0 10px 30px rgba(0, 0, 0, 0.5),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
  gap: 2px;
  box-sizing: border-box;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  background: transparent;
  border: 0;
  border-radius: 6px;
  padding: 6px 8px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition:
    background 150ms,
    color 150ms;
  width: 100%;
  box-sizing: border-box;
}

.menu-item:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.menu-item-disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.menu-item:disabled {
  pointer-events: none;
}

.menu-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.06);
  margin: 2px 2px;
}

.menu-icon {
  font-size: 16px !important;
  color: rgba(255, 255, 255, 0.7);
}
@media (max-width: 720px) {
  .menu-item-add,
  .menu-divider-settings,
  .menu-item-settings {
    display: none;
  }
}
</style>
