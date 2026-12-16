<script setup lang="ts">
import { computed, defineAsyncComponent, shallowRef, watch, type Component } from 'vue'
import { GridItem, GridLayout, type Layout } from 'grid-layout-plus'
import type { LayoutSize, TabId } from '../../types/itab'
const WidgetInstanceSettings = defineAsyncComponent(() => import('./WidgetInstanceSettings.vue'))
import { useWidgetPreferencesStore } from '../../stores/widgetPreferences'
import { widgetDefinitionsById, getWidgetDefinitionId } from '../../widgets/registry'
import DesktopTools from './DesktopTools.vue'
import { useItabStore } from '../../stores/itab'
import LazyWidgetHost from './LazyWidgetHost.vue'
import ContextMenu from './ContextMenu.vue'
import { useDesktopSelection } from '../../composables/useDesktopSelection'

interface ContextMenuState {
  itemId: string
  x: number
  y: number
}

const props = defineProps<{
  activeTab: TabId
  layout: Layout
  colNum: number
  rowHeight: number
  spacing: number
  rowGap: number
  iconSize: number
  iconNameColor: string
  iconTextSize: number
  iconMaxWidth: number
  iconUnit: string
  isEditingHomepage: boolean
  canUndoLayout: boolean
  canRedoLayout: boolean
  contextMenu: ContextMenuState | null
  activeLayoutSize: LayoutSize
  getWidgetComponent: (itemId: string) => Component | null
  getWidgetProps: (item: Layout[number]) => Record<string, unknown>
  getLayoutSize: (item: Layout[number]) => LayoutSize
}>()

const emit = defineEmits<{
  'update:layout': [value: Layout]
  wheel: [event: WheelEvent]
  openLayoutMenu: [event: MouseEvent, itemId: string]
  deleteItem: [itemId?: string]
  addUrl: []
  addComponent: []
  selectSize: [size: LayoutSize]
  openTab: []
  editIcon: []
  editHomepage: []
  closeMenu: []
  undoLayout: []
  redoLayout: []
}>()

const store = useItabStore()
const selected = shallowRef<string[]>([])
const settingsWidget = shallowRef('')
const preferences = useWidgetPreferencesStore()
const folderId = shallowRef('')
const contextFolder = computed(() => {
  const id = props.contextMenu?.itemId
  return id?.startsWith('app:')
    ? store.linksByTab[props.activeTab]?.find((link) => link.id === id.slice(4) && link.children)
    : undefined
})
function toggleSelection(id: string) {
  store.isEditingHomepage = true
  selected.value = selected.value.includes(id)
    ? selected.value.filter((item) => item !== id)
    : [...selected.value, id]
}
function openWidgetSettings() {
  settingsWidget.value = props.contextMenu?.itemId ?? ''
  emit('closeMenu')
}
function editIcon() {
  if (contextFolder.value) {
    folderId.value = contextFolder.value.id
    emit('closeMenu')
  } else emit('editIcon')
}
const tabStageRef = shallowRef<HTMLElement | null>(null)
const { selectionStyle } = useDesktopSelection(tabStageRef, selected, store)

const layoutModel = computed<Layout>({
  get() {
    return props.layout
  },
  set(val) {
    emit('update:layout', val)
  },
})

watch(
  () => props.activeTab,
  () => {
    if (tabStageRef.value) {
      tabStageRef.value.scrollTop = 0
    }
  },
)
</script>

