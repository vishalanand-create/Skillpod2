import type { Metadata } from 'next'
import './globals.css'
import { NavBar } from '@/components/NavBar'
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar'

export const metadata: Metadata = {
  title:       'Job Hunt — Automated Job Search',
  description: 'Automated job search for Bangalore & Noida. Upload your resume, get daily matches.',
  manifest:    '/manifest.json',
  themeColor:  '#0a0a0f',
  icons: {
    icon:  '/icons/icon-192x192.png',
    apple: '/icons/apple-touch-icon.png',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ServiceWorkerRegistrar />
        <NavBar />
        <main className="min-h-screen pt-16">
          {children}
        </main>
      </body>
    </html>
  )
}
