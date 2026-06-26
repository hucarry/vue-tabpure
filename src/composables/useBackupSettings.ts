import { ref } from 'vue'
import type { User } from '@supabase/supabase-js'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  downloadBackup,
  exportBackupFile,
  getBackupStatus,
  getCurrentUser,
  importBackupFile,
  restoreCloudBackup,
  signInWithEmailAndPassword,
  signOut,
  signUpWithEmailAndPassword,
  uploadBackup,
} from '../utils/backupSync'

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function reloadAfterRestore() {
  window.setTimeout(() => {
    window.location.reload()
  }, 250)
}

export function useBackupSettings() {
  const backupEmail = ref('')
  const backupPassword = ref('')
  const authMode = ref<'login' | 'register'>('login')
  const currentUser = ref<User | null>(null)
  const backupStatusText = ref('')
  const backupLastUpdatedAt = ref('')
  const isBackupBusy = ref(false)
  const backupFileInputRef = ref<HTMLInputElement | null>(null)

  async function refreshBackupStatus() {
    if (!isSupabaseConfigured) {
      backupStatusText.value = '请先配置 Supabase'
      return
    }

    try {
      const user = await getCurrentUser()
      currentUser.value = user
      if (!user) {
        backupStatusText.value = '请先登录'
        return
      }

      backupEmail.value = user.email || backupEmail.value
      const status = await getBackupStatus()
      backupLastUpdatedAt.value = status?.updatedAt || ''
      backupStatusText.value = status ? '云端备份已连接' : '云端暂无备份'
    } catch {
      currentUser.value = null
      backupStatusText.value = '备份状态获取失败'
    }
  }

  async function handleAuthAction() {
    const email = backupEmail.value.trim()
    const password = backupPassword.value.trim()

    if (!email) {
      backupStatusText.value = '请输入邮箱'
      return
    }
    if (!password || password.length < 6) {
      backupStatusText.value = '请输入至少6位密码'
      return
    }

    isBackupBusy.value = true
    try {
      if (authMode.value === 'register') {
        await signUpWithEmailAndPassword(email, password)
        backupStatusText.value = '注册成功，正在登录...'
      }

      const user = await signInWithEmailAndPassword(email, password)
      currentUser.value = user
      backupPassword.value = ''
      await refreshBackupStatus()
    } catch (error) {
      backupStatusText.value = getErrorMessage(error, '操作失败，请检查账号密码或 Supabase 配置')
    } finally {
      isBackupBusy.value = false
    }
  }

  async function handleLogout() {
    isBackupBusy.value = true
    try {
      await signOut()
      currentUser.value = null
      backupEmail.value = ''
      backupPassword.value = ''
      backupStatusText.value = '已成功退出登录'
    } catch (error) {
      backupStatusText.value = getErrorMessage(error, '退出登录失败')
    } finally {
      isBackupBusy.value = false
    }
  }

  async function handleUploadBackup() {
    isBackupBusy.value = true
    try {
      const result = await uploadBackup()
      backupLastUpdatedAt.value = result.updatedAt
      backupStatusText.value = '备份成功'
    } catch (error) {
      backupStatusText.value = getErrorMessage(error, '备份失败')
    } finally {
      isBackupBusy.value = false
    }
  }

  async function handleRestoreCloudBackup() {
    isBackupBusy.value = true
    try {
      const result = await restoreCloudBackup()
      backupLastUpdatedAt.value = result.updatedAt
      backupStatusText.value = '已恢复云端数据，正在刷新页面'
      reloadAfterRestore()
    } catch (error) {
      backupStatusText.value = getErrorMessage(error, '恢复失败')
    } finally {
      isBackupBusy.value = false
    }
  }

  async function handleSyncToLocal() {
    isBackupBusy.value = true
    try {
      const result = await downloadBackup()
      backupLastUpdatedAt.value = result.updatedAt
      backupStatusText.value = '云端数据已下载，可点击恢复历史数据应用'
    } catch (error) {
      backupStatusText.value = getErrorMessage(error, '同步失败')
    } finally {
      isBackupBusy.value = false
    }
  }

  function openBackupFilePicker() {
    backupFileInputRef.value?.click()
  }

  async function handleImportBackupFile(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return

    isBackupBusy.value = true
    try {
      await importBackupFile(file)
      backupStatusText.value = '已导入本地备份，正在刷新页面'
      input.value = ''
      reloadAfterRestore()
    } catch {
      backupStatusText.value = '导入失败，文件格式不正确'
    } finally {
      isBackupBusy.value = false
    }
  }

  function formatBackupTime(value: string) {
    if (!value) return '暂无备份'
    return new Date(value).toLocaleString()
  }

  return {
    backupEmail,
    backupPassword,
    authMode,
    currentUser,
    backupStatusText,
    backupLastUpdatedAt,
    isBackupBusy,
    backupFileInputRef,
    exportBackupFile,
    refreshBackupStatus,
    handleAuthAction,
    handleLogout,
    handleUploadBackup,
    handleRestoreCloudBackup,
    handleSyncToLocal,
    openBackupFilePicker,
    handleImportBackupFile,
    formatBackupTime,
  }
}
