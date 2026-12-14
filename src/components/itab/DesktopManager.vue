<script setup lang="ts">
import { computed, ref } from 'vue'
import { useItabStore } from '../../stores/itab'
import { useDialogFocus } from './useDialogFocus'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: []; edit: [] }>()
const store = useItabStore()
const { dialogRef, handleDialogKeydown } = useDialogFocus(computed(() => props.open))
const name = ref('')
const status = ref('')
const points = computed(() => store.layoutRecoveryPoints.filter((p) => p.tab === store.activeTab))
function edit() {
  emit('edit')
  emit('close')
}
function save() {
  store.saveLayoutRecoveryPoint(store.activeTab, name.value)
  name.value = ''
  status.value = '已保存当前频道与列数的布局恢复点'
}
function arrange() {
  if (store.arrangeLayout(store.activeTab)) status.value = '已整理，整理前的布局已自动保存'
}
function restore(id: string) {
  status.value = store.restoreLayoutRecoveryPoint(id)
    ? '布局已恢复（不会恢复已删除的网站或小组件）'
    : '无法恢复：请解锁并切换到恢复点对应的列数'
}
</script>
<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="desktop-manager-mask"
      data-desktop-manager
      @click.self="emit('close')"
      @keydown.esc.stop="!$event.isComposing && emit('close')"
    >
      <section
        ref="dialogRef"
        role="dialog"
        aria-modal="true"
        aria-label="桌面管理与快捷键"
        tabindex="-1"
        class="desktop-manager"
        @keydown="handleDialogKeydown"
      >
        <header>
          <h2>桌面管理</h2>
          <button type="button" aria-label="关闭桌面管理" @click="emit('close')">关闭</button>
        </header>
        <div class="manager-actions">
          <button
            type="button"
            data-dialog-initial-focus
            :aria-pressed="store.layoutLocked"
            @click="store.layoutLocked = !store.layoutLocked"
          >
            {{ store.layoutLocked ? '解锁布局' : '锁定布局' }}
          </button>
          <button type="button" :disabled="store.layoutLocked" @click="arrange">一键整理</button>
          <button type="button" @click="edit">编辑主页</button>
        </div>
        <p>锁定后禁止拖拽、跨频道移动、尺寸调整、整理和恢复布局；仍可打开、添加及删除内容。</p>
        <h3>布局恢复点</h3>
        <p>
          仅保存位置和尺寸，不保存网站或小组件内容。按频道、列数恢复，刷新后保留，全局最多 20
          个。当前 {{ store.currentCols }} 列。
        </p>
        <form @submit.prevent="save">
          <input
            v-model="name"
            maxlength="40"
            aria-label="恢复点名称"
            placeholder="恢复点名称（可选）"
          /><button type="submit">保存布局恢复点</button>
        </form>
        <p role="status">{{ status }}</p>
        <ul aria-label="布局恢复点">
          <li v-for="point in points" :key="point.id">
            <div>
              <strong>{{ point.label }}</strong
              ><small>{{ new Date(point.createdAt).toLocaleString() }} · {{ point.cols }} 列</small>
            </div>
            <button
              type="button"
              :disabled="store.layoutLocked || point.cols !== store.currentCols"
              :aria-label="`恢复${point.label}`"
              @click="restore(point.id)"
            >
              恢复
            </button>
            <button
              type="button"
              :aria-label="`删除恢复点${point.label}`"
              @click="store.deleteLayoutRecoveryPoint(point.id)"
            >
              删除
            </button>
          </li>
        </ul>
        <p v-if="!points.length">当前频道尚无恢复点。</p>
        <h3>快捷键与操作</h3>
        <dl>
          <div>
            <dt>Ctrl / ⌘ + Shift + K</dt>
            <dd>跨频道快速搜索</dd>
          </div>
          <div>
            <dt>Ctrl / ⌘ + K 或 /</dt>
            <dd>聚焦网页搜索框</dd>
          </div>
          <div>
            <dt>Alt + 1～8</dt>
            <dd>切换频道</dd>
          </div>
          <div>
            <dt>Ctrl / ⌘ + Z</dt>
            <dd>编辑模式下撤销布局</dd>
          </div>
          <div>
            <dt>Ctrl / ⌘ + Shift + Z 或 Ctrl + Y</dt>
            <dd>编辑模式下重做布局</dd>
          </div>
          <div>
            <dt>?</dt>
            <dd>打开本面板</dd>
          </div>
          <div>
            <dt>Esc</dt>
            <dd>关闭弹窗或退出编辑</dd>
          </div>
        </dl>
        <p>
          编辑模式下，在空白处拖动可框选网站，按 Ctrl / ⌘
          可追加；拖动网站到侧栏频道即可移动，选中多个后可一起移动。触屏请使用批量管理的「移动到频道」。快捷键被浏览器占用时请用侧栏按钮。
        </p>
      </section>
    </div>
  </Teleport>
</template>
<style scoped>
.desktop-manager-mask {
  position: fixed;
  inset: 0;
  z-index: 110000;
  background: #08122288;
  backdrop-filter: blur(8px);
  display: grid;
  place-items: center;
  padding: 20px;
}
.desktop-manager {
  width: min(680px, 100%);
  max-height: 88dvh;
  overflow: auto;
  background: var(--app-surface-strong);
  border: 1px solid var(--app-border);
  border-radius: 22px;
  padding: 24px;
  color: var(--app-text-primary);
  box-shadow: 0 20px 80px var(--app-shadow);
}
header,
form,
.manager-actions,
li {
  display: flex;
  align-items: center;
  gap: 10px;
}
header {
  justify-content: space-between;
}
h2 {
  font-size: 22px;
  font-weight: 600;
}
h3 {
  margin-top: 22px;
  font-weight: 600;
  font-size: 17px;
}
p,
dd,
small {
  font-size: 13px;
  color: var(--app-text-secondary);
  line-height: 1.7;
}
p {
  margin: 10px 0;
}
button,
input {
  padding: 8px 12px;
  border: 1px solid var(--app-border);
  border-radius: 10px;
  background: var(--app-surface-soft);
}
button {
  cursor: pointer;
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
.manager-actions {
  flex-wrap: wrap;
  margin-top: 16px;
}
form input,
li div {
  flex: 1;
  min-width: 0;
}
li {
  padding: 10px 0;
  border-bottom: 1px solid var(--app-border);
}
small {
  display: block;
}
dl > div {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  padding: 6px 0;
  font-size: 12px;
}
dt {
  max-width: 60%;
}
ul {
  max-height: 230px;
  overflow: auto;
}
strong {
  overflow-wrap: anywhere;
}
</style>
