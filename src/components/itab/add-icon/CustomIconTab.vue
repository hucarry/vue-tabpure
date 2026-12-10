<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import type { AppLink } from '../../../types/itab'
import { iconColors } from '../addIconModalData'
import { useCustomIconForm, type LinkPayload } from '../../../composables/useCustomIconForm'

const props = defineProps<{
  isOpen: boolean
  editingLink?: AppLink | null
}>()

const emit = defineEmits<{
  'add-custom': [payload: LinkPayload, keepOpen: boolean]
  'update-custom': [payload: LinkPayload & { id: string }]
}>()

const {
  officialIconUrl,
  uploadedIconUrl,
  uploadError,
  customName,
  customUrl,
  customIconText,
  selectedColor,
  iconType,
  isFetchingIcon,
  computedIconText,
  resetForAdd,
  resetForEdit,
  fetchIcon,
  selectUploadedIcon,
  buildPayload,
} = useCustomIconForm()

const uploadInputRef = ref<HTMLInputElement | null>(null)
const isWaitingAutoFetch = ref(false)
const autoFetchDone = ref(false)
let autoFetchTimer: number | null = null
let autoFetchDoneTimer: number | null = null
let lastAutoFetchedUrl = ''

function clearAutoFetchTimer() {
  isWaitingAutoFetch.value = false
  if (autoFetchTimer !== null) {
    window.clearTimeout(autoFetchTimer)
    autoFetchTimer = null
  }
}

function clearDoneTimer() {
  if (autoFetchDoneTimer !== null) {
    window.clearTimeout(autoFetchDoneTimer)
    autoFetchDoneTimer = null
  }
}

async function runIconFetch() {
  clearDoneTimer()
  autoFetchDone.value = false
  await fetchIcon()
  autoFetchDone.value = true
  autoFetchDoneTimer = window.setTimeout(() => {
    autoFetchDone.value = false
    autoFetchDoneTimer = null
  }, 800)
}

function handleManualFetch() {
  clearAutoFetchTimer()
  lastAutoFetchedUrl = customUrl.value.trim()
  void runIconFetch()
}

function scheduleAutoFetch() {
  clearAutoFetchTimer()
  clearDoneTimer()
  autoFetchDone.value = false
  const raw = customUrl.value.trim()
  if (raw.length < 2 || raw === lastAutoFetchedUrl) {
    return
  }
  isWaitingAutoFetch.value = true
  autoFetchTimer = window.setTimeout(() => {
    autoFetchTimer = null
    isWaitingAutoFetch.value = false
    const latest = customUrl.value.trim()
    if (latest.length >= 2 && latest !== lastAutoFetchedUrl) {
      lastAutoFetchedUrl = latest
      void runIconFetch()
    }
  }, 550)
}

const autoFetchProgressClass = computed(() => {
  if (isFetchingIcon.value) return 'is-fetching'
  if (isWaitingAutoFetch.value) return 'is-waiting'
  if (autoFetchDone.value) return 'is-done'
  return ''
})

onUnmounted(() => {
  clearAutoFetchTimer()
  clearDoneTimer()
})
const isCustomSubmitDisabled = computed(
  () =>
    !customName.value || !customUrl.value || (iconType.value === 'image' && !uploadedIconUrl.value),
)

function openUploadPicker() {
  uploadInputRef.value?.click()
}

function handleUploadCardClick() {
  iconType.value = 'image'
  if (!uploadedIconUrl.value) {
    openUploadPicker()
  }
}

function handleUploadChange(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    selectUploadedIcon(file)
  }
  target.value = ''
}

// Watch opening / editingLink change to prefill custom tab
watch(
  () => props.isOpen,
  (newVal) => {
    if (newVal) {
      lastAutoFetchedUrl = ''
      if (props.editingLink) {
        resetForEdit(props.editingLink)
      } else {
        resetForAdd()
      }
    } else {
      clearAutoFetchTimer()
    }
  },
  { immediate: true },
)

function handleSubmit(keepOpen = false) {
  const payload = buildPayload()
  if (!payload) return

  if (props.editingLink) {
    emit('update-custom', {
      id: props.editingLink.id,
      ...payload,
    })
  } else {
    emit('add-custom', payload, keepOpen)
  }

  // Reset custom form if not keeping open or not editing
  if (!props.editingLink && !keepOpen) {
    resetForAdd()
  }
}
</script>

