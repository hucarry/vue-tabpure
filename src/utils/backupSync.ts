import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { collectStorageByPrefix, setStorageItem } from './storageAdapter'

export interface ItabBackupPayload {
  version: 1
  exportedAt: string
  localStorage: Record<string, string>
}

export interface BackupStatus {
  updatedAt: string
}

const backupTable = 'user_backups'

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

export function parseBackupPayload(value: unknown): ItabBackupPayload {
  if (!isPlainRecord(value) || value.version !== 1 || !isPlainRecord(value.localStorage)) {
    throw new Error('备份数据格式不正确')
  }

  const localStorageData: Record<string, string> = {}
  Object.entries(value.localStorage).forEach(([key, storedValue]) => {
    if (!key.startsWith('itab-') || typeof storedValue !== 'string') {
      throw new Error('备份数据格式不正确')
    }
    localStorageData[key] = storedValue
  })

  return {
    version: 1,
    exportedAt: typeof value.exportedAt === 'string' ? value.exportedAt : '',
    localStorage: localStorageData,
  }
}

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('请先配置 Supabase')
  }

  return supabase
}

export function collectBackupData(): ItabBackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    localStorage: collectStorageByPrefix('itab-'),
  }
}

export function restoreBackupData(payload: ItabBackupPayload) {
  const safePayload = parseBackupPayload(payload)

  Object.entries(safePayload.localStorage).forEach(([key, value]) => {
    setStorageItem(key, value)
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
    payload: parseBackupPayload(data.data),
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
  restoreBackupData(parseBackupPayload(JSON.parse(text)))
}
