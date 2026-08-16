import type { SupabaseClient } from '@supabase/supabase-js'

const env = (import.meta as unknown as { env?: Record<string, string> }).env ?? {}

export const supabaseUrl = (env.VITE_SUPABASE_URL || '').trim()
export const supabaseAnonKey = (env.VITE_SUPABASE_ANON_KEY || '').trim()
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

let clientPromise: Promise<SupabaseClient | null> | null = null

export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured) {
    return null
  }

  if (!clientPromise) {
    clientPromise = (async () => {
      const { createClient } = await import('@supabase/supabase-js')
      return createClient(supabaseUrl, supabaseAnonKey)
    })()
  }

  return clientPromise
}
