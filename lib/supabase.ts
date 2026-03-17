import { createClient } from '@supabase/supabase-js'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'

// ─── Types ──────────────────────────────────────────────────────
export type Profile = {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  email_notify: boolean
  push_notify: boolean
  push_subscription: PushSubscriptionJSON | null
  created_at: string
  updated_at: string
}

export type Resume = {
  id: string
  user_id: string
  file_name: string
  parsed_text: string | null
  skills: string[]
  job_titles: string[]
  experience_yrs: number | null
  education: string[] | null
  raw_keywords: string[]
  created_at: string
}

export type Job = {
  id: string
  external_id: string
  source: 'adzuna' | 'jsearch'
  title: string
  company: string | null
  location: string | null
  description: string | null
  salary_min: number | null
  salary_max: number | null
  salary_currency: string
  apply_url: string
  posted_at: string | null
  fetched_at: string
}

export type UserJob = {
  id: string
  user_id: string
  job_id: string
  status: 'new' | 'saved' | 'applied' | 'dismissed'
  match_score: number | null
  notified: boolean
  created_at: string
  job?: Job
}

// ─── Browser client (for client components) ──────────────────────
export function createBrowserClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

// ─── Server client (for Server Components / Route Handlers) ──────
export function createServerSupabaseClient() {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          try { cookieStore.set({ name, value, ...options }) } catch {}
        },
        remove(name: string, options: CookieOptions) {
          try { cookieStore.set({ name, value: '', ...options }) } catch {}
        },
      },
    }
  )
}

// ─── Admin client with service_role (server-only!) ───────────────
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}