<template>
  <section
    ref="tabStageRef"
    class="tab-stage"
    :class="{ editing: isEditingHomepage }"
    aria-live="polite"
    :style="{ maxWidth: `${iconMaxWidth}${iconUnit}` }"
    @wheel="!isEditingHomepage && $emit('wheel', $event)"
  >
    <Teleport to="body"
      ><div
        v-if="selectionStyle"
        class="desktop-selection-rectangle"
        :style="selectionStyle"
        aria-hidden="true"
    /></Teleport>
    <DesktopTools
      v-model:selected="selected"
      v-model:folder-id="folderId"
      :can-undo-layout="canUndoLayout"
      :can-redo-layout="canRedoLayout"
      @undo-layout="$emit('undoLayout')"
      @redo-layout="$emit('redoLayout')"
    />
    <Transition name="tab-slide" mode="out-in">
      <GridLayout
        :key="activeTab"
        v-model:layout="layoutModel"
        class="office-layout"
        :col-num="colNum"
        :row-height="rowHeight"
        :margin="[spacing, rowGap]"
        :style="{
          '--grid-vertical-gap': `${rowGap}px`,
          '--grid-row-gap': `${spacing}px`,
          '--col-num': colNum,
          '--icon-unit-size': `${iconSize}px`,
          '--app-icon-name-color': iconNameColor,
          '--app-icon-text-size': `${iconTextSize}px`,
        }"
        :is-bounded="true"
        :is-draggable="!store.layoutLocked"
        :is-resizable="false"
        :vertical-compact="true"
        :use-css-transforms="true"
      >
        <GridItem
          v-for="item in layoutModel"
          :key="item.i"
          class="office-grid-item"
          :data-desktop-item="String(item.i)"
          v-bind="item"
          drag-ignore-from=".widget-state, .widget-settings-shortcut, .channel-transfer-handle, .widget-action, input, textarea, select, .layout-context-menu, .add-hover-menu, .add-menu-item, .delete-btn-overlay, .city-config-btn, .inline-search-bar, .close-drawer-btn, .search-confirm-btn, .converter-shortcut-btn, .nav-arrow, .btn-ctrl, .btn-op, .btn-num, .btn-eq, .shortcut-item-link, .grid-shortcut-link, .folder-shortcut-row, .links-shortcut-card, .panel-more-btn, .header-import-btn"
          @contextmenu.prevent.stop="
            String(item.i) !== 'app:add' && $emit('openLayoutMenu', $event, String(item.i))
          "
        >
          <!-- Delete/Close Button for Edit Homepage mode -->
          <button
            v-if="isEditingHomepage && String(item.i) !== 'app:add'"
            class="delete-btn-overlay"
            aria-label="删除此项"
            type="button"
            @pointerdown.stop
            @mousedown.stop
            @click.stop.prevent="$emit('deleteItem', String(item.i))"
          >
            <span class="material-symbols-outlined delete-icon">close</span>
          </button>

          <button
            v-if="isEditingHomepage && String(item.i).startsWith('component:')"
            class="widget-settings-shortcut widget-action"
            type="button"
            aria-label="设置此组件"
            @pointerdown.stop
            @click.stop="settingsWidget = String(item.i)"
          >
            ⚙
          </button>
          <LazyWidgetHost
            v-if="String(item.i).startsWith('component:')"
            :widget-component="getWidgetComponent(String(item.i))"
            :paused="!!preferences.preferences.disabled[String(item.i)]"
            :network="widgetDefinitionsById[getWidgetDefinitionId(String(item.i))]?.network"
            :experimental-blocked="
              widgetDefinitionsById[getWidgetDefinitionId(String(item.i))]?.status ===
                'experimental' && !preferences.experimentalEnabled
            "
            :component-props="getWidgetProps(item)"
            :layout-size="getLayoutSize(item)"
            :icon-size="iconSize"
            class="grid-content"
          />
          <component
            v-else
            :is="getWidgetComponent(String(item.i))"
            class="grid-content"
            :class="{
              'jiggle-animation': isEditingHomepage && String(item.i) !== 'app:add',
            }"
            :style="{ '--icon-unit-size': `${iconSize}px` }"
            :layout-size="getLayoutSize(item)"
            v-bind="getWidgetProps(item)"
            :selected="selected.includes(String(item.i).slice(4))"
            @select="toggleSelection"
            @folder="folderId = $event"
            @add-url="$emit('addUrl')"
            @add-component="$emit('addComponent')"
          />
        </GridItem>
      </GridLayout>
    </Transition>

    <WidgetInstanceSettings
      v-if="settingsWidget"
      :widget-id="settingsWidget"
      @close="settingsWidget = ''"
    />
    <ContextMenu
      @widget-settings="openWidgetSettings"
      :layout-locked="store.layoutLocked"
      v-if="contextMenu"
      :x="contextMenu.x"
      :y="contextMenu.y"
      :item-id="contextMenu.itemId"
      :active-size="activeLayoutSize"
      :is-folder="!!contextFolder"
      :is-component="contextMenu.itemId.startsWith('component:')"
      @select-size="$emit('selectSize', $event)"
      @open-tab="$emit('openTab')"
      @edit-icon="editIcon"
      @edit-homepage="$emit('editHomepage')"
      @delete-item="$emit('deleteItem')"
    />
  </section>
