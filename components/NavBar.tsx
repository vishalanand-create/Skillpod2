'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { Briefcase, FileText, Settings, LayoutDashboard, LogIn } from 'lucide-react'

const NAV = [
  { href: '/',        label: 'Dashboard', icon: LayoutDashboard },
  { href: '/jobs',    label: 'Jobs',      icon: Briefcase },
  { href: '/resume',  label: 'Resume',    icon: FileText },
  { href: '/settings',label: 'Settings',  icon: Settings },
]

export function NavBar() {
  const pathname = usePathname()
  const router   = useRouter()
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    const supabase = createBrowserClient()
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user))

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-16 glass border-b border-surface-3 flex items-center px-4">
      <Link href="/" className="font-display font-bold text-lg gradient-text mr-8 flex-shrink-0">
        JobHunt
      </Link>

      {user && (
        <div className="flex items-center gap-1 flex-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href
            return (
              <Link key={href} href={href}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  active
                    ? 'bg-brand-600/15 text-brand-300'
                    : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                }`}>
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            )
          })}
        </div>
      )}

      {!user && (
        <div className="ml-auto">
          <Link href="/auth/login"
            className="flex items-center gap-2 text-sm px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white transition-colors">
            <LogIn className="w-4 h-4" />
            Sign in
          </Link>
        </div>
      )}
    </nav>
  )
}
