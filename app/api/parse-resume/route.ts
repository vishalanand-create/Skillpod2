// app/api/parse-resume/route.ts
// Stores parsed resume data to Supabase after client-side parsing

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { fileName, parsedData } = body

    if (!parsedData || !fileName) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const admin = createAdminClient()

    // Upsert resume (one active resume per user)
    const { data, error } = await admin
      .from('resumes')
      .upsert(
        {
          user_id:        user.id,
          file_name:      fileName,
          parsed_text:    parsedData.rawText ?? null,
          skills:         parsedData.skills ?? [],
          job_titles:     parsedData.jobTitles ?? [],
          experience_yrs: parsedData.experienceYrs ?? null,
          education:      parsedData.education ?? [],
          raw_keywords:   parsedData.keywords ?? [],
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single()

    if (error) {
      console.error('[parse-resume] DB error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ resume: data })
  } catch (err) {
    console.error('[parse-resume] Unexpected error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
