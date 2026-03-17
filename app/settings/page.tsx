'use client'

import { useEffect, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { Bell, Mail, Smartphone, Check, Loader2, LogOut, User, Shield } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function SettingsPage() {
  const router  = useRouter()
  const [profile,       setProfile]       = useState<any>(null)
  const [emailNotify,   setEmailNotify]   = useState(true)
  const [pushNotify,    setPushNotify]    = useState(false)
  const [pushSupported, setPushSupported] = useState(false)
  const [saving,        setSaving]        = useState<string | null>(null)
  const [saved,         setSaved]         = useState<string | null>(null)

  useEffect(() => {
    const supabase = createBrowserClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.push('/auth/login'); return }
      const { data } = await supabase
        .from('profiles').select('*').eq('id', user.id).single()
      if (data) {
        setProfile(data)
        setEmailNotify(data.email_notify ?? true)
        setPushNotify(data.push_notify ?? false)
      }
    })
    setPushSupported('Notification' in window && 'serviceWorker' in navigator)
  }, [router])

  function flash(key: string) {
    setSaved(key)
    setTimeout(() => setSaved(null), 2000)
  }

  async function toggleEmail(val: boolean) {
    setSaving('email')
    setEmailNotify(val)
    await fetch('/api/notify', {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ email_notify: val }),
    })
    setSaving(null)
    flash('email')
  }

  async function togglePush(val: boolean) {
    if (val) {
      // Request permission and subscribe
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        alert('Please allow notifications in your browser settings')
        return
      }

      setSaving('push')
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly:      true,
        applicationServerKey: urlBase64ToUint8Array(
          process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!
        ),
      })

      await fetch('/api/notify', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ subscription: sub.toJSON() }),
      })
      setPushNotify(true)
      setSaving(null)
      flash('push')
    } else {
      setSaving('push')
      await fetch('/api/notify', { method: 'DELETE' })
      setPushNotify(false)
      setSaving(null)
      flash('push')
    }
  }

  async function signOut() {
    const supabase = createBrowserClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  return (
    <div className="page-enter max-w-2xl mx-auto px-4 py-10">
      <h1 className="font-display text-3xl font-bold text-white mb-8">Settings</h1>

      {/* Profile */}
      <section className="glass rounded-2xl p-6 mb-4">
        <div className="flex items-center gap-3 mb-5">
          <User className="w-4 h-4 text-slate-400" />
          <h2 className="font-semibold text-white text-sm">Profile</h2>
        </div>
        <div className="flex items-center gap-4">
          {profile?.avatar_url
            ? <img src={profile.avatar_url} alt="" className="w-12 h-12 rounded-full" />
            : <div className="w-12 h-12 rounded-full bg-brand-600/20 flex items-center justify-center text-brand-400 font-display font-bold text-lg">
                {profile?.full_name?.[0] ?? profile?.email?.[0] ?? '?'}
              </div>
          }
          <div>
            <p className="font-medium text-white text-sm">{profile?.full_name ?? '—'}</p>
            <p className="text-xs text-slate-500">{profile?.email}</p>
          </div>
        </div>
      </section>

      {/* Notifications */}
      <section className="glass rounded-2xl p-6 mb-4">
        <div className="flex items-center gap-3 mb-5">
          <Bell className="w-4 h-4 text-slate-400" />
          <h2 className="font-semibold text-white text-sm">Notifications</h2>
        </div>

        <div className="space-y-4">
          {/* Email */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-600/10 flex items-center justify-center">
                <Mail className="w-4 h-4 text-brand-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Email digest</p>
                <p className="text-xs text-slate-500">Daily summary of new matches at 8 AM IST</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {saved === 'email' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
              {saving === 'email' && <Loader2 className="w-3.5 h-3.5 text-slate-400 animate-spin" />}
              <Toggle value={emailNotify} onChange={toggleEmail} />
            </div>
          </div>

          <div className="h-px bg-surface-3" />

          {/* Push */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-accent-500/10 flex items-center justify-center">
                <Smartphone className="w-4 h-4 text-accent-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Browser push</p>
                <p className="text-xs text-slate-500">
                  {pushSupported
                    ? 'Instant alerts when new jobs are found'
                    : 'Not supported in this browser'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {saved === 'push' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
              {saving === 'push' && <Loader2 className="w-3.5 h-3.5 text-slate-400 animate-spin" />}
              <Toggle value={pushNotify} onChange={togglePush} disabled={!pushSupported} />
            </div>
          </div>
        </div>
      </section>

      {/* Security */}
      <section className="glass rounded-2xl p-6 mb-4">
        <div className="flex items-center gap-3 mb-5">
          <Shield className="w-4 h-4 text-slate-400" />
          <h2 className="font-semibold text-white text-sm">Account</h2>
        </div>
        <button onClick={signOut}
          className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 transition-colors">
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </section>

      {/* Cron info */}
      <p className="text-xs text-slate-600 text-center mt-6">
        Automated job search runs daily at 8:00 AM IST via Vercel Cron.
        Jobs older than 3 days are automatically filtered out.
      </p>
    </div>
  )
}

function Toggle({ value, onChange, disabled = false }: {
  value: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      onClick={() => !disabled && onChange(!value)}
      disabled={disabled}
      className={`relative w-10 h-6 rounded-full transition-colors duration-200 ${
        value ? 'bg-brand-600' : 'bg-surface-3'
      } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}>
      <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
        value ? 'translate-x-5' : 'translate-x-1'
      }`} />
    </button>
  )
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  return Uint8Array.from([...rawData].map(c => c.charCodeAt(0)))
}
