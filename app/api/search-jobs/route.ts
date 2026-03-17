// app/api/search-jobs/route.ts
// Manual job search trigger — called from the UI

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase'
import { searchAdzuna, normalizeAdzunaJob } from '@/lib/adzuna'
import { searchJSearch, normalizeJSearchJob } from '@/lib/jsearch'
import { calculateMatchScore } from '@/lib/matchScore'
import { subDays } from 'date-fns'

const LOCATIONS = ['Bangalore', 'Noida'] as const

export async function POST(req: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const admin = createAdminClient()

    // Fetch the user's latest resume keywords
    const { data: resume } = await admin
      .from('resumes')
      .select('raw_keywords, job_titles, skills')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (!resume) {
      return NextResponse.json(
        { error: 'No resume found. Please upload your resume first.' },
        { status: 400 }
      )
    }

    const query = [resume.job_titles?.[0] ?? 'software engineer', ...(resume.skills ?? []).slice(0, 3)]
      .join(' ')
      .slice(0, 80)

    const thresholdDate = subDays(new Date(), 3)
    let newJobsCount = 0

    for (const location of LOCATIONS) {
      // Run both APIs in parallel per location
      const [adzunaJobs, jsearchJobs] = await Promise.allSettled([
        searchAdzuna(query, location),
        searchJSearch(query, location),
      ])

      const normalized = [
        ...(adzunaJobs.status === 'fulfilled' ? adzunaJobs.value.map(normalizeAdzunaJob) : []),
        ...(jsearchJobs.status === 'fulfilled' ? jsearchJobs.value.map(normalizeJSearchJob) : []),
      ]

      // Filter: only last 3 days
      const recent = normalized.filter(j => {
        if (!j.posted_at) return true // include if date unknown
        return new Date(j.posted_at) >= thresholdDate
      })

      if (!recent.length) continue

      // Upsert jobs (ignore duplicates by external_id+source)
      const { data: insertedJobs, error: jobsError } = await admin
        .from('jobs')
        .upsert(recent, { onConflict: 'external_id,source', ignoreDuplicates: true })
        .select('id, title, company, description, external_id, source')

      if (jobsError) {
        console.error(`[search-jobs] Jobs upsert error for ${location}:`, jobsError)
        continue
      }

      if (!insertedJobs?.length) continue

      // Link to user with match score
      const userJobRows = insertedJobs.map(job => ({
        user_id:     user.id,
        job_id:      job.id,
        match_score: calculateMatchScore(
          `${job.title} ${job.description ?? ''}`,
          resume.raw_keywords ?? []
        ),
        status:   'new' as const,
        notified: false,
      }))

      await admin
        .from('user_jobs')
        .upsert(userJobRows, { onConflict: 'user_id,job_id', ignoreDuplicates: true })

      newJobsCount += insertedJobs.length
    }

    return NextResponse.json({ success: true, newJobs: newJobsCount })
  } catch (err) {
    console.error('[search-jobs] Unexpected error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
