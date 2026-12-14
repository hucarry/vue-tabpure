<script setup lang="ts">
import { ref } from 'vue'
import { useBackupSettings } from '../../composables/useBackupSettings'

const backupFileInputRef = ref<HTMLInputElement | null>(null)
const {
  webdavConfig,
  isWebDavConfigured,
  backupStatusText,
  backupStatusType,
  backupLastUpdatedAt,
  isBackupBusy,
  handleExportBackupFile,
  saveCurrentWebDavConfig,
  handleTestWebDav,
  handleUploadBackup,
  handleRestoreCloudBackup,
  handleImportBackupFile,
  formatBackupTime,
} = useBackupSettings()

function handleSaveOnly() {
  saveCurrentWebDavConfig()
  backupStatusText.value = 'WebDAV 配置已保存到本地浏览器'
  backupStatusType.value = 'success'
}
</script>

<template>
  <div class="settings-group-stack">
    <div class="settings-section-block">
      <span class="card-section-title px-1">WebDAV 网盘同步</span>
      <div class="settings-card p-5 flex flex-col gap-4">
        <div class="flex items-start gap-3">
          <span class="material-symbols-outlined text-[22px] text-blue-500 mt-0.5">cloud_sync</span>
          <div class="flex flex-col gap-0.5 flex-1">
            <span class="font-semibold text-[14px] text-gray-800"
              >WebDAV 云同步（坚果云 / NAS / Alist）</span
            >
            <span class="text-xs text-gray-400"
              >坚果云请在桌面客户端「设置 → 第三方应用管理」生成应用密码使用</span
            >
          </div>
        </div>

        <div
          v-if="backupStatusText"
          class="backup-status-banner"
          :class="{
            'banner-error': backupStatusType === 'error',
            'banner-success': backupStatusType === 'success',
          }"
        >
          <span class="material-symbols-outlined text-[16px]">{{
            backupStatusType === 'error'
              ? 'error'
              : backupStatusType === 'success'
                ? 'check_circle'
                : 'info'
          }}</span>
          <span>{{ backupStatusText }}</span>
        </div>

        <div class="flex flex-col gap-2.5">
          <div class="backup-input-wrapper">
            <span class="material-symbols-outlined backup-input-icon">dns</span>
            <input
              v-model="webdavConfig.serverUrl"
              class="backup-email-input"
              type="url"
              placeholder="服务器地址，如 https://dav.jianguoyun.com/dav/"
            />
          </div>

          <div class="backup-input-wrapper">
            <span class="material-symbols-outlined backup-input-icon">person</span>
            <input
              v-model="webdavConfig.username"
              class="backup-email-input"
              type="text"
              placeholder="请输入 WebDAV 账号（坚果云填登录邮箱）"
            />
          </div>

          <div class="backup-input-wrapper">
            <span class="material-symbols-outlined backup-input-icon">key</span>
            <input
              v-model="webdavConfig.password"
              class="backup-email-input"
              type="password"
              placeholder="请输入应用专用密码（非登录主密码）"
            />
          </div>

          <div class="backup-input-wrapper">
            <span class="material-symbols-outlined backup-input-icon">description</span>
            <input
              v-model="webdavConfig.remotePath"
              class="backup-email-input"
              type="text"
              placeholder="备份文件路径，默认 我的坚果云/AppBackups/iTabLink/itablink-backup.itablink"
            />
          </div>

          <div class="backup-input-wrapper">
            <span class="material-symbols-outlined backup-input-icon">lock</span>
            <input
              v-model="webdavConfig.encryptionPassphrase"
              class="backup-email-input"
              type="password"
              placeholder="备份加密口令（可选，留空仅压缩封装；填写将启用端到端加密）"
            />
          </div>

          <span class="text-[11px] text-gray-400 px-1">
            云端备份采用 .itablink 压缩封装；设置加密口令后将使用 AES-256-GCM 加密（口令仅存本地）
          </span>

          <div class="flex items-center justify-end gap-2 mt-1">
            <button
              class="backup-row-btn btn-outline"
              type="button"
              :disabled="isBackupBusy"
              @click="handleSaveOnly"
            >
              保存配置
            </button>
            <button
              class="settings-btn-primary"
              type="button"
              :disabled="isBackupBusy"
              @click="handleTestWebDav"
            >
              测试连接
            </button>
          </div>
        </div>

        <div class="card-inner-divider"></div>

        <div class="flex flex-col gap-3">
          <div class="backup-action-row">
            <div class="backup-row-info">
              <span class="backup-row-title">备份本地数据至 WebDAV</span>
              <span class="backup-row-desc"
                >将当前配置、小组件及图标布局上传到你的 WebDAV 网盘</span
              >
            </div>
            <button
              class="backup-row-btn"
              type="button"
              :disabled="isBackupBusy || !isWebDavConfigured"
              @click="handleUploadBackup"
            >
              立即备份
            </button>
          </div>

          <div class="backup-action-row">
            <div class="backup-row-info">
              <span class="backup-row-title">从 WebDAV 恢复历史数据</span>
              <span class="backup-row-desc">完整恢复网盘备份，移除本机独有的桌面与小组件数据</span>
            </div>
            <button
              class="backup-row-btn btn-outline"
              type="button"
              :disabled="isBackupBusy || !isWebDavConfigured"
              @click="handleRestoreCloudBackup"
            >
              恢复数据
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="settings-section-block">
      <span class="card-section-title px-1">本地数据备份</span>
      <div class="settings-card p-5 flex flex-col gap-4">
        <div class="backup-action-row">
          <div class="backup-row-info">
            <span class="backup-row-title">导出本地数据 (.itablink)</span>
            <span class="backup-row-desc"
              >将配置、图标与小组件数据打包为 .itablink 备份文件（已填加密口令时同步加密）</span
            >
          </div>
          <button
            class="backup-row-btn btn-outline"
            type="button"
            :disabled="isBackupBusy"
            @click="handleExportBackupFile"
          >
            导出
          </button>
        </div>

        <div class="card-inner-divider"></div>

        <div class="backup-action-row">
          <div class="backup-row-info">
            <span class="backup-row-title">导入备份数据 (.itablink)</span>
            <span class="backup-row-desc"
              >完整恢复 .itablink 文件，移除本机独有的桌面与小组件数据</span
            >
          </div>
          <button
            class="backup-row-btn btn-outline"
            type="button"
            :disabled="isBackupBusy"
            @click="backupFileInputRef?.click()"
          >
            导入
          </button>
        </div>

        <input
          ref="backupFileInputRef"
          type="file"
          accept=".itablink,application/octet-stream"
          class="hidden"
          @change="handleImportBackupFile"
        />
      </div>
    </div>

    <div class="settings-card p-5 flex justify-between items-center">
      <span class="text-xs text-gray-500 flex items-center gap-1.5">
        <span class="material-symbols-outlined text-[16px] text-gray-400">history</span>
        上次同步时间：{{ formatBackupTime(backupLastUpdatedAt) }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.settings-group-stack,
.settings-section-block {
  display: flex;
  width: 100%;
  flex-direction: column;
}

.settings-group-stack {
  gap: 12px;
}

.settings-section-block {
  gap: 8px;
}

.settings-card {
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
  color: #1f2937;
}

.card-section-title {
  color: #111827;
  font-size: 14px;
  font-weight: 600;
}

.backup-status-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px solid rgba(59, 130, 246, 0.15);
  border-radius: 8px;
  background: rgba(59, 130, 246, 0.08);
  color: #2563eb;
  font-size: 12px;
  padding: 8px 12px;
}

