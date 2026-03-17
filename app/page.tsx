'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createBrowserClient } from '@/lib/supabase'
import type { Profile, Resume } from '@/lib/supabase'
import {
  Briefcase, FileText, Bell, Zap, ArrowRight,
  TrendingUp, MapPin, Clock, CheckCircle,
} from 'lucide-react'

export default function HomePage() {
  const [user,    setUser]    = useState<any>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [resume,  setResume]  = useState<Resume | null>(null)
  const [stats,   setStats]   = useState({ total: 0, new: 0, saved: 0, applied: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createBrowserClient()

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)

      if (user) {
        const [{ data: p }, { data: r }, { data: uj }] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', user.id).single(),
          supabase.from('resumes').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).single(),
          supabase.from('user_jobs').select('status').eq('user_id', user.id),
        ])
        setProfile(p)
        setResume(r)
        if (uj) {
          setStats({
            total:   uj.length,
            new:     uj.filter(j => j.status === 'new').length,
            saved:   uj.filter(j => j.status === 'saved').length,
            applied: uj.filter(j => j.status === 'applied').length,
          })
        }
      }
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <LoadingSkeleton />

  if (!user) return <LandingPage />

  return (
    <div className="page-enter max-w-5xl mx-auto px-4 py-10">
      {/* Greeting */}
      <div className="mb-10">
        <p className="text-sm text-slate-500 font-mono mb-1">Welcome back,</p>
        <h1 className="font-display text-3xl font-bold text-white">
          {profile?.full_name?.split(' ')[0] ?? 'Jobseeker'} 👋
        </h1>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {[
          { label: 'Total Jobs',   value: stats.total,   icon: Briefcase,   color: 'text-brand-400' },
          { label: 'New Matches',  value: stats.new,     icon: Zap,         color: 'text-accent-400' },
          { label: 'Saved',        value: stats.saved,   icon: TrendingUp,  color: 'text-yellow-400' },
          { label: 'Applied',      value: stats.applied, icon: CheckCircle, color: 'text-emerald-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="glass rounded-2xl p-5">
            <Icon className={`w-5 h-5 ${color} mb-3`} />
            <div className="font-display text-3xl font-bold text-white">{value}</div>
            <div className="text-xs text-slate-500 mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* Resume status */}
      <div className="glass rounded-2xl p-6 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${resume ? 'bg-emerald-500/10' : 'bg-slate-800'}`}>
              <FileText className={`w-5 h-5 ${resume ? 'text-emerald-400' : 'text-slate-500'}`} />
            </div>
            <div>
              <h3 className="font-semibold text-white text-sm">
                {resume ? resume.file_name : 'No resume uploaded'}
              </h3>
              <p className="text-xs text-slate-500">
                {resume
                  ? `${resume.skills?.length ?? 0} skills · ${resume.job_titles?.[0] ?? 'No title detected'}`
                  : 'Upload your resume to start getting matches'}
              </p>
            </div>
          </div>
          <Link href="/resume"
            className="text-xs px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white transition-colors font-medium">
            {resume ? 'Update' : 'Upload'}
          </Link>
        </div>
        {resume && (
          <div className="mt-4 flex flex-wrap gap-2">
            {resume.skills?.slice(0, 8).map(skill => (
              <span key={skill} className="text-xs px-2.5 py-1 rounded-lg bg-surface-3 text-slate-300 font-mono">
                {skill}
              </span>
            ))}
            {(resume.skills?.length ?? 0) > 8 && (
              <span className="text-xs px-2.5 py-1 rounded-lg bg-surface-3 text-slate-500">
                +{resume.skills!.length - 8} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            href:  '/jobs',
            icon:  Briefcase,
            color: 'from-brand-600 to-brand-700',
            title: 'Browse Jobs',
            desc:  'See your matched job listings',
          },
          {
            href:  '/settings',
            icon:  Bell,
            color: 'from-purple-700 to-accent-600',
            title: 'Notifications',
            desc:  'Configure daily alerts',
          },
          {
            href:  '/resume',
            icon:  FileText,
            color: 'from-emerald-700 to-teal-700',
            title: 'Resume',
            desc:  'Upload or update your CV',
          },
        ].map(({ href, icon: Icon, color, title, desc }) => (
          <Link key={href} href={href}
            className={`glass rounded-2xl p-5 hover:scale-[1.02] transition-transform group`}>
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-4`}>
              <Icon className="w-5 h-5 text-white" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-white text-sm">{title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-white group-hover:translate-x-1 transition-all" />
            </div>
          </Link>
        ))}
      </div>

      {/* Locations badge */}
      <div className="mt-8 flex items-center gap-2 text-xs text-slate-500">
        <MapPin className="w-3.5 h-3.5" />
        <span>Searching Bangalore & Noida</span>
        <span className="mx-2">·</span>
        <Clock className="w-3.5 h-3.5" />
        <span>Daily search at 8:00 AM IST</span>
      </div>
    </div>
  )
}

// ─── Landing page for unauthenticated users ───────────────────────
function LandingPage() {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex items-center justify-center overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-brand-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/3 left-1/3 w-[400px] h-[400px] bg-accent-600/8 rounded-full blur-[100px] pointer-events-none" />

      <div className="relative text-center max-w-2xl mx-auto px-4 page-enter">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs text-slate-400 mb-8 font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          100% free · No credit card required
        </div>

        <h1 className="font-display text-5xl md:text-6xl font-bold leading-tight mb-6">
          Your automated{' '}
          <span className="gradient-text">job hunt</span>{' '}
          starts here
        </h1>

        <p className="text-slate-400 text-lg mb-10 leading-relaxed">
          Upload your resume. We'll search Bangalore & Noida daily, match jobs to your skills,
          and notify you the moment new ones appear.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/auth/login"
            className="px-6 py-3 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-semibold transition-all hover:scale-[1.02] glow-brand">
            Get started free
          </Link>
          <Link href="#features"
            className="px-6 py-3 rounded-2xl glass text-slate-300 hover:text-white transition-colors font-medium">
            See how it works
          </Link>
        </div>

        {/* Feature pills */}
        <div className="mt-14 flex flex-wrap justify-center gap-3" id="features">
          {[
            'PDF Resume Parsing', 'Adzuna + JSearch APIs', 'Daily Cron Search',
            'Email Digest', 'Browser Push', 'Bangalore & Noida',
          ].map(f => (
            <span key={f} className="glass text-xs px-3 py-1.5 rounded-full text-slate-400">
              {f}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <div className="skeleton h-8 w-48 mb-10 rounded-xl" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}
      </div>
      <div className="skeleton h-32 rounded-2xl mb-6" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}
      </div>
    </div>
  )
}
