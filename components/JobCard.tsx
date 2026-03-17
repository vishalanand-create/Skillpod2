'use client'

import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { matchLabel } from '@/lib/matchScore'
import {
  Building2, MapPin, Clock, ExternalLink,
  Bookmark, CheckCircle, X, IndianRupee,
} from 'lucide-react'

interface Job {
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

interface Props {
  userJobId: string
  job: Job
  status: 'new' | 'saved' | 'applied' | 'dismissed'
  matchScore: number | null
  onStatusChange: (id: string, status: string) => void
}

export function JobCard({ userJobId, job, status, matchScore, onStatusChange }: Props) {
  const [expanded, setExpanded] = useState(false)
  const { label: matchLbl, color: matchColor } = matchLabel(matchScore ?? 0)

  const postedAgo = job.posted_at
    ? formatDistanceToNow(new Date(job.posted_at), { addSuffix: true })
    : null

  const salary = job.salary_min
    ? `₹${(job.salary_min / 100000).toFixed(1)}L${job.salary_max ? `–${(job.salary_max / 100000).toFixed(1)}L` : '+'}`
    : null

  return (
    <div className={`glass rounded-2xl p-5 transition-all duration-200 hover:border-white/10 group ${
      status === 'applied' ? 'opacity-70' : ''
    }`}>
      <div className="flex items-start gap-4">
        {/* Company avatar */}
        <div className="w-10 h-10 rounded-xl bg-surface-2 flex items-center justify-center flex-shrink-0 border border-surface-3 text-sm font-bold text-slate-400 font-mono">
          {job.company?.[0]?.toUpperCase() ?? '?'}
        </div>

        <div className="flex-1 min-w-0">
          {/* Title row */}
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-semibold text-white text-sm leading-snug truncate">
              {job.title}
            </h3>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {/* Match score badge */}
              <span className={`text-xs font-mono font-medium ${matchColor}`}>
                {matchScore ?? 0}%
              </span>
              <span className={`text-xs ${matchColor} hidden sm:inline`}>{matchLbl}</span>
            </div>
          </div>

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mb-3">
            {job.company && (
              <span className="flex items-center gap-1">
                <Building2 className="w-3 h-3" /> {job.company}
              </span>
            )}
            {job.location && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" /> {job.location}
              </span>
            )}
            {postedAgo && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" /> {postedAgo}
              </span>
            )}
            {salary && (
              <span className="flex items-center gap-1 text-emerald-500">
                <IndianRupee className="w-3 h-3" /> {salary}
              </span>
            )}
            <span className="font-mono text-slate-600 capitalize">{job.source}</span>
          </div>

          {/* Description toggle */}
          {job.description && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-xs text-slate-500 hover:text-slate-300 transition-colors mb-3">
              {expanded ? 'Show less ▲' : 'Show description ▼'}
            </button>
          )}
          {expanded && job.description && (
            <p className="text-xs text-slate-400 leading-relaxed mb-3 border-l-2 border-surface-3 pl-3">
              {job.description.slice(0, 500)}{job.description.length > 500 ? '…' : ''}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2">
            <a href={job.apply_url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white transition-colors font-medium">
              Apply <ExternalLink className="w-3 h-3" />
            </a>

            <button
              onClick={() => onStatusChange(userJobId, status === 'saved' ? 'new' : 'saved')}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors ${
                status === 'saved'
                  ? 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/20'
                  : 'bg-surface-2 text-slate-400 hover:text-yellow-400 hover:bg-yellow-500/10'
              }`}>
              <Bookmark className="w-3 h-3" />
              {status === 'saved' ? 'Saved' : 'Save'}
            </button>

            <button
              onClick={() => onStatusChange(userJobId, status === 'applied' ? 'new' : 'applied')}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors ${
                status === 'applied'
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                  : 'bg-surface-2 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10'
              }`}>
              <CheckCircle className="w-3 h-3" />
              {status === 'applied' ? 'Applied' : 'Mark Applied'}
            </button>

            <button
              onClick={() => onStatusChange(userJobId, 'dismissed')}
              className="ml-auto text-xs px-2 py-1.5 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
