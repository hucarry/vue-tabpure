import { isSupabaseConfigured, supabase } from '../lib/supabase'

export interface ItabBackupPayload {
  version: 1
  exportedAt: string
  localStorage: Record<string, string>
}

export interface BackupStatus {
  updatedAt: string
}

const backupTable = 'user_backups'

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('请先配置 Supabase')
  }

  return supabase
}

export function collectBackupData(): ItabBackupPayload {
  const data: Record<string, string> = {}

  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index)
    if (!key || !key.startsWith('itab-')) {
      continue
    }

    const value = localStorage.getItem(key)
    if (value !== null) {
      data[key] = value
    }
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    localStorage: data,
  }
}

export function restoreBackupData(payload: ItabBackupPayload) {
  if (!payload || payload.version !== 1 || !payload.localStorage) {
    throw new Error('备份数据格式不正确')
  }

  Object.entries(payload.localStorage).forEach(([key, value]) => {
    if (key.startsWith('itab-')) {
      localStorage.setItem(key, value)
    }
  })
}

export async function getCurrentUser() {
  const client = requireSupabase()
  const { data, error } = await client.auth.getUser()
  if (error) {
    throw error
  }

  return data.user
}

export async function signInWithEmail(email: string) {
  const client = requireSupabase()
  const { error } = await client.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: window.location.origin,
    },
  })

  if (error) {
    throw error
  }
}

export async function signUpWithEmailAndPassword(email: string, password: string) {
  const client = requireSupabase()
  const { data, error } = await client.auth.signUp({
    email,
    password,
  })
  if (error) {
    throw error
  }
  return data.user
}

export async function signInWithEmailAndPassword(email: string, password: string) {
  const client = requireSupabase()
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  })
  if (error) {
    throw error
  }
  return data.user
}

export async function signOut() {
  const client = requireSupabase()
  const { error } = await client.auth.signOut()
  if (error) {
    throw error
  }
}

export async function uploadBackup() {
  const client = requireSupabase()
  const user = await getCurrentUser()
  if (!user) {
    throw new Error('请先登录')
  }

  const payload = collectBackupData()
  const updatedAt = new Date().toISOString()
  const { error } = await client.from(backupTable).upsert({
    user_id: user.id,
    data: payload,
    updated_at: updatedAt,
  })

  if (error) {
    throw error
  }

  return {
    updatedAt,
  }
}

export async function downloadBackup() {
  const client = requireSupabase()
  const user = await getCurrentUser()
  if (!user) {
    throw new Error('请先登录')
  }

  const { data, error } = await client
    .from(backupTable)
    .select('data, updated_at')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('云端暂无备份')
  }

  return {
    payload: data.data as ItabBackupPayload,
    updatedAt: data.updated_at as string,
  }
}

export async function restoreCloudBackup() {
  const backup = await downloadBackup()
  restoreBackupData(backup.payload)
  return backup
}

export async function getBackupStatus(): Promise<BackupStatus | null> {
  const client = requireSupabase()
  const user = await getCurrentUser()
  if (!user) {
    return null
  }

  const { data, error } = await client
    .from(backupTable)
    .select('updated_at')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) {
    throw error
  }

  return data ? { updatedAt: data.updated_at as string } : null
}

export function exportBackupFile() {
  const payload = collectBackupData()
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `itab-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export async function importBackupFile(file: File) {
  const text = await file.text()
  restoreBackupData(JSON.parse(text) as ItabBackupPayload)
}