.backup-status-banner.banner-error {
  border-color: rgba(239, 68, 68, 0.15);
  background: rgba(239, 68, 68, 0.08);
  color: #ef4444;
}

.backup-status-banner.banner-success {
  border-color: rgba(34, 197, 94, 0.2);
  background: rgba(34, 197, 94, 0.08);
  color: #16a34a;
}

.backup-input-wrapper {
  position: relative;
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
}

.backup-input-icon {
  position: absolute;
  left: 12px;
  color: #9ca3af;
  font-size: 16px !important;
  pointer-events: none;
}

.backup-email-input {
  width: 100%;
  height: 36px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  border-radius: 10px;
  outline: none;
  background: rgba(0, 0, 0, 0.035);
  color: #111827;
  font-size: 13px;
  padding: 0 12px 0 34px;
  transition: all 150ms ease;
}

.backup-email-input:focus {
  border-color: rgba(59, 130, 246, 0.5);
  background: #fff;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.backup-action-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.backup-row-info {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}

.backup-row-title {
  color: #374151;
  font-size: 13px;
  font-weight: 600;
}

.backup-row-desc {
  color: #9ca3af;
  font-size: 11px;
  line-height: 1.35;
}

.backup-row-btn,
.settings-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  background: #3b82f6;
  color: #fff;
  cursor: pointer;
  font-weight: 600;
  transition: all 150ms ease;
}

.settings-btn-primary {
  height: 30px;
  border-radius: 7px;
  font-size: 12px;
  padding: 0 14px;
}

.backup-row-btn {
  flex-shrink: 0;
  height: 28px;
  border-radius: 6px;
  font-size: 12px;
  padding: 0 12px;
}

.backup-row-btn:hover:not(:disabled),
.settings-btn-primary:hover:not(:disabled) {
  background: #2563eb;
  transform: translateY(-1px);
}

.backup-row-btn:disabled,
.settings-btn-primary:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.backup-row-btn.btn-outline {
  border: 1px solid rgba(0, 0, 0, 0.08);
  background: transparent;
  color: #4b5563;
}

.backup-row-btn.btn-outline:hover:not(:disabled) {
  border-color: rgba(0, 0, 0, 0.15);
  background: rgba(0, 0, 0, 0.02);
  color: #1f2937;
}

.card-inner-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.05);
}
</style>
