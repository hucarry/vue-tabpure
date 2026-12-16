import { computed, type Ref } from 'vue'

export interface AccountPreviewUser {
  displayName?: string
  account?: string
  mode?: 'web' | 'local' | 'guest'
}

export function useAccountProfile(
  currentUser: Ref<AccountPreviewUser | null>,
  hasWebDavSync?: Ref<boolean>,
) {
  const account = computed(() => currentUser.value?.account ?? '')
  const displayName = computed(() => {
    const name = currentUser.value?.displayName?.trim()
    return name || '本地用户'
  })
  const initials = computed(() => displayName.value.trim().slice(0, 2).toUpperCase() || 'IT')
  const statusLabel = computed(() => {
    if (!currentUser.value || currentUser.value.mode === 'guest') return '未登录'
    return currentUser.value.mode === 'web' ? '开发演示（未认证）' : '本地资料'
  })
  const syncLabel = computed(() =>
    hasWebDavSync?.value ? 'WebDAV 手动备份已配置' : '可在备份页配置 WebDAV 手动备份',
  )

  return {
    account,
    displayName,
    initials,
    statusLabel,
    syncLabel,
  }
}
