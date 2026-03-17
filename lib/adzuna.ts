// Adzuna Job Search API wrapper
// Docs: https://developer.adzuna.com/
// Free tier: 250 req/month

export interface AdzunaJob {
  id: string
  title: string
  company: { display_name: string }
  location: { display_name: string; area: string[] }
  description: string
  salary_min?: number
  salary_max?: number
  redirect_url: string
  created: string // ISO date string
  category: { label: string }
}

interface AdzunaResponse {
  results: AdzunaJob[]
  count: number
}

const BASE_URL = 'https://api.adzuna.com/v1/api/jobs/in/search'

export async function searchAdzuna(
  query: string,
  location: 'Bangalore' | 'Noida',
  page = 1
): Promise<AdzunaJob[]> {
  const appId  = process.env.ADZUNA_APP_ID
  const apiKey = process.env.ADZUNA_API_KEY

  if (!appId || !apiKey) {
    console.warn('[Adzuna] Missing credentials — skipping')
    return []
  }

  // Adzuna uses "India" country code = "in"
  const params = new URLSearchParams({
    app_id:           appId,
    app_key:          apiKey,
    results_per_page: '20',
    what:             query,
    where:            location,
    page:             String(page),
    sort_by:          'date',           // most recent first
    max_days_old:     '3',              // only last 3 days
    content_type:     'application/json',
  })

  try {
    const res = await fetch(`${BASE_URL}/1?${params.toString()}`, {
      headers: { 'Content-Type': 'application/json' },
      next: { revalidate: 0 }, // never cache cron calls
    })

    if (!res.ok) {
      console.error(`[Adzuna] HTTP ${res.status}: ${await res.text()}`)
      return []
    }

    const data: AdzunaResponse = await res.json()
    return data.results ?? []
  } catch (err) {
    console.error('[Adzuna] Fetch error:', err)
    return []
  }
}

// Normalize Adzuna job to our DB format
export function normalizeAdzunaJob(job: AdzunaJob) {
  return {
    external_id:     job.id,
    source:          'adzuna' as const,
    title:           job.title,
    company:         job.company?.display_name ?? null,
    location:        job.location?.display_name ?? null,
    description:     job.description?.slice(0, 1000) ?? null,
    salary_min:      job.salary_min ?? null,
    salary_max:      job.salary_max ?? null,
    salary_currency: 'INR',
    apply_url:       job.redirect_url,
    posted_at:       job.created ? new Date(job.created).toISOString() : null,
  }
}
