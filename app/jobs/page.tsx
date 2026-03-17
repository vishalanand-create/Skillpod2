'use client'

import { useEffect, useState, useCallback } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { JobCard } from '@/components/JobCard'
import { FilterPanel } from '@/components/FilterPanel'
import { NotificationBanner } from '@/components/NotificationBanner'
import { Loader2, RefreshCw, SearchX, Zap } from 'lucide-react'

type JobWithMeta = {
  id: string
  job_id: string
  status: 'new' | 'saved' | 'applied' | 'dismissed'
  match_score: number | null
  job: {
    id: string
    title: string
    company: string | null
    location: string | null
    description: string | null
    salary_min: number | null
    salary_max: number | null
    salary_currency: string
    apply_url: string
    posted_at: string | null
    source: string
  }
}

export type Filters = {
  status:    'all' | 'new' | 'saved' | 'applied'
  location:  'all' | 'Bangalore' | 'Noida'
  minScore:  number
  sortBy:    'date' | 'score'
}

const DEFAULT_FILTERS: Filters = {
  status:   'all',
  location: 'all',
  minScore: 0,
  sortBy:   'score',
}

export default function JobsPage() {
  const [jobs,       setJobs]       = useState<JobWithMeta[]>([])
  const [filtered,   setFiltered]   = useState<JobWithMeta[]>([])
  const [loading,    setLoading]    = useState(true)
  const [searching,  setSearching]  = useState(false)
  const [filters,    setFilters]    = useState<Filters>(DEFAULT_FILTERS)
  const [newCount,   setNewCount]   = useState(0)

  const loadJobs = useCallback(async () => {
    setLoading(true)
    const supabase = createBrowserClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const { data } = await supabase
      .from('user_jobs')
      .select(`
        id, job_id, status, match_score,
        job:jobs(id, title, company, location, description, salary_min, salary_max, salary_currency, apply_url, posted_at, source)
      `)
      .eq('user_id', user.id)
      .neq('status', 'dismissed')
      .order('created_at', { ascending: false })
      .limit(100)

    const jobs = (data ?? []) as unknown as JobWithMeta[]
    setJobs(jobs)
    setNewCount(jobs.filter(j => j.status === 'new').length)
    setLoading(false)
  }, [])

  useEffect(() => { loadJobs() }, [loadJobs])

  // Apply filters
  useEffect(() => {
    let result = [...jobs]

    if (filters.status !== 'all') {
      result = result.filter(j => j.status === filters.status)
    }
    if (filters.location !== 'all') {
      result = result.filter(j =>
        j.job?.location?.toLowerCase().includes(filters.location.toLowerCase())
      )
    }
    if (filters.minScore > 0) {
      result = result.filter(j => (j.match_score ?? 0) >= filters.minScore)
    }

    result.sort((a, b) => {
      if (filters.sortBy === 'score') return (b.match_score ?? 0) - (a.match_score ?? 0)
      const dateA = a.job?.posted_at ? new Date(a.job.posted_at).getTime() : 0
      const dateB = b.job?.posted_at ? new Date(b.job.posted_at).getTime() : 0
      return dateB - dateA
    })

    setFiltered(result)
  }, [jobs, filters])

  async function triggerSearch() {
    setSearching(true)
    try {
      const res = await fetch('/api/search-jobs', { method: 'POST' })
      const { newJobs } = await res.json()
      if (newJobs > 0) await loadJobs()
    } catch (e) {
      console.error(e)
    }
    setSearching(false)
  }

  async function updateStatus(userJobId: string, status: string) {
    setJobs(prev => prev.map(j => j.id === userJobId ? { ...j, status: status as any } : j))
    await fetch(`/api/user-jobs/${userJobId}`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status }),
    })
    if (status === 'dismissed') {
      setJobs(prev => prev.filter(j => j.id !== userJobId))
    }
  }

  return (
    <div className="page-enter max-w-6xl mx-auto px-4 py-8">
      <NotificationBanner />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Job Matches</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {filtered.length} jobs · {newCount > 0 && <span className="text-brand-400">{newCount} new</span>}
          </p>
        </div>
        <button
          onClick={triggerSearch}
          disabled={searching}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-sm font-medium transition-all">
          {searching
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <Zap className="w-4 h-4" />}
          {searching ? 'Searching…' : 'Search Now'}
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar filters */}
        <div className="lg:w-56 flex-shrink-0">
          <FilterPanel filters={filters} onChange={setFilters} />
        </div>

        {/* Job list */}
        <div className="flex-1">
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="skeleton h-36 rounded-2xl" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="glass rounded-2xl p-12 text-center">
              <SearchX className="w-10 h-10 text-slate-600 mx-auto mb-4" />
              <h3 className="font-semibold text-white mb-1">No jobs found</h3>
              <p className="text-xs text-slate-500 mb-4">
                {jobs.length === 0
                  ? 'Click "Search Now" to fetch your first batch of matches'
                  : 'Try adjusting your filters'}
              </p>
              {jobs.length === 0 && (
                <button onClick={triggerSearch} disabled={searching}
                  className="flex items-center gap-2 mx-auto px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm transition-all">
                  <RefreshCw className="w-3.5 h-3.5" /> Fetch jobs
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(uj => (
                <JobCard
                  key={uj.id}
                  userJobId={uj.id}
                  job={uj.job}
                  status={uj.status}
                  matchScore={uj.match_score}
                  onStatusChange={updateStatus}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
