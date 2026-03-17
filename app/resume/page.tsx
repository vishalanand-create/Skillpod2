'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { parseResumePDF } from '@/lib/resumeParser'
import { ResumeUploader } from '@/components/ResumeUploader'
import { createBrowserClient } from '@/lib/supabase'
import type { ParsedResume } from '@/lib/resumeParser'
import {
  CheckCircle, Loader2, AlertCircle, Brain,
  Code2, GraduationCap, Clock, RefreshCw,
} from 'lucide-react'

type Step = 'upload' | 'parsing' | 'saving' | 'done' | 'error'

export default function ResumePage() {
  const router = useRouter()
  const [step,   setStep]   = useState<Step>('upload')
  const [parsed, setParsed] = useState<ParsedResume | null>(null)
  const [fileName, setFileName] = useState('')
  const [error,  setError]  = useState('')

  const handleFile = useCallback(async (file: File) => {
    setStep('parsing')
    setFileName(file.name)
    setError('')

    try {
      const result = await parseResumePDF(file)
      setParsed(result)
      setStep('saving')

      // Save to Supabase via API
      const supabase = createBrowserClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/auth/login')
        return
      }

      const res = await fetch('/api/parse-resume', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ fileName: file.name, parsedData: result }),
      })

      if (!res.ok) {
        const { error } = await res.json()
        throw new Error(error ?? 'Failed to save resume')
      }

      setStep('done')
    } catch (err: any) {
      console.error('Resume processing error:', err)
      setError(err.message ?? 'Failed to process resume')
      setStep('error')
    }
  }, [router])

  return (
    <div className="page-enter max-w-3xl mx-auto px-4 py-10">
      <div className="mb-8">
        <p className="text-xs text-slate-500 font-mono mb-1">Step 1 of 2</p>
        <h1 className="font-display text-3xl font-bold text-white">Upload Your Resume</h1>
        <p className="text-slate-400 mt-2 text-sm">
          We'll extract your skills and job titles to find the best matches.
          Your PDF never leaves your browser — parsing happens locally.
        </p>
      </div>

      {(step === 'upload' || step === 'error') && (
        <>
          <ResumeUploader onFile={handleFile} />
          {step === 'error' && (
            <div className="mt-4 flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20">
              <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm text-red-300 font-medium">Processing failed</p>
                <p className="text-xs text-red-400/80 mt-0.5">{error}</p>
              </div>
            </div>
          )}
        </>
      )}

      {(step === 'parsing' || step === 'saving') && (
        <div className="glass rounded-2xl p-10 text-center">
          <Loader2 className="w-10 h-10 text-brand-400 animate-spin mx-auto mb-4" />
          <h3 className="font-semibold text-white mb-1">
            {step === 'parsing' ? 'Parsing your resume…' : 'Saving to your profile…'}
          </h3>
          <p className="text-xs text-slate-500">
            {step === 'parsing'
              ? 'Extracting skills, job titles and experience'
              : 'Linking your keywords to your account'}
          </p>
        </div>
      )}

      {step === 'done' && parsed && (
        <div className="space-y-4 animate-fade-in">
          {/* Success banner */}
          <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-emerald-300">Resume parsed successfully!</p>
              <p className="text-xs text-emerald-500/70">{fileName}</p>
            </div>
            <button onClick={() => setStep('upload')}
              className="ml-auto text-xs text-emerald-500 hover:text-emerald-300 flex items-center gap-1 transition-colors">
              <RefreshCw className="w-3 h-3" /> Replace
            </button>
          </div>

          {/* Skills */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Code2 className="w-4 h-4 text-brand-400" />
              <h3 className="font-semibold text-white text-sm">Skills Detected</h3>
              <span className="ml-auto text-xs text-slate-500">{parsed.skills.length} found</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {parsed.skills.length > 0
                ? parsed.skills.map(s => (
                  <span key={s} className="text-xs px-2.5 py-1 rounded-lg bg-brand-900/40 text-brand-300 font-mono border border-brand-800/40">
                    {s}
                  </span>
                ))
                : <p className="text-xs text-slate-500">No common tech skills detected. Try a more detailed resume.</p>
              }
            </div>
          </div>

          {/* Job Titles */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Brain className="w-4 h-4 text-accent-400" />
              <h3 className="font-semibold text-white text-sm">Job Titles Identified</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {parsed.jobTitles.length > 0
                ? parsed.jobTitles.map(t => (
                  <span key={t} className="text-xs px-2.5 py-1 rounded-lg bg-accent-500/10 text-accent-300 border border-accent-500/20">
                    {t}
                  </span>
                ))
                : <p className="text-xs text-slate-500">No standard job titles detected.</p>
              }
            </div>
          </div>

          {/* Experience & Education */}
          <div className="grid grid-cols-2 gap-4">
            <div className="glass rounded-2xl p-5">
              <Clock className="w-4 h-4 text-yellow-400 mb-3" />
              <div className="font-display text-2xl font-bold text-white">
                {parsed.experienceYrs != null ? `${parsed.experienceYrs}` : '–'}
                <span className="text-sm font-normal text-slate-500 ml-1">years</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Experience detected</p>
            </div>
            <div className="glass rounded-2xl p-5">
              <GraduationCap className="w-4 h-4 text-emerald-400 mb-3" />
              <div className="text-sm text-white font-medium">
                {parsed.education.length > 0
                  ? parsed.education.slice(0, 2).join(', ')
                  : 'Not detected'}
              </div>
              <p className="text-xs text-slate-500 mt-1">Education</p>
            </div>
          </div>

          {/* CTA */}
          <button
            onClick={() => router.push('/jobs')}
            className="w-full py-3 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-semibold transition-all hover:scale-[1.01] glow-brand">
            Find matching jobs →
          </button>
        </div>
      )}
    </div>
  )
}
