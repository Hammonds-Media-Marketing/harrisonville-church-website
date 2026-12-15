import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'

/**
 * Service-role Supabase client. Server only: never import this from a client
 * component. It bypasses Row Level Security, so it is used for exactly two
 * things, neither of which acts on behalf of a signed-in member: the cron
 * routes and minting a password reset link for a signed-out visitor.
 */
export function getSupabaseAdmin(): SupabaseClient<Database> | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
