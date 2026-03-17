'use client'

import { useCallback, useState } from 'react'
import { Upload, FileText, X } from 'lucide-react'

interface Props {
  onFile: (file: File) => void
}

export function ResumeUploader({ onFile }: Props) {
  const [dragging, setDragging] = useState(false)
  const [preview,  setPreview]  = useState<string | null>(null)

  const handleFile = useCallback((file: File) => {
    if (file.type !== 'application/pdf') {
      alert('Please upload a PDF file')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('File must be under 10 MB')
      return
    }
    setPreview(file.name)
    onFile(file)
  }, [onFile])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const onInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }, [handleFile])

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={`relative rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer ${
        dragging
          ? 'border-brand-400 bg-brand-600/10 scale-[1.01]'
          : 'border-surface-3 bg-surface-1 hover:border-brand-600/50 hover:bg-surface-2'
      }`}>
      <input
        type="file"
        accept=".pdf"
        onChange={onInputChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
      />
      <div className="flex flex-col items-center justify-center py-16 px-6 text-center pointer-events-none">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition-colors ${
          dragging ? 'bg-brand-600/20' : 'bg-surface-2'
        }`}>
          {preview
            ? <FileText className="w-7 h-7 text-brand-400" />
            : <Upload className={`w-7 h-7 ${dragging ? 'text-brand-400' : 'text-slate-500'}`} />
          }
        </div>
        {preview ? (
          <p className="text-sm font-medium text-white">{preview}</p>
        ) : (
          <>
            <p className="font-semibold text-white mb-1">Drop your resume here</p>
            <p className="text-sm text-slate-500">or click to browse</p>
            <p className="text-xs text-slate-600 mt-3">PDF only · Max 10 MB · Parsed locally in your browser</p>
          </>
        )}
      </div>
    </div>
  )
}
