<script setup lang="ts">
import { hasQueuedWrites } from '../../utils/storageCoordinator'
import { useEventListener } from '@vueuse/core'
import {
  hasUnsavedChanges,
  retrySaving,
  hasMirrorFailures,
  retryMirrors,
} from '../../utils/storageAdapter'
useEventListener(window, 'beforeunload', (event) => {
  if (!hasUnsavedChanges() && !hasQueuedWrites()) return
  event.preventDefault()
  event.returnValue = true
})
</script>
<template>
  <div v-if="hasUnsavedChanges()" class="save-warning" role="alert">
    更改尚未保存，请检查存储空间或浏览器权限，暂勿关闭页面。
    <button type="button" @click="retrySaving">重试保存</button>
  </div>
  <div v-else-if="hasMirrorFailures()" class="save-warning" role="alert">
    已保存在本地，扩展副本更新失败。
    <button type="button" @click="retryMirrors">重试更新</button>
  </div>
</template>
<style scoped>
.save-warning {
  position: fixed;
  z-index: 100001;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 16px;
  color: white;
  background: #842d20;
  border-radius: 12px;
  width: max-content;
  max-width: 95vw;
}
.save-warning button {
  margin-left: 8px;
  text-decoration: underline;
  cursor: pointer;
}
</style>
