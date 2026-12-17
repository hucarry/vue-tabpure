<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { LayoutSize } from '../../types/itab'
import WidgetShell from '../../components/itab/WidgetShell.vue'
import WidgetLayout from '../../components/itab/WidgetLayout.vue'
import { useDialogFocus } from '../../components/itab/useDialogFocus'
import {
  decodeBase64Utf8,
  encodeBase64Utf8,
  formatJsonText,
  formatTimestamp,
  generateUuidV4,
  parseDateToTimestamp,
} from './devToolsEngine'

defineProps<{ layoutSize: LayoutSize; widgetId?: string }>()

const title = '开发工具'
const showDetail = ref(false)
const activeTab = ref<'timestamp' | 'json' | 'base64' | 'uuid'>('timestamp')
const nowSec = ref(Math.floor(Date.now() / 1000))
const tsInput = ref(String(nowSec.value))
const dateInput = ref(formatTimestamp(nowSec.value))
const jsonInput = ref('{"name":"TabPure","version":"1.0.0"}')
const jsonError = ref('')
const b64Input = ref('Hello TabPure')
const b64Output = ref(encodeBase64Utf8('Hello TabPure'))
const b64Error = ref('')
const uuidList = ref<string[]>([generateUuidV4(), generateUuidV4()])
const { dialogRef, handleDialogKeydown } = useDialogFocus(showDetail)
let timer: ReturnType<typeof setInterval> | undefined

function convertTsToDate() {
  dateInput.value = formatTimestamp(Number(tsInput.value))
}

function convertDateToTs() {
  const parsed = parseDateToTimestamp(dateInput.value)
  tsInput.value = parsed === null ? '无效日期' : String(parsed)
}

function runJsonFormat(indent: number) {
  const res = formatJsonText(jsonInput.value, indent)
  if (res.ok) {
    jsonInput.value = res.text
    jsonError.value = ''
  } else {
    jsonError.value = res.error
  }
}

function runBase64Encode() {
  b64Output.value = encodeBase64Utf8(b64Input.value)
  b64Error.value = ''
}

function runBase64Decode() {
  const res = decodeBase64Utf8(b64Output.value)
  if (res.ok) {
    b64Input.value = res.text
    b64Error.value = ''
  } else {
    b64Error.value = res.error
  }
}

function regenUuids() {
  uuidList.value = [generateUuidV4(), generateUuidV4(), generateUuidV4()]
}

