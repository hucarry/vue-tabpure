import { computed, type Ref } from 'vue'
import type { User } from '@supabase/supabase-js'

function readMetadataString(user: User | null, keys: string[]) {
  if (!user?.user_metadata || typeof user.user_metadata !== 'object') {
    return ''
  }

  const metadata = user.user_metadata as Record<string, unknown>
  for (const key of keys) {
    const value = metadata[key]
    if (typeof value === 'string' && value.trim()) {
      return value.trim()
    }
  }

  return ''
}

export function useAccountProfile(currentUser: Ref<User | null>) {
  const email = computed(() => currentUser.value?.email ?? '')
  const displayName = computed(() => {
    const metadataName = readMetadataString(currentUser.value, [
      'name',
      'full_name',
      'display_name',
    ])
    if (metadataName) {
      return metadataName
    }

    return email.value ? email.value.split('@')[0] || email.value : '本地用户'
  })
  const initials = computed(() => displayName.value.trim().slice(0, 2).toUpperCase() || 'IT')
  const statusLabel = computed(() => (currentUser.value ? '已登录' : '未登录'))
  const syncLabel = computed(() =>
    currentUser.value ? 'Supabase 云同步可用' : '登录后可使用云同步',
  )

  return {
    email,
    displayName,
    initials,
    statusLabel,
    syncLabel,
  }
}
