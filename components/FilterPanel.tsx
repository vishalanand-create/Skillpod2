'use client'

import type { Filters } from '@/app/jobs/page'
import { SlidersHorizontal } from 'lucide-react'

interface Props {
  filters: Filters
  onChange: (f: Filters) => void
}

export function FilterPanel({ filters, onChange }: Props) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch })

  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Filters</h3>
      </div>

      {/* Status */}
      <FilterSection label="Status">
        {(['all', 'new', 'saved', 'applied'] as const).map(s => (
          <FilterChip
            key={s}
            label={s.charAt(0).toUpperCase() + s.slice(1)}
            active={filters.status === s}
            onClick={() => set({ status: s })}
          />
        ))}
      </FilterSection>

      {/* Location */}
      <FilterSection label="Location">
        {(['all', 'Bangalore', 'Noida'] as const).map(l => (
          <FilterChip
            key={l}
            label={l === 'all' ? 'All cities' : l}
            active={filters.location === l}
            onClick={() => set({ location: l })}
          />
        ))}
      </FilterSection>

      {/* Min match score */}
      <FilterSection label={`Min Match: ${filters.minScore}%`}>
        <input
          type="range"
          min={0} max={80} step={10}
          value={filters.minScore}
          onChange={e => set({ minScore: Number(e.target.value) })}
          className="w-full accent-brand-500"
        />
        <div className="flex justify-between text-xs text-slate-600 mt-1">
          <span>0%</span><span>80%</span>
        </div>
      </FilterSection>

      {/* Sort */}
      <FilterSection label="Sort by">
        {([
          { value: 'score', label: 'Match Score' },
          { value: 'date',  label: 'Date Posted' },
        ] as const).map(({ value, label }) => (
          <FilterChip
            key={value}
            label={label}
            active={filters.sortBy === value}
            onClick={() => set({ sortBy: value })}
          />
        ))}
      </FilterSection>

      {/* Reset */}
      <button
        onClick={() => onChange({ status: 'all', location: 'all', minScore: 0, sortBy: 'score' })}
        className="mt-2 text-xs text-slate-500 hover:text-slate-300 transition-colors w-full text-center">
        Reset filters
      </button>
    </div>
  )
}

function FilterSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <p className="text-xs text-slate-500 mb-2">{label}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

function FilterChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`text-xs px-2.5 py-1 rounded-lg transition-colors ${
        active
          ? 'bg-brand-600/20 text-brand-300 border border-brand-600/30'
          : 'bg-surface-2 text-slate-500 hover:text-slate-300 hover:bg-surface-3'
      }`}>
      {label}
    </button>
  )
}