<template>
  <div class="custom-icon-designer">
    <!-- Form Fields -->
    <div class="designer-form">
      <div class="designer-row">
        <label class="row-label">地址</label>
        <div class="input-with-action">
          <span class="material-symbols-outlined input-prefix-icon">link</span>
          <input
            v-model="customUrl"
            type="text"
            placeholder="输入网址或关键词（如 github、baidu）"
            class="designer-input"
            @input="scheduleAutoFetch"
            @keydown.enter.prevent="handleManualFetch"
          />
          <button
            class="fetch-btn"
            type="button"
            @click="handleManualFetch"
            :disabled="isFetchingIcon"
          >
            {{ isFetchingIcon ? '获取中' : '获取图标' }}
          </button>
          <div class="auto-fetch-progress-track" aria-hidden="true">
            <div class="auto-fetch-progress-bar" :class="autoFetchProgressClass"></div>
          </div>
        </div>
      </div>

      <div class="designer-row">
        <label class="row-label">名称</label>
        <div class="name-text-pair">
          <div class="input-container">
            <span class="material-symbols-outlined input-prefix-icon">edit</span>
            <input v-model="customName" type="text" placeholder="网站名称" class="designer-input" />
          </div>
          <div class="input-container icon-text-input-wrap" title="文字图标显示字符（最多 4 字）">
            <span class="material-symbols-outlined input-prefix-icon">edit_note</span>
            <input
              v-model="customIconText"
              type="text"
              placeholder="文字"
              class="designer-input"
              maxlength="4"
            />
          </div>
        </div>
      </div>

      <div class="designer-row">
        <label class="row-label">图标颜色</label>
        <div class="color-palette">
          <button
            v-if="!iconColors.includes(selectedColor)"
            class="color-swatch active"
            :style="{ background: selectedColor }"
            type="button"
            title="当前品牌色"
          />
          <button
            v-for="color in iconColors"
            :key="color"
            class="color-swatch"
            :style="{ background: color }"
            :class="{ active: selectedColor === color }"
            type="button"
            @click="selectedColor = color"
          />
        </div>
      </div>

      <!-- Preview Options -->
      <div class="designer-row select-preview-row">
        <div class="previews-group">
          <div
            class="preview-option-card"
            :class="{ selected: iconType === 'text' }"
            @click="iconType = 'text'"
          >
            <div
              class="preview-box text-preview squircle-preview-box"
              :style="{ background: selectedColor }"
            >
              {{ computedIconText }}
              <span v-if="iconType === 'text'" class="checkmark-badge">✓</span>
            </div>
            <span class="preview-label">文字图标</span>
          </div>

          <div
            v-if="officialIconUrl"
            class="preview-option-card"
            :class="{ selected: iconType === 'official' }"
            @click="iconType = 'official'"
          >
            <div
              class="preview-box official-preview squircle-preview-box"
              :style="{ background: selectedColor }"
            >
              <img
                :src="officialIconUrl"
                alt="官方图标"
                style="max-width: 60%; max-height: 60%; object-fit: contain; pointer-events: none"
              />
              <span v-if="iconType === 'official'" class="checkmark-badge">✓</span>
            </div>
            <span class="preview-label">官方图标</span>
          </div>

          <div
            class="preview-option-card upload-trigger"
            :class="{ selected: iconType === 'image' }"
            @click="handleUploadCardClick"
          >
            <div
              class="preview-box upload-box squircle-preview-box"
              :class="{ 'has-uploaded-image': uploadedIconUrl }"
              :style="uploadedIconUrl ? { background: selectedColor } : undefined"
            >
              <img
                v-if="uploadedIconUrl"
                :src="uploadedIconUrl"
                alt="上传图标"
                class="uploaded-preview-img"
                draggable="false"
              />
              <span v-else class="material-symbols-outlined">add</span>
              <span v-if="iconType === 'image'" class="checkmark-badge">✓</span>
            </div>
            <span class="preview-label">{{ uploadedIconUrl ? '上传图标' : '上传' }}</span>
            <button
              v-if="uploadedIconUrl"
              class="replace-upload-btn"
              type="button"
              @click.stop="openUploadPicker"
            >
              更换
            </button>
          </div>
        </div>
        <input
          ref="uploadInputRef"
          class="upload-input"
          type="file"
          accept="image/*"
          @change="handleUploadChange"
        />
        <p v-if="uploadError" class="upload-error">{{ uploadError }}</p>
      </div>

      <!-- Form Submits -->
      <div class="designer-row submit-actions-row">
        <button
          class="designer-btn save-btn"
          type="button"
          :disabled="isCustomSubmitDisabled"
          @click="handleSubmit(false)"
        >
          保存
        </button>
        <button
          v-if="!props.editingLink"
          class="designer-btn continue-btn"
          type="button"
          :disabled="isCustomSubmitDisabled"
          @click="handleSubmit(true)"
        >
          保存并继续
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-icon-designer {
  max-width: 720px;
  margin: 12px auto 0;
  display: flex;
  flex-direction: column;
  padding: 28px 32px;
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
}

