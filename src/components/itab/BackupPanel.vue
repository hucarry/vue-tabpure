<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useBackupSettings } from '../../composables/useBackupSettings'

const backupFileInputRef = ref<HTMLInputElement | null>(null)
const {
  backupEmail,
  backupPassword,
  authMode,
  currentUser,
  backupStatusText,
  backupLastUpdatedAt,
  isBackupBusy,
  exportBackupFile,
  refreshBackupStatus,
  handleAuthAction,
  handleLogout,
  handleUploadBackup,
  handleRestoreCloudBackup,
  handleSyncToLocal,
  handleImportBackupFile,
  formatBackupTime,
} = useBackupSettings()

onMounted(() => {
  void refreshBackupStatus()
})
</script>

<template>
  <div class="settings-group-stack">
    <div class="settings-section-block">
      <span class="card-section-title px-1">云端同步管理</span>
      <div class="settings-card p-5 flex flex-col gap-4">
        <div class="flex items-start gap-3">
          <span class="material-symbols-outlined text-[22px] text-blue-500 mt-0.5"
            >cloud_queue</span
          >
          <div class="flex flex-col gap-0.5 flex-1">
            <span class="font-semibold text-[14px] text-gray-800">Supabase 账号云同步</span>
            <span class="text-xs text-gray-400">使用账号和密码进行安全云同步</span>
          </div>
        </div>

        <div
          v-if="backupStatusText"
          class="backup-status-banner"
          :class="{
            'banner-error':
              backupStatusText.includes('失败') ||
              backupStatusText.includes('输入') ||
              backupStatusText.includes('至少'),
          }"
        >
          <span class="material-symbols-outlined text-[16px]">{{
            backupStatusText.includes('失败') ||
            backupStatusText.includes('输入') ||
            backupStatusText.includes('至少')
              ? 'error'
              : 'info'
          }}</span>
          <span>{{ backupStatusText }}</span>
        </div>

        <div v-if="!currentUser" class="flex flex-col gap-3">
          <div class="backup-input-wrapper">
            <span class="material-symbols-outlined backup-input-icon">mail</span>
            <input
              v-model="backupEmail"
              class="backup-email-input"
              type="email"
              placeholder="请输入电子邮箱"
            />
          </div>

          <div class="backup-input-wrapper">
            <span class="material-symbols-outlined backup-input-icon">lock</span>
            <input
              v-model="backupPassword"
              class="backup-email-input"
              type="password"
              placeholder="请输入密码（至少6位）"
            />
          </div>

          <div class="flex items-center justify-between gap-4 mt-1">
            <button
              class="text-xs text-blue-500 hover:underline"
              type="button"
              @click="authMode = authMode === 'login' ? 'register' : 'login'"
            >
              {{ authMode === 'login' ? '没有账号？立即注册' : '已有账号？去登录' }}
            </button>
            <button
              class="settings-btn-primary"
              type="button"
              :disabled="isBackupBusy"
              @click="handleAuthAction"
            >
              {{ authMode === 'login' ? '登录' : '注册并登录' }}
            </button>
          </div>
        </div>

        <div v-else class="flex flex-col gap-3">
          <div
            class="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100 gap-3"
          >
            <div class="flex items-center gap-2 min-w-0">
              <span class="material-symbols-outlined text-[18px] text-green-500 shrink-0"
                >account_circle</span
              >
              <span class="text-xs font-semibold text-gray-700 truncate" :title="currentUser.email">
                {{ currentUser.email }}
              </span>
            </div>
            <button
              class="text-xs text-red-500 hover:underline flex items-center gap-0.5 shrink-0 whitespace-nowrap"
              type="button"
              @click="handleLogout"
            >
              <span class="material-symbols-outlined text-[14px] shrink-0">logout</span>
              <span>退出登录</span>
            </button>
          </div>
        </div>

        <div class="card-inner-divider"></div>

        <div class="flex flex-col gap-3">
          <div class="backup-action-row">
            <div class="backup-row-info">
              <span class="backup-row-title">备份本地数据至云端</span>
              <span class="backup-row-desc">将当前配置、小组件及图标布局安全备份到云数据库</span>
            </div>
            <button
              class="backup-row-btn"
              type="button"
              :disabled="isBackupBusy"
              @click="handleUploadBackup"
            >
              立即备份
            </button>
          </div>

          <div class="backup-action-row">
            <div class="backup-row-info">
              <span class="backup-row-title">从云端恢复历史数据</span>
              <span class="backup-row-desc">拉取云端最新的同步快照并应用到当前设备</span>
            </div>
            <button
              class="backup-row-btn btn-outline"
              type="button"
              :disabled="isBackupBusy"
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
            <span class="backup-row-title">导出本地数据 (.json)</span>
            <span class="backup-row-desc"
              >下载当前浏览器中的所有配置、图标与小组件数据为备份文件</span
            >
          </div>
          <button class="backup-row-btn btn-outline" type="button" @click="exportBackupFile">
            导出
          </button>
        </div>

        <div class="card-inner-divider"></div>

        <div class="backup-action-row">
          <div class="backup-row-info">
            <span class="backup-row-title">导入备份数据 (.json)</span>
            <span class="backup-row-desc">选择之前导出的本地数据文件以覆盖当前浏览器的配置</span>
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
          accept="application/json,.json"
          class="hidden"
          @change="handleImportBackupFile"
        />
      </div>
    </div>

    <div class="settings-card p-5 flex justify-between items-center">
      <span class="text-xs text-gray-500 flex items-center gap-1.5">
        <span class="material-symbols-outlined text-[16px] text-gray-400">history</span>
        上次备份时间：{{ formatBackupTime(backupLastUpdatedAt) || '暂无备份' }}
      </span>
      <button
        class="text-xs text-blue-500 font-semibold hover:underline"
        type="button"
        :disabled="isBackupBusy"
        @click="handleSyncToLocal"
      >
        强制同步到本地
      </button>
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
