// Calculate a 0-100 match score between a job and a user's resume keywords

export function calculateMatchScore(
  jobText: string,
  resumeKeywords: string[]
): number {
  if (!jobText || !resumeKeywords.length) return 0

  const lowerJob = jobText.toLowerCase()
  let matches = 0

  for (const keyword of resumeKeywords) {
    const re = new RegExp(`\\b${escapeRegex(keyword.toLowerCase())}\\b`)
    if (re.test(lowerJob)) {
      matches++
    }
  }

  // Weighted score: more overlap → higher score
  const ratio = matches / resumeKeywords.length
  return Math.min(100, Math.round(ratio * 100))
}

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Tier label for display
export function matchLabel(score: number): { label: string; color: string } {
  if (score >= 70) return { label: 'Strong Match', color: 'text-emerald-400' }
  if (score >= 40) return { label: 'Good Match',   color: 'text-brand-400' }
  if (score >= 20) return { label: 'Partial Match', color: 'text-yellow-400' }
  return                  { label: 'Low Match',     color: 'text-slate-500' }
}