onMounted(() => {
  timer = setInterval(() => {
    nowSec.value = Math.floor(Date.now() / 1000)
  }, 1000)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <WidgetShell :layout-size="layoutSize" :title="title" @click="showDetail = true">
    <article class="dt-card" :class="`dt-size-${layoutSize}`">
      <WidgetLayout :layout-size="layoutSize">
        <template #1x1>
          <div class="dt-1x1">
            <span class="material-symbols-outlined dt-icon" aria-hidden="true">code</span>
            <span class="dt-tag">DEV</span>
          </div>
        </template>
        <template #1x2>
          <div class="dt-1x2">
            <span class="dt-label">Unix</span>
            <strong class="dt-mono">{{ nowSec }}</strong>
          </div>
        </template>
        <template #2x1>
          <div class="dt-2x1">
            <span class="material-symbols-outlined dt-icon" aria-hidden="true">code</span>
            <span class="dt-tag">Unix</span>
            <strong class="dt-mono dt-ts-sm">{{ nowSec }}</strong>
          </div>
        </template>
        <template #2x2>
          <div class="dt-2x2">
            <header class="dt-head">
              <span>开发者工具</span>
              <span class="material-symbols-outlined dt-icon-sm" aria-hidden="true">code</span>
            </header>
            <div class="dt-ts-box">
              <span class="dt-tag">Unix 时间戳</span>
              <strong class="dt-mono dt-ts-lg">{{ nowSec }}</strong>
            </div>
            <div class="dt-pills">
              <span>时间戳</span><span>JSON</span><span>Base64</span><span>UUID</span>
            </div>
          </div>
        </template>
        <template #2x4>
          <div class="dt-2x4">
            <div class="dt-left">
              <span class="dt-tag">当前 Unix 时间戳</span>
              <strong class="dt-mono dt-ts-xl">{{ nowSec }}</strong>
              <span class="dt-sub">{{ formatTimestamp(nowSec) }}</span>
            </div>
            <div class="dt-right-grid">
              <span class="dt-tool-chip">时间戳转换</span>
              <span class="dt-tool-chip">JSON 格式化</span>
              <span class="dt-tool-chip">Base64 编解码</span>
              <span class="dt-tool-chip">UUID 生成器</span>
            </div>
          </div>
        </template>
      </WidgetLayout>
    </article>

    <Teleport to="body">
      <div
        v-if="showDetail"
        class="dt-modal-overlay"
        @click.self="showDetail = false"
        @keydown.esc.stop="showDetail = false"
        @keydown="handleDialogKeydown"
      >
        <section
          ref="dialogRef"
          class="dt-modal"
          role="dialog"
          aria-modal="true"
          aria-label="开发者工具箱"
          tabindex="-1"
        >
          <header class="dt-modal-head">
            <h2>开发者工具箱</h2>
            <button
              type="button"
              class="dt-close-btn"
              aria-label="关闭弹窗"
              data-dialog-initial-focus
              @click="showDetail = false"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </header>

          <nav class="dt-tabs">
            <button
              v-for="tab in [
                ['timestamp', '时间戳'],
                ['json', 'JSON'],
                ['base64', 'Base64'],
                ['uuid', 'UUID'],
              ] as const"
              :key="tab[0]"
              type="button"
              class="dt-tab"
              :class="{ active: activeTab === tab[0] }"
              @click="activeTab = tab[0]"
            >
              {{ tab[1] }}
            </button>
          </nav>

          <div v-if="activeTab === 'timestamp'" class="dt-pane">
            <div class="dt-row">
              <input v-model="tsInput" class="dt-input dt-mono" aria-label="Unix时间戳" />
              <button type="button" class="dt-btn" @click="convertTsToDate">转日期</button>
            </div>
            <div class="dt-row">
              <input v-model="dateInput" class="dt-input dt-mono" aria-label="日期时间" />
              <button type="button" class="dt-btn" @click="convertDateToTs">转时间戳</button>
            </div>
          </div>

          <div v-else-if="activeTab === 'json'" class="dt-pane">
            <textarea v-model="jsonInput" rows="6" class="dt-textarea dt-mono" aria-label="JSON输入" />
            <p v-if="jsonError" class="dt-err">{{ jsonError }}</p>
            <div class="dt-row">
              <button type="button" class="dt-btn" @click="runJsonFormat(2)">格式化</button>
              <button type="button" class="dt-btn" @click="runJsonFormat(0)">压缩</button>
            </div>
          </div>

          <div v-else-if="activeTab === 'base64'" class="dt-pane">
            <textarea v-model="b64Input" rows="3" class="dt-textarea dt-mono" aria-label="明文" />
            <div class="dt-row">
              <button type="button" class="dt-btn" @click="runBase64Encode">编码 ↓</button>
              <button type="button" class="dt-btn" @click="runBase64Decode">解码 ↑</button>
            </div>
            <textarea v-model="b64Output" rows="3" class="dt-textarea dt-mono" aria-label="Base64密文" />
            <p v-if="b64Error" class="dt-err">{{ b64Error }}</p>
          </div>

          <div v-else class="dt-pane">
            <div v-for="id in uuidList" :key="id" class="dt-uuid-row dt-mono">{{ id }}</div>
            <button type="button" class="dt-btn" @click="regenUuids">重新生成 UUID</button>
          </div>
        </section>
      </div>
    </Teleport>
  </WidgetShell>
</template>

<style scoped>
.dt-card {
  width: 100%;
  height: 100%;
  background: linear-gradient(145deg, #111827 0%, #172554 100%);
  color: #f8fafc;
  cursor: pointer;
  user-select: none;
}
.dt-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-variant-numeric: tabular-nums;
}
.dt-1x1,
.dt-2x1 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  height: 100%;
}
.dt-icon {
  font-size: 24px;
  color: #38bdf8;
}
.dt-tag {
  font-size: 11px;
  color: #7dd3fc;
  font-weight: 600;
}
.dt-1x2 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}
.dt-label {
  font-size: 12px;
  color: #93c5fd;
}
.dt-ts-sm {
  font-size: 11px;
}
.dt-2x2,
.dt-left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 100%;
  height: 100%;
}
.dt-head {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #94a3b8;
}
.dt-icon-sm {
  font-size: 16px;
  color: #38bdf8;
}
.dt-ts-box {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dt-ts-lg {
  font-size: 20px;
  color: #38bdf8;
}
.dt-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  font-size: 10.5px;
}
.dt-pills span,
.dt-tool-chip {
  padding: 2px 6px;
  border-radius: 6px;
  background: rgba(56, 189, 248, 0.14);
  color: #bae6fd;
}
.dt-2x4 {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: 14px;
  width: 100%;
  height: 100%;
  align-items: center;
}
.dt-ts-xl {
  font-size: 24px;
  color: #38bdf8;
}
.dt-sub {
  font-size: 11.5px;
  color: #94a3b8;
}
.dt-right-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  font-size: 11.5px;
}
.dt-tool-chip {
  text-align: center;
  padding: 8px 6px;
}
.dt-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(2, 6, 23, 0.72);
  backdrop-filter: blur(8px);
}
.dt-modal {
  width: min(560px, 100%);
  padding: 20px;
  border-radius: 16px;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 12px;
  outline: none;
}
.dt-modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.dt-modal-head h2 {
  margin: 0;
  font-size: 17px;
}
.dt-close-btn {
  background: rgba(255, 255, 255, 0.08);
  border: none;
  color: #e2e8f0;
  border-radius: 8px;
  padding: 4px;
  cursor: pointer;
}
.dt-tabs {
  display: flex;
  gap: 6px;
}
.dt-tab {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  color: #cbd5e1;
  cursor: pointer;
  font-size: 12.5px;
}
.dt-tab.active {
  background: rgba(56, 189, 248, 0.2);
  border-color: #38bdf8;
  color: #7dd3fc;
}
.dt-pane {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.dt-row {
  display: flex;
  gap: 8px;
}
.dt-input,
.dt-textarea {
  flex: 1;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(15, 23, 42, 0.9);
  color: #f8fafc;
  font-size: 13px;
}
.dt-btn {
  padding: 7px 14px;
  border-radius: 8px;
  border: 1px solid rgba(56, 189, 248, 0.35);
  background: rgba(56, 189, 248, 0.18);
  color: #7dd3fc;
  cursor: pointer;
  font-size: 12.5px;
}
.dt-err {
  margin: 0;
  font-size: 12px;
  color: #fca5a5;
}
.dt-uuid-row {
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  font-size: 12.5px;
}
</style>
