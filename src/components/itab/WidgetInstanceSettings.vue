<script setup lang="ts">
import { computed } from 'vue'
import { useNetwork } from '@vueuse/core'
import {
  widgetDefinitionsById,
  getWidgetDefinitionId,
  getAvailableWidget,
} from '../../widgets/registry'
import { widgetCategoryLabels, widgetNetworkLabels } from '../../widgets/metadata'
import { useWidgetPreferencesStore } from '../../stores/widgetPreferences'
import { useItabStore } from '../../stores/itab'
import { layoutSizeMap } from '../../constants/itab'
import { useDialogFocus } from './useDialogFocus'
import type { LayoutSize, WidgetId } from '../../types/itab'
const props = defineProps<{ widgetId: string }>()
const emit = defineEmits<{ close: [] }>()
const preferences = useWidgetPreferencesStore()
const store = useItabStore()
const { isOnline } = useNetwork()
const widget = computed(() => widgetDefinitionsById[getWidgetDefinitionId(props.widgetId)])
const location = computed(() =>
  store.sidebarNavItems.find((tab) =>
    store.widgetsByTab[tab.id]?.includes(props.widgetId as WidgetId),
  ),
)
const disabled = computed({
  get: () => !!preferences.preferences.disabled[props.widgetId],
  set: (value) => preferences.setDisabled(props.widgetId, value),
})
const size = computed(() => {
  const tile =
    location.value && store.layouts[location.value.id]?.find((tile) => tile.i === props.widgetId)
  return (
    Object.entries(layoutSizeMap).find(
      ([, dimensions]) => dimensions.w === tile?.w && dimensions.h === tile?.h,
    )?.[0] ??
    widget.value?.defaultSize ??
    '2x2'
  )
})
const { dialogRef, handleDialogKeydown } = useDialogFocus(computed(() => !!props.widgetId))
const status = computed(() =>
  disabled.value
    ? '已暂停'
    : !getAvailableWidget(props.widgetId, preferences.experimentalEnabled)
      ? '当前未启用或未发布'
      : !isOnline.value && widget.value?.network === 'required'
        ? '等待网络恢复'
        : '已启用',
)
function changeSize(event: Event) {
  if (location.value)
    store.setItemSize(
      location.value.id,
      props.widgetId,
      (event.target as HTMLSelectElement).value as LayoutSize,
    )
}
</script>
<template>
  <Teleport to="body"
    ><div
      class="widget-settings-mask"
      data-widget-settings
      @click.self="emit('close')"
      @keydown.esc.stop="!$event.isComposing && emit('close')"
    >
      <section
        ref="dialogRef"
        class="widget-settings"
        role="dialog"
        aria-modal="true"
        aria-label="小组件设置"
        tabindex="-1"
        @keydown="handleDialogKeydown"
      >
        <header>
          <h2>{{ widget?.title ?? '未知组件' }} · 设置</h2>
          <button type="button" data-dialog-initial-focus @click="emit('close')">关闭</button>
        </header>
        <p role="status">{{ status }}</p>
        <p>{{ widget?.description ?? '此组件在当前版本中不可用，原有内容保留。' }}</p>
        <p>
          {{
            widget?.status === 'experimental'
              ? '实验性'
              : widget?.status === 'published'
                ? '已发布'
                : '未发布'
          }}
          · {{ widgetCategoryLabels[widget?.category ?? 'tools'] }} ·
          {{ widgetNetworkLabels[widget?.network ?? 'required'] }}
        </p>
        <label><input v-model="disabled" type="checkbox" /> 暂停此实例（保留布局和数据）</label>
        <label
          >桌面尺寸
          <select
            :value="size"
            :disabled="store.layoutLocked || !location"
            aria-label="小组件桌面尺寸"
            @change="changeSize"
          >
            <option
              v-for="dimension in widget?.supportedSizes ?? [widget?.defaultSize ?? '2x2']"
              :key="dimension"
            >
              {{ dimension }}
            </option>
          </select></label
        >
        <p>
          暂停会卸载此实例以停止计时与请求，恢复后重新加载。组件自身的内容设置仍通过卡片内入口打开。删除组件不是清空其历史数据。
        </p>
        <small>实例：{{ widgetId }}</small>
      </section>
    </div></Teleport
  >
</template>
<style scoped>
.widget-settings-mask {
  position: fixed;
  inset: 0;
  z-index: 110000;
  background: #08122288;
  backdrop-filter: blur(8px);
  display: grid;
  place-items: center;
  padding: 16px;
}
.widget-settings {
  background: var(--app-surface-strong);
  color: var(--app-text-primary);
  border: 1px solid var(--app-border);
  border-radius: 20px;
  padding: 24px;
  width: min(520px, 100%);
  max-height: 85dvh;
  overflow: auto;
  box-shadow: 0 20px 80px var(--app-shadow);
}
header {
  display: flex;
  gap: 16px;
  justify-content: space-between;
  align-items: center;
}
h2 {
  font-weight: 600;
  font-size: 18px;
}
p,
small {
  font-size: 13px;
  color: var(--app-text-secondary);
  line-height: 1.7;
  margin: 14px 0;
}
label {
  display: flex;
  gap: 8px;
  align-items: center;
  margin: 18px 0;
}
button,
select {
  padding: 7px 12px;
  border: 1px solid var(--app-border);
  border-radius: 9px;
  background: var(--app-surface-soft);
  cursor: pointer;
}
select:disabled {
  opacity: 0.4;
}
small {
  overflow-wrap: anywhere;
}
</style>