</template>

<style scoped>
.widget-settings-shortcut {
  position: absolute;
  left: -8px;
  top: -8px;
  z-index: 20;
  border: 1px solid var(--app-border);
  background: var(--app-surface-strong);
  color: var(--app-text-primary);
  border-radius: 50%;
  width: 28px;
  height: 28px;
  cursor: pointer;
}
.desktop-selection-rectangle {
  position: fixed;
  pointer-events: none;
  z-index: 90000;
  background: rgb(var(--theme-accent-rgb) / 0.16);
  border: 1px solid var(--theme-accent);
  border-radius: 4px;
}
.tab-stage.editing {
  user-select: none;
}
.tab-stage.editing {
  padding-bottom: clamp(108px, 30dvh, 240px);
}
.tab-stage {
  position: relative;
  grid-row: 3;
  width: min(var(--app-content-max-width), 100%);
  height: 100%;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-width: none;
  scrollbar-gutter: stable;
  padding-top: 0;
  padding-bottom: 24px;
}

.tab-stage:has(.tab-slide-enter-active),
.tab-stage:has(.tab-slide-leave-active) {
  overflow: visible;
}

.tab-stage::-webkit-scrollbar {
  display: none;
}

.office-layout {
  min-height: var(--office-grid-height);
  overflow: visible;
  container-type: inline-size;
  --vgl-placeholder-bg: rgba(255, 255, 255, 0.16);
  --vgl-placeholder-opacity: 100%;

  /* 基础网格系统及自适应磁贴比例的 CSS 变量声明 */
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --label-center-x: calc(var(--tile-w) / 2);
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(
    min(3, var(--col-num) - 1) * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w)
  );
  --widget-h-2: calc(
    1 * (var(--icon-base-h) + var(--grid-vertical-gap, var(--grid-row-gap))) + var(--icon-w)
  );
  --widget-h-4: calc(
    3 * (var(--icon-base-h) + var(--grid-vertical-gap, var(--grid-row-gap))) + var(--icon-w)
  );
}

.office-grid-item {
  display: flex;
  overflow: visible;
  border-radius: 24px;
}

.office-grid-item :deep(.grid-content) {
  width: 100%;
  height: 100%;
}

.office-layout :deep(.vgl-item--placeholder) {
  border: 1px dashed rgba(255, 255, 255, 0.34);
  border-radius: var(--widget-radius-1x1, 18px);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.14), rgba(160, 208, 203, 0.08));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    0 12px 28px rgba(0, 0, 0, 0.14);
  backdrop-filter: blur(10px);
}

@media (max-width: 1120px) {
  .tab-stage {
    width: min(var(--app-content-max-width), 100%);
  }
}

/* Tab Switching sliding transitions */
.tab-slide-enter-active,
.tab-slide-leave-active {
  transition:
    opacity 150ms ease,
    transform 150ms ease;
  will-change: transform, opacity;
}

.tab-slide-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.tab-slide-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* Edit homepage mode and delete overlay styles */
.delete-btn-overlay {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(30, 41, 59, 0.85);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  z-index: 100;
  transition: all 180ms ease;
  padding: 0;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
}

.delete-btn-overlay:hover {
  background: rgba(239, 68, 68, 0.95);
  color: #fff;
  border-color: rgba(255, 255, 255, 0.3);
  transform: scale(1.1);
}

.delete-icon {
  font-size: 14px !important;
  font-weight: bold;
}

/* iOS Jiggle/Shake Animation */
@keyframes jiggle {
  0% {
    transform: rotate(-1deg);
  }
  50% {
    transform: rotate(1deg);
  }
  100% {
    transform: rotate(-1deg);
  }
}

.jiggle-animation {
  animation: jiggle 0.24s ease-in-out infinite;
}

.office-grid-item:nth-child(even) .jiggle-animation {
  animation-duration: 0.27s;
  animation-delay: -0.06s;
}

.office-grid-item:nth-child(3n) .jiggle-animation {
  animation-duration: 0.22s;
  animation-delay: -0.15s;
}
</style>
