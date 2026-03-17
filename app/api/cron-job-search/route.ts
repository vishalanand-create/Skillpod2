// app/api/cron-job-search/route.ts
// Called by Vercel Cron daily at 08:30 IST (03:00 UTC)
// Runs job search for ALL users and triggers notifications

import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'
import { searchAdzuna, normalizeAdzunaJob } from '@/lib/adzuna'
import { searchJSearch, normalizeJSearchJob } from '@/lib/jsearch'
import { calculateMatchScore } from '@/lib/matchScore'
import { sendJobDigestEmail, sendPushNotification } from '@/lib/notifications'
import { subDays } from 'date-fns'

const LOCATIONS = ['Bangalore', 'Noida'] as const

export async function GET(req: NextRequest) {
  // Protect the cron endpoint with a secret header
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const admin = createAdminClient()
    const thresholdDate = subDays(new Date(), 3)

    // 1. Fetch all users who have a parsed resume
    const { data: resumes, error: resumesError } = await admin
      .from('resumes')
      .select('user_id, raw_keywords, job_titles, skills')

    if (resumesError || !resumes?.length) {
      return NextResponse.json({ message: 'No resumes found', users: 0 })
    }

    // Deduplicate by user (keep latest resume per user)
    const userResumeMap = new Map<string, typeof resumes[0]>()
    for (const r of resumes) {
      if (!userResumeMap.has(r.user_id)) userResumeMap.set(r.user_id, r)
    }

    let totalNewJobs = 0

    for (const [userId, resume] of userResumeMap) {
      const query = [
        resume.job_titles?.[0] ?? 'software engineer',
        ...(resume.skills ?? []).slice(0, 3),
      ].join(' ').slice(0, 80)

      const newJobIds: string[] = []

      for (const location of LOCATIONS) {
        const [adzunaResult, jsearchResult] = await Promise.allSettled([
          searchAdzuna(query, location),
          searchJSearch(query, location),
        ])

        const normalized = [
          ...(adzunaResult.status === 'fulfilled' ? adzunaResult.value.map(normalizeAdzunaJob) : []),
          ...(jsearchResult.status === 'fulfilled' ? jsearchResult.value.map(normalizeJSearchJob) : []),
        ]

        const recent = normalized.filter(j =>
          !j.posted_at || new Date(j.posted_at) >= thresholdDate
        )

        if (!recent.length) continue

        const { data: insertedJobs } = await admin
          .from('jobs')
          .upsert(recent, { onConflict: 'external_id,source', ignoreDuplicates: true })
          .select('id, title, company, description, apply_url, posted_at')

        if (!insertedJobs?.length) continue

        const userJobRows = insertedJobs.map(job => ({
          user_id:     userId,
          job_id:      job.id,
          match_score: calculateMatchScore(
            `${job.title} ${job.description ?? ''}`,
            resume.raw_keywords ?? []
          ),
          status:   'new' as const,
          notified: false,
        }))

        const { data: inserted } = await admin
          .from('user_jobs')
          .upsert(userJobRows, { onConflict: 'user_id,job_id', ignoreDuplicates: true })
          .select('job_id')

        if (inserted?.length) {
          newJobIds.push(...inserted.map(r => r.job_id))
          totalNewJobs += inserted.length
        }
      }

      if (!newJobIds.length) continue

      // 2. Fetch profile for notification preferences
      const { data: profile } = await admin
        .from('profiles')
        .select('email, full_name, email_notify, push_notify, push_subscription')
        .eq('id', userId)
        .single()

      if (!profile) continue

      // 3. Fetch the new job details for notification
      const { data: newJobs } = await admin
        .from('jobs')
        .select('title, company, location, apply_url, posted_at')
        .in('id', newJobIds)
        .limit(10)

      const { data: matchData } = await admin
        .from('user_jobs')
        .select('job_id, match_score')
        .eq('user_id', userId)
        .in('job_id', newJobIds)

      const matchMap = new Map(matchData?.map(m => [m.job_id, m.match_score]) ?? [])

      const jobsForNotif = (newJobs ?? []).map((j, i) => ({
        ...j,
        match_score: matchMap.get(newJobIds[i]) ?? null,
      }))

      // 4. Send email digest
      if (profile.email_notify && profile.email) {
        try {
          await sendJobDigestEmail({
            userEmail: profile.email,
            userName:  profile.full_name ?? profile.email.split('@')[0],
            jobs:      jobsForNotif,
          })
        } catch (e) {
          console.error(`[cron] Email failed for ${userId}:`, e)
        }
      }

      // 5. Send push notification
      if (profile.push_notify && profile.push_subscription) {
        const result = await sendPushNotification(profile.push_subscription as any, {
          title: `🎯 ${newJobIds.length} new job matches!`,
          body:  `Top match: ${jobsForNotif[0]?.title ?? 'View jobs'} at ${jobsForNotif[0]?.company ?? ''}`,
          url:   '/jobs',
        })
        if (!result.success && result.expired) {
          // Clean up expired subscription
          await admin
            .from('profiles')
            .update({ push_subscription: null, push_notify: false })
            .eq('id', userId)
        }
      }

      // 6. Mark as notified
      await admin
        .from('user_jobs')
        .update({ notified: true })
        .eq('user_id', userId)
        .in('job_id', newJobIds)
    }

    return NextResponse.json({
      success:    true,
      usersProcessed: userResumeMap.size,
      totalNewJobs,
      timestamp:  new Date().toISOString(),
    })
  } catch (err) {
    console.error('[cron-job-search] Fatal error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