.designer-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.designer-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.row-label {
  width: 72px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
  font-weight: 500;
  flex-shrink: 0;
}

.name-text-pair {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
}

.input-container,
.input-with-action {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 14px;
  padding: 0 16px;
  height: 44px;
}

.input-prefix-icon {
  font-size: 20px;
  color: rgba(255, 255, 255, 0.35);
  margin-right: 10px;
}

.input-container:focus-within,
.input-with-action:focus-within {
  border-color: rgba(59, 130, 246, 0.7);
}

.designer-input {
  flex: 1;
  background: transparent;
  border: 0;
  color: #fff;
  outline: none;
  font-size: 14px;
  height: 100%;
}

.designer-input:focus-visible {
  outline: none;
}

.designer-input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.input-with-action {
  padding-right: 6px;
  overflow: hidden;
}

.auto-fetch-progress-track {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 0;
  height: 2px;
  border-radius: 999px;
  background: transparent;
  overflow: hidden;
  pointer-events: none;
}

.auto-fetch-progress-bar {
  height: 100%;
  width: 0;
  border-radius: 999px;
  opacity: 0;
  transition:
    width 0.55s ease-out,
    opacity 0.2s ease;
}

.auto-fetch-progress-bar.is-waiting {
  width: 55%;
  opacity: 0.85;
  background: linear-gradient(90deg, #3b82f6, #60a5fa);
}

.auto-fetch-progress-bar.is-fetching {
  width: 45%;
  opacity: 1;
  background: linear-gradient(90deg, transparent, #3b82f6, #93c5fd, transparent);
  animation: auto-fetch-indeterminate 1s ease-in-out infinite;
}

.auto-fetch-progress-bar.is-done {
  width: 100%;
  opacity: 0.9;
  background: linear-gradient(90deg, #3b82f6, #10b981);
  transition: width 0.2s ease-out, opacity 0.25s ease;
}

@keyframes auto-fetch-indeterminate {
  0% {
    transform: translateX(-110%);
  }
  100% {
    transform: translateX(240%);
  }
}

.fetch-btn {
  background: rgba(255, 255, 255, 0.1);
  border: 0;
  color: #fff;
  padding: 6px 14px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background 150ms ease;
}

.fetch-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.15);
}

.color-palette {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  flex: 1;
}

.color-swatch {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  padding: 0;
  transition:
    transform 150ms ease,
    border-color 150ms ease;
}

.color-swatch:hover {
  transform: scale(1.15);
}

.color-swatch.active {
  border-color: #fff;
  transform: scale(1.1);
  box-shadow: 0 0 8px rgba(255, 255, 255, 0.3);
}

.icon-text-input-wrap {
  flex: 0 0 148px;
}

/* Preview Area */
.select-preview-row {
  margin-top: 6px;
  padding-left: 88px;
}

.previews-group {
  display: flex;
  gap: 20px;
}

.preview-option-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.squircle-preview-box {
  position: relative;
  width: 76px;
  height: 76px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 700;
  color: #fff;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 180ms ease;
}

.preview-option-card.selected .squircle-preview-box {
  outline: 2.5px solid #fff;
  outline-offset: 3px;
}

.upload-box {
  background: rgba(255, 255, 255, 0.06);
  border: 1.5px dashed rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.4);
}

.upload-box:hover {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.7);
  border-color: rgba(255, 255, 255, 0.25);
}

.upload-box.has-uploaded-image {
  border-style: solid;
  color: #fff;
}

.uploaded-preview-img {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
  pointer-events: none;
  user-select: none;
}

.replace-upload-btn {
  height: 22px;
  padding: 0 8px;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.09);
  color: rgba(255, 255, 255, 0.72);
  font-size: 11px;
  line-height: 22px;
  cursor: pointer;
  transition:
    background 150ms ease,
    color 150ms ease;
}

.replace-upload-btn:hover {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
}

.upload-input {
  display: none;
}

.upload-error {
  margin: 2px 0 0;
  color: #fca5a5;
  font-size: 12px;
  line-height: 18px;
}

.preview-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  text-align: center;
}

.checkmark-badge {
  position: absolute;
  right: -4px;
  bottom: -4px;
  background: #3b82f6;
  color: #fff;
  font-size: 10px;
  font-weight: bold;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1.5px solid #fff;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
}

/* Actions */
.submit-actions-row {
  margin-top: 12px;
  padding-left: 88px;
  gap: 14px;
}

.designer-btn {
  height: 40px;
  padding: 0 28px;
  border: 0;
  border-radius: 11px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 180ms ease;
}

.save-btn {
  background: #3b82f6;
  color: #fff;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.save-btn:hover:not(:disabled) {
  background: #2563eb;
}

.continue-btn {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.continue-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.16);
}

.designer-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
