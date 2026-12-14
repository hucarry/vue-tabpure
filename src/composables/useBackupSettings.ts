import { computed, reactive, ref } from 'vue'
import { exportBackupFile, importBackupFile } from '../utils/backupSync'
import {
  defaultWebDavConfig,
  loadWebDavConfig,
  restoreWebDavBackup,
  saveWebDavConfig,
  testWebDavConnection,
  uploadWebDavBackup,
  type WebDavConfig,
} from '../utils/webdavSync'

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function confirmRestore() {
  return window.confirm(
    '恢复将替换本机的桌面、设置和小组件数据，删除备份中没有的内容。WebDAV 连接设置会保留。建议先导出当前数据。确定恢复吗？',
  )
}

function reloadAfterRestore() {
  window.setTimeout(() => {
    window.location.reload()
  }, 250)
}

export function useBackupSettings() {
  const webdavConfig = reactive<WebDavConfig>(loadWebDavConfig())
  const backupStatusText = ref('')
  const backupStatusType = ref<'info' | 'success' | 'error'>('info')
  const backupLastUpdatedAt = ref(webdavConfig.lastSyncedAt || '')
  const isBackupBusy = ref(false)

  const isWebDavConfigured = computed(() =>
    Boolean(webdavConfig.serverUrl.trim() && webdavConfig.username.trim() && webdavConfig.password),
  )

  function setStatus(text: string, type: 'info' | 'success' | 'error' = 'info') {
    backupStatusText.value = text
    backupStatusType.value = type
  }

  function saveCurrentWebDavConfig() {
    saveWebDavConfig({
      serverUrl: webdavConfig.serverUrl.trim(),
      username: webdavConfig.username.trim(),
      password: webdavConfig.password,
      remotePath: webdavConfig.remotePath.trim() || defaultWebDavConfig.remotePath,
      encryptionPassphrase: webdavConfig.encryptionPassphrase ?? '',
      lastSyncedAt: webdavConfig.lastSyncedAt,
    })
  }

  async function handleTestWebDav() {
    saveCurrentWebDavConfig()
    isBackupBusy.value = true
    setStatus('正在测试 WebDAV 连接...', 'info')
    try {
      await testWebDavConnection({ ...webdavConfig })
      setStatus('WebDAV 连接成功，账号认证通过', 'success')
    } catch (error) {
      setStatus(getErrorMessage(error, 'WebDAV 连接测试失败'), 'error')
    } finally {
      isBackupBusy.value = false
    }
  }

  async function handleUploadBackup() {
    saveCurrentWebDavConfig()
    isBackupBusy.value = true
    setStatus('正在打包并上传备份至 WebDAV...', 'info')
    try {
      const result = await uploadWebDavBackup({ ...webdavConfig })
      webdavConfig.lastSyncedAt = result.updatedAt
      backupLastUpdatedAt.value = result.updatedAt
      setStatus('已成功备份到 WebDAV 网盘', 'success')
    } catch (error) {
      setStatus(getErrorMessage(error, 'WebDAV 上传备份失败'), 'error')
    } finally {
      isBackupBusy.value = false
    }
  }

  async function handleRestoreCloudBackup() {
    if (!confirmRestore()) return
    saveCurrentWebDavConfig()
    isBackupBusy.value = true
    setStatus('正在从 WebDAV 拉取并恢复数据...', 'info')
    try {
      const result = await restoreWebDavBackup({ ...webdavConfig })
      webdavConfig.lastSyncedAt = result.updatedAt
      backupLastUpdatedAt.value = result.updatedAt
      setStatus(
        result.mirrorSynced
          ? 'WebDAV 备份已恢复，正在刷新页面...'
          : '本地数据已恢复，扩展副本同步待重试，正在刷新页面...',
        result.mirrorSynced ? 'success' : 'error',
      )
      reloadAfterRestore()
    } catch (error) {
      setStatus(getErrorMessage(error, '从 WebDAV 恢复失败'), 'error')
    } finally {
      isBackupBusy.value = false
    }
  }

  async function handleExportBackupFile() {
    isBackupBusy.value = true
    try {
      await exportBackupFile(webdavConfig.encryptionPassphrase ?? '')
      setStatus('已导出本地 .itablink 备份文件', 'success')
    } catch (error) {
      setStatus(getErrorMessage(error, '导出本地备份失败'), 'error')
    } finally {
      isBackupBusy.value = false
    }
  }

  async function handleImportBackupFile(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file || !confirmRestore()) {
      input.value = ''
      return
    }

    isBackupBusy.value = true
    try {
      const mirrorSynced = await importBackupFile(file, webdavConfig.encryptionPassphrase ?? '')
      setStatus(
        mirrorSynced
          ? '本地备份文件已导入，正在刷新页面...'
          : '本地数据已恢复，扩展副本同步待重试，正在刷新页面...',
        mirrorSynced ? 'success' : 'error',
      )
      reloadAfterRestore()
    } catch (error) {
      setStatus(getErrorMessage(error, '导入备份文件失败，请确认文件格式'), 'error')
    } finally {
      input.value = ''
      isBackupBusy.value = false
    }
  }

  function formatBackupTime(timestamp: string) {
    if (!timestamp) {
      return '暂无同步记录'
    }

    const parsed = new Date(timestamp)
    if (Number.isNaN(parsed.getTime())) {
      return timestamp
    }

    return parsed.toLocaleString('zh-CN', { hour12: false })
  }

  return {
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
  }
}
