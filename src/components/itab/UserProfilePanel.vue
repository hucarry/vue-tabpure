<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAccountProfile, type AccountPreviewUser } from '../../composables/useAccountProfile'
import { useAuthSession } from '../../composables/useAuthSession'
import { useBackupSettings } from '../../composables/useBackupSettings'

const props = defineProps<{
  previewUser?: AccountPreviewUser | null
  previewBackupLastUpdatedAt?: string
}>()

const emit = defineEmits<{
  openBackup: []
}>()

const backupFileInputRef = ref<HTMLInputElement | null>(null)
const {
  isWebDavConfigured,
  backupLastUpdatedAt,
  isBackupBusy,
  handleExportBackupFile,
  handleUploadBackup,
  handleRestoreCloudBackup,
  handleImportBackupFile,
  formatBackupTime,
} = useBackupSettings()
const { activeSession, logout } = useAuthSession()

const hasPreviewUser = computed(() =>
  Object.prototype.hasOwnProperty.call(props, 'previewUser'),
)
const profileUser = computed<AccountPreviewUser | null>(() =>
  hasPreviewUser.value
    ? (props.previewUser ?? null)
    : activeSession.value.mode === 'guest'
      ? null
      : activeSession.value,
)
const visibleBackupLastUpdatedAt = computed(
  () => props.previewBackupLastUpdatedAt ?? backupLastUpdatedAt.value,
)
const { account, displayName, initials, statusLabel, syncLabel } = useAccountProfile(
  profileUser,
  isWebDavConfigured,
)
</script>

<template>
  <div class="settings-group-stack">
    <div class="settings-card user-info-card">
      <div class="user-avatar-row">
        <div class="avatar-large-wrap">
          <span>{{ initials }}</span>
        </div>
        <span class="user-status-pill">{{ statusLabel }}</span>
      </div>

      <div class="info-row">
        <span class="info-label">身份</span>
        <span class="info-value">{{ displayName }}</span>
        <span class="info-action action-dim">{{
          profileUser?.mode === 'web' ? '账号' : '本地'
        }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">账号</span>
        <span class="info-value" :class="{ 'value-dim': !account }">
          {{ account || '未绑定' }}
        </span>
        <span class="info-action action-dim">WebDAV</span>
      </div>
      <div class="info-row">
        <span class="info-label">数据</span>
        <span class="info-value">保存在当前浏览器</span>
        <span class="info-action action-dim">本地</span>
      </div>
      <div class="info-row">
        <span class="info-label">同步</span>
        <span class="info-value" :class="{ 'value-dim': !isWebDavConfigured }">
          {{ syncLabel }}
        </span>
        <button class="info-action info-action-button" type="button" @click="emit('openBackup')">
          前往
        </button>
      </div>
    </div>

    <button
      class="settings-card action-single-card text-blue-400"
      type="button"
      @click="emit('openBackup')"
    >
      打开备份与恢复
    </button>

    <div class="backup-label">上次备份: {{ formatBackupTime(visibleBackupLastUpdatedAt) }}</div>

    <div class="settings-card action-list-card">
      <button
        class="action-list-button"
        type="button"
        :disabled="isBackupBusy || !isWebDavConfigured"
        @click="handleUploadBackup"
      >
        立即备份
      </button>
      <div class="card-inner-divider"></div>
      <button
        class="action-list-button"
        type="button"
        :disabled="isBackupBusy || !isWebDavConfigured"
        @click="handleRestoreCloudBackup"
      >
        恢复云端数据
      </button>
    </div>

    <div class="settings-card action-list-card">
      <button class="action-list-button" type="button" @click="handleExportBackupFile">
        导出本地数据
      </button>
      <div class="card-inner-divider"></div>
      <button
        class="action-list-button"
        type="button"
        :disabled="isBackupBusy"
        @click="backupFileInputRef?.click()"
      >
        导入备份数据
      </button>
    </div>

    <button
      v-if="profileUser"
      class="settings-card action-single-card text-red-500"
      type="button"
      :disabled="isBackupBusy"
      @click="logout"
    >
      退出登录
    </button>

    <input
      ref="backupFileInputRef"
      type="file"
      accept=".itablink,application/octet-stream"
      class="hidden"
      @change="handleImportBackupFile"
    />
  </div>
</template>

<style scoped>
.settings-group-stack {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 12px;
}

.settings-card {
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
  color: #1f2937;
}

.user-info-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px;
}

.user-avatar-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.avatar-large-wrap {
  display: grid;
  width: 56px;
  height: 56px;
  place-items: center;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 50%;
  background: rgba(59, 130, 246, 0.1);
  color: #2563eb;
  font-size: 18px;
  font-weight: 800;
}

.user-status-pill {
  border-radius: 999px;
  background: rgba(59, 130, 246, 0.08);
  padding: 4px 10px;
  color: #2563eb;
  font-size: 12px;
  font-weight: 600;
}

.info-row {
  display: flex;
  align-items: center;
  font-size: 13px;
}

.info-label {
  width: 70px;
  color: rgba(31, 41, 55, 0.5);
}

.info-value {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  color: #111827;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.info-value.value-dim {
  color: rgba(31, 41, 55, 0.35);
}

.info-action {
  color: #3b82f6;
  font-weight: 600;
}

.info-action.action-dim {
  color: rgba(31, 41, 55, 0.45);
}

.info-action-button {
  border: 0;
  background: transparent;
  cursor: pointer;
  font: inherit;
}

.action-single-card {
  display: flex;
  width: 100%;
  height: 44px;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 16px;
  background: #fff;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  transition: background 150ms;
}

.action-single-card:hover:not(:disabled) {
  background: rgba(0, 0, 0, 0.02);
}

.action-single-card:disabled,
.action-list-button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.backup-label {
  padding: 0 4px;
  color: #9ca3af;
  font-size: 12px;
}

.action-list-card {
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 12px 20px;
}

.action-list-button {
  border: 0;
  background: transparent;
  color: #60a5fa;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  padding: 8px 0;
  text-align: left;
}

.card-inner-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.05);
}
</style>
