<script setup lang="ts">
import { computed } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
}>()

// 计算当前显示的插槽名称
const currentSlot = computed(() => props.layoutSize)
</script>

<template>
  <div class="widget-layout" :class="`layout-${layoutSize}`">
    <slot :name="currentSlot" />
  </div>
</template>

<style scoped>
.widget-layout {
  width: 100%;
  height: 100%;
  display: flex;
  box-sizing: border-box;
}

/* 1x1 布局 - 居中显示 */
.layout-1x1 {
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 8px;
}

/* 1x2 布局 - 水平排列 */
.layout-1x2 {
  align-items: center;
  justify-content: space-between;
  flex-direction: row;
  padding: 0 12px;
  gap: 12px;
}

/* 2x1 布局 - 垂直排列 */
.layout-2x1 {
  flex-direction: column;
  justify-content: space-between;
  padding: 12px 0;
  gap: 8px;
}

/* 2x2 布局 - 垂直排列带间距 */
.layout-2x2 {
  flex-direction: column;
  justify-content: space-between;
  padding: 16px;
  gap: 12px;
}

/* 2x4 布局 - 垂直排列大间距 */
.layout-2x4 {
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  overflow: hidden;
}

@media (max-width: 720px) {
  .layout-1x2 {
    padding: 0 10px;
    gap: 8px;
  }

  .layout-2x1 {
    padding: 10px 0;
    gap: 6px;
  }

  .layout-2x2 {
    padding: 10px;
    gap: 6px;
  }

  .layout-2x4 {
    padding: 10px;
    gap: 8px;
  }
}
</style>
