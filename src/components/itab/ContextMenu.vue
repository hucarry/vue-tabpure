<script setup lang="ts">
import { layoutSizes } from '../../constants/itab'
import { getWidgetDefinitionId, widgetDefinitionsById } from '../../widgets/registry'
import { computed, ref, watch, onMounted, nextTick } from 'vue'
import { computePosition, flip, shift, offset } from '@floating-ui/dom'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  x: number
  y: number
  itemId?: string
  activeSize: LayoutSize
  isComponent: boolean
  isFolder?: boolean
  layoutLocked?: boolean
}>()

const emit = defineEmits<{
  (e: 'selectSize', size: LayoutSize): void
  (e: 'openTab'): void
  (e: 'editIcon'): void
  (e: 'widgetSettings'): void
  (e: 'editHomepage'): void
  (e: 'deleteItem'): void
}>()

const layoutOptions = computed(() =>
  props.itemId && props.isComponent
    ? (widgetDefinitionsById[getWidgetDefinitionId(props.itemId)]?.supportedSizes ?? [])
    : layoutSizes,
)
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
    <button
      v-if="!isFolder"
      class="menu-item"
      :class="{ 'menu-item-disabled': isComponent }"
      :disabled="isComponent"
      type="button"
      @click="emit('openTab')"
    >
      <span aria-hidden="true" class="material-symbols-outlined menu-icon">open_in_new</span>
      <span>在新标签页打开</span>
    </button>

    <div class="menu-divider"></div>

    <div class="context-menu-title">
      <span aria-hidden="true" class="material-symbols-outlined menu-icon">grid_view</span>
      <span>布局</span>
    </div>
    <div class="layout-size-list">
      <button
        v-for="option in layoutOptions"
        :key="option"
        class="layout-size-button"
        :class="{ 'layout-size-button-active': option === props.activeSize }"
        type="button"
        role="menuitem"
        :disabled="layoutLocked"
        @click="emit('selectSize', option)"
      >
        {{ option }}
      </button>
    </div>

    <div class="menu-divider"></div>

    <button
      class="menu-item"
      :class="{ 'menu-item-disabled': isComponent }"
      :disabled="isComponent"
      type="button"
      @click="emit('editIcon')"
    >
      <span aria-hidden="true" class="material-symbols-outlined menu-icon">edit</span>
      <span>{{ isFolder ? '管理文件夹' : '编辑图标' }}</span>
    </button>

    <button v-if="isComponent" class="menu-item" type="button" @click="emit('widgetSettings')">
      <span aria-hidden="true" class="material-symbols-outlined menu-icon">settings</span
      ><span>小组件设置</span>
    </button>
    <button class="menu-item" type="button" @click="emit('editHomepage')">
      <span aria-hidden="true" class="material-symbols-outlined menu-icon">edit_square</span>
      <span>编辑主页</span>
    </button>

    <button class="menu-item menu-item-delete" type="button" @click="emit('deleteItem')">
      <span aria-hidden="true" class="material-symbols-outlined menu-icon">delete</span>
      <span>删除</span>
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
  width: 152px;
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
  opacity: 0.35;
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

.context-menu-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 12px;
  font-weight: 500;
  padding: 4px 8px 2px;
  box-sizing: border-box;
}

.menu-icon {
  font-size: 16px !important;
  color: rgba(255, 255, 255, 0.7);
}

.layout-size-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: 2px 4px;
  width: 100%;
  box-sizing: border-box;
}

.layout-size-button {
  background: rgba(255, 255, 255, 0.06);
  border: 0;
  border-radius: 999px;
  padding: 3.5px 0;
  color: rgba(255, 255, 255, 0.7);
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: center;
  transition: all 150ms;
  width: 100%;
  box-sizing: border-box;
}

.layout-size-button:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.layout-size-button-active {
  background: rgba(255, 255, 255, 0.2) !important;
  color: #fff !important;
}

.menu-item-delete {
  color: #f87171;
}

.menu-item-delete .menu-icon {
  color: #f87171;
}

.menu-item-delete:hover:not(:disabled) {
  background: rgba(248, 113, 113, 0.15) !important;
}
</style>
