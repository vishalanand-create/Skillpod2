// JSearch API via RapidAPI wrapper
// Docs: https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch
// Free tier: 200 req/month

export interface JSearchJob {
  job_id: string
  job_title: string
  employer_name: string
  job_city: string
  job_state: string
  job_country: string
  job_description: string
  job_min_salary: number | null
  job_max_salary: number | null
  job_salary_currency: string | null
  job_apply_link: string
  job_posted_at_datetime_utc: string | null
  job_employment_type: string | null
  job_is_remote: boolean
}

interface JSearchResponse {
  status: string
  data: JSearchJob[]
}

const BASE_URL = 'https://jsearch.p.rapidapi.com/search'

// Map our location names to search queries
const LOCATION_MAP: Record<string, string> = {
  Bangalore: 'Bangalore, Karnataka, India',
  Noida:     'Noida, Uttar Pradesh, India',
}

export async function searchJSearch(
  query: string,
  location: 'Bangalore' | 'Noida',
  page = 1
): Promise<JSearchJob[]> {
  const apiKey = process.env.JSEARCH_RAPIDAPI_KEY
  if (!apiKey) {
    console.warn('[JSearch] Missing JSEARCH_RAPIDAPI_KEY — skipping')
    return []
  }

  const params = new URLSearchParams({
    query:           `${query} in ${LOCATION_MAP[location]}`,
    page:            String(page),
    num_pages:       '1',
    date_posted:     'three_days',  // last 3 days filter
    employment_types: 'FULLTIME,CONTRACTOR',
  })

  try {
    const res = await fetch(`${BASE_URL}?${params.toString()}`, {
      headers: {
        'X-RapidAPI-Key':  apiKey,
        'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
      },
      next: { revalidate: 0 },
    })

    if (!res.ok) {
      console.error(`[JSearch] HTTP ${res.status}: ${await res.text()}`)
      return []
    }

    const data: JSearchResponse = await res.json()
    if (data.status !== 'OK') {
      console.error('[JSearch] Non-OK status:', data.status)
      return []
    }

    // Filter to only India jobs (API sometimes returns US results)
    return (data.data ?? []).filter(j =>
      j.job_country === 'IN' || j.job_country === 'India' || !j.job_country
    )
  } catch (err) {
    console.error('[JSearch] Fetch error:', err)
    return []
  }
}

export function normalizeJSearchJob(job: JSearchJob) {
  const location = [job.job_city, job.job_state].filter(Boolean).join(', ')
  return {
    external_id:     job.job_id,
    source:          'jsearch' as const,
    title:           job.job_title,
    company:         job.employer_name ?? null,
    location:        location || null,
    description:     job.job_description?.slice(0, 1000) ?? null,
    salary_min:      job.job_min_salary ?? null,
    salary_max:      job.job_max_salary ?? null,
    salary_currency: job.job_salary_currency ?? 'INR',
    apply_url:       job.job_apply_link,
    posted_at:       job.job_posted_at_datetime_utc
      ? new Date(job.job_posted_at_datetime_utc).toISOString()
      : null,
  }
}
