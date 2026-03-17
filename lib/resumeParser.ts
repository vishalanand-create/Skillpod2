// Client-side PDF parsing with pdfjs-dist
// This runs entirely in the browser — no server round-trip for parsing

export interface ParsedResume {
  rawText: string
  skills: string[]
  jobTitles: string[]
  experienceYrs: number | null
  education: string[]
  keywords: string[]
}

// ─── Common skill keywords to detect ─────────────────────────────
const SKILL_PATTERNS = [
  // Languages
  'javascript','typescript','python','java','c\\+\\+','c#','go','rust','ruby','php','swift','kotlin',
  'scala','r\\b','matlab','bash','shell','powershell',
  // Frontend
  'react','next\\.js','vue','angular','svelte','html','css','sass','tailwind','webpack','vite',
  // Backend
  'node\\.js','express','fastapi','django','flask','spring','laravel','rails',
  // Cloud / DevOps
  'aws','gcp','azure','docker','kubernetes','terraform','ansible','ci/cd','jenkins','github actions',
  // Data / AI
  'sql','postgresql','mysql','mongodb','redis','elasticsearch','kafka','spark','hadoop',
  'machine learning','deep learning','tensorflow','pytorch','nlp','llm','openai',
  // Other
  'rest api','graphql','microservices','agile','scrum','git','linux','jira',
  // Indian tech stack common
  'spring boot','hibernate','mybatis','struts','jsf',
]

const JOB_TITLE_PATTERNS = [
  'software engineer','senior engineer','lead engineer','staff engineer','principal engineer',
  'frontend developer','backend developer','full stack developer','full-stack developer',
  'data engineer','data scientist','ml engineer','devops engineer','site reliability engineer',
  'product manager','engineering manager','tech lead','architect','solution architect',
  'android developer','ios developer','mobile developer','qa engineer','test engineer',
  'security engineer','cloud engineer','platform engineer',
]

const EXPERIENCE_PATTERNS = [
  /(\d+)\+?\s*years?\s+of\s+experience/i,
  /(\d+)\+?\s*yrs?\s+of\s+experience/i,
  /experience\s+of\s+(\d+)\+?\s*years?/i,
  /(\d+)\+?\s*years?\s+experience/i,
]

const EDUCATION_KEYWORDS = [
  'b\.?tech', 'm\.?tech', 'b\.?e\.?', 'm\.?e\.?', 'b\.?sc', 'm\.?sc',
  'bachelor', 'master', 'phd', 'doctorate', 'mba', 'bca', 'mca',
  'computer science', 'information technology', 'electronics',
  'iit', 'nit', 'bits', 'iiit', 'vit', 'srm', 'manipal',
]

// ─── Main parser ─────────────────────────────────────────────────
export async function parseResumePDF(file: File): Promise<ParsedResume> {
  const pdfjsLib = await import('pdfjs-dist')

  // Set the worker source — use CDN for simplicity
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`

  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise

  let fullText = ''
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const pageText = content.items
      .map((item: any) => item.str)
      .join(' ')
    fullText += pageText + '\n'
  }

  return extractInfo(fullText)
}

function extractInfo(text: string): ParsedResume {
  const lower = text.toLowerCase()

  // Skills
  const skills = SKILL_PATTERNS.filter(pattern =>
    new RegExp(`\\b${pattern}\\b`, 'i').test(text)
  ).map(s => s.replace(/\\\./g, '.').replace(/\\\+/g, '+').replace(/\\b/g, ''))

  // Job titles
  const jobTitles = JOB_TITLE_PATTERNS.filter(t =>
    lower.includes(t)
  ).map(t => t.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' '))

  // Experience years
  let experienceYrs: number | null = null
  for (const pattern of EXPERIENCE_PATTERNS) {
    const match = text.match(pattern)
    if (match) {
      experienceYrs = parseInt(match[1])
      break
    }
  }

  // If no explicit mention, estimate from graduation/work year
  if (!experienceYrs) {
    const yearMatches = text.match(/20\d{2}/g)
    if (yearMatches) {
      const years = yearMatches.map(Number)
      const earliest = Math.min(...years)
      const latest = new Date().getFullYear()
      if (earliest >= 1990 && earliest <= latest) {
        experienceYrs = Math.max(0, latest - earliest - 4) // subtract ~4yr for college
      }
    }
  }

  // Education
  const education = EDUCATION_KEYWORDS.filter(keyword =>
    new RegExp(`\\b${keyword}\\b`, 'i').test(text)
  ).map(e => e.replace(/\\\./g, '.'))

  // Build keyword list for job search (skills + simplified job titles)
  const keywords = [
    ...new Set([
      ...skills,
      ...jobTitles.map(t => t.toLowerCase()),
    ])
  ].slice(0, 20) // cap at 20 to avoid query explosion

  return {
    rawText: text.slice(0, 5000), // store first 5k chars
    skills: [...new Set(skills)],
    jobTitles: [...new Set(jobTitles)],
    experienceYrs,
    education: [...new Set(education)],
    keywords,
  }
}

// ─── Build search query from resume keywords ─────────────────────
export function buildSearchQuery(resume: {
  skills: string[]
  jobTitles: string[]
  experienceYrs?: number | null
}): string {
  // Prefer job title + top skills
  const titlePart = resume.jobTitles[0] ?? 'software engineer'
  const topSkills = resume.skills.slice(0, 3).join(' ')
  return `${titlePart} ${topSkills}`.trim().slice(0, 100)
}
