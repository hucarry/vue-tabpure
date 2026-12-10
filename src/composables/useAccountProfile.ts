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
    return currentUser.value.mode === 'web' ? '网页账号' : '本地登录'
  })
  const syncLabel = computed(() =>
    hasWebDavSync?.value ? 'WebDAV 网盘同步已配置' : '可在备份页配置 WebDAV 云同步',
  )

  return {
    account,
    displayName,
    initials,
    statusLabel,
    syncLabel,
  }
}
